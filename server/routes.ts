import type { Express } from "express";
import { createServer, type Server } from "http";
import { db } from "./db";
import { customers, feedback, users, insertCustomerSchema, insertFeedbackSchema } from "@shared/schema";
import { analyzeSentiment } from "./sentiment";
import { generateAISummary, createTemplateSummary } from "./ai-summarizer";
import { sendEmail } from "./email";
import { eq, desc, sql } from "drizzle-orm";
import { z } from "zod";
import { hashPassword, comparePassword, requireAuth, requireRole } from "./auth";

// Hugging Face model URLs
const SENTIMENT_URL = "https://api-inference.huggingface.co/models/cardiffnlp/twitter-roberta-base-sentiment-latest";
const QWEN_URL = "https://api-inference.huggingface.co/models/Qwen/Qwen2.5-0.5B-Instruct";

async function analyzeSentimentWithHF(feedback: string) {
  try {
    const res = await fetch(SENTIMENT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.HF_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ inputs: feedback }),
    });
    
    if (!res.ok) {
      console.error(`Hugging Face Sentiment API error: ${res.status} ${res.statusText}`);
      return { label: 'neutral', score: 0.5 };
    }
    
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      const result = data[0];
      // Ensure we have a valid label property
      if (result && typeof result.label === 'string') {
        return result;
      } else {
        console.error("Invalid sentiment API response structure:", result);
        return { label: 'neutral', score: 0.5 };
      }
    } else {
      console.error("Unexpected sentiment API response format:", data);
      return { label: 'neutral', score: 0.5 };
    }
  } catch (error) {
    console.error("Sentiment API call failed:", error);
    return { label: 'neutral', score: 0.5 };
  }
}

async function generateEmpatheticEmail(name: string, feedback: string, sentiment: string, confidence: number) {
  const prompt = `
You are a friendly customer-relations AI for a digital-banking company.
A customer left the following feedback:

"${feedback}"

Their sentiment has been analyzed as ${sentiment} (confidence ${(confidence * 100).toFixed(1)}%).

Write a short, warm, personalized email response that shows empathy and genuine care.
Follow these rules:
- Use a natural, professional tone (no exaggeration).
- 4–6 sentences maximum.
- Begin with "Hi ${name},".
- Acknowledge the exact issue or praise.
- End with "– The NeuraFeed Team".

Return only the email body text.
`;

  try {
    const res = await fetch(QWEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.HF_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { max_new_tokens: 250, temperature: 0.8, top_p: 0.9, return_full_text: false },
      }),
    });

    if (!res.ok) {
      console.error(`Hugging Face API error: ${res.status} ${res.statusText}`);
      return getFallbackEmail(name, feedback, sentiment);
    }

    const data = await res.json();
    console.log("HF Email API response:", data);
    
    if (Array.isArray(data) && data.length > 0 && data[0]?.generated_text) {
      return data[0].generated_text.trim();
    } else {
      console.error("Unexpected email API response format:", data);
      return getFallbackEmail(name, feedback, sentiment);
    }
  } catch (error) {
    console.error("HF Email API call failed:", error);
    return getFallbackEmail(name, feedback, sentiment);
  }
}

function getFallbackEmail(name: string, feedback: string, sentiment?: string) {
  const sentimentLower = (sentiment || 'neutral').toLowerCase();
  
  if (sentimentLower === 'positive') {
    return `Hi ${name},<br><br>Thank you so much for your positive feedback! We're thrilled to hear that you're enjoying our service. Your kind words mean a lot to our team and motivate us to continue delivering excellent experiences.<br><br>We appreciate you taking the time to share your thoughts with us.<br><br>– The NeuraFeed Team`;
  } else if (sentimentLower === 'negative') {
    return `Hi ${name},<br><br>Thank you for bringing this to our attention. We sincerely apologize for any inconvenience you've experienced. Your feedback is invaluable to us, and we're committed to addressing these issues to provide you with a better experience.<br><br>We're working hard to improve our service and appreciate your patience.<br><br>– The NeuraFeed Team`;
  } else {
    return `Hi ${name},<br><br>Thank you for your feedback! We appreciate you taking the time to share your thoughts with us. Your input helps us understand how we can better serve you and improve our services.<br><br>We value your opinion and look forward to continuing to serve you.<br><br>– The NeuraFeed Team`;
  }
}

async function generateActionMeasures(feedbacks: string[]) {
  const feedbackSummary = feedbacks.join(" ");
  const prompt = `
You are an AI assistant that helps businesses improve customer experience.
Based on the following customer feedback, identify main pain points and generate
3–6 actionable improvement measures.

For each measure, include:
- "measure": a short action step
- "benefit": why this helps
- "impact": number from 1 (low) to 5 (high)
Return the output strictly in JSON format (array only, no explanation).

Feedback data:
${feedbackSummary}
`;

  try {
    const res = await fetch(QWEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.HF_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { max_new_tokens: 400, temperature: 0.7, top_p: 0.9, return_full_text: false },
      }),
    });

    if (!res.ok) {
      console.error(`Hugging Face API error: ${res.status} ${res.statusText}`);
      return getFallbackMeasures(feedbacks);
    }

    const data = await res.json();
    console.log("HF API response:", data);
    
    if (Array.isArray(data) && data.length > 0 && data[0]?.generated_text) {
      try {
        const parsed = JSON.parse(data[0].generated_text);
        return parsed.sort((a: any, b: any) => b.impact - a.impact);
      } catch (parseError) {
        console.error("JSON parsing failed:", parseError);
        return getFallbackMeasures(feedbacks);
      }
    } else {
      console.error("Unexpected API response format:", data);
      return getFallbackMeasures(feedbacks);
    }
  } catch (error) {
    console.error("HF API call failed:", error);
    return getFallbackMeasures(feedbacks);
  }
}

function getFallbackMeasures(feedbacks: string[]) {
  // Fallback measures when AI fails
  return [
    {
      measure: "Improve app performance and stability",
      benefit: "Reduces crashes and improves user experience",
      impact: 5
    },
    {
      measure: "Enhance customer support response time",
      benefit: "Increases customer satisfaction and retention",
      impact: 4
    },
    {
      measure: "Implement user feedback collection system",
      benefit: "Provides continuous improvement insights",
      impact: 3
    }
  ];
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  app.post("/api/auth/register", async (req, res) => {
    try {
      const registerSchema = z.object({
        email: z.string().email(),
        password: z.string().min(6),
        name: z.string().min(2),
        role: z.enum(["customer", "admin"]).default("customer"),
      });
      
      const { email, password, name, role } = registerSchema.parse(req.body);
      
      const existingUser = await db.query.users.findFirst({
        where: eq(users.email, email),
      });
      
      if (existingUser) {
        return res.status(400).json({ error: "Email already registered" });
      }
      
      const hashedPassword = await hashPassword(password);
      const [user] = await db.insert(users).values({
        email,
        password: hashedPassword,
        role,
      }).returning();
      
      let customerData = null;
      if (role === "customer") {
        const [customer] = await db.insert(customers).values({
          name,
          email,
          userId: user.id,
        }).returning();
        customerData = { id: customer.id, name: customer.name, tokens: customer.tokens };
      }
      
      req.session.userId = user.id;
      req.session.role = user.role;
      
      res.json({
        user: { id: user.id, email: user.email, role: user.role },
        customer: customerData,
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      res.status(500).json({ error: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const loginSchema = z.object({
        email: z.string().email(),
        password: z.string(),
      });
      
      const { email, password } = loginSchema.parse(req.body);
      
      const user = await db.query.users.findFirst({
        where: eq(users.email, email),
      });
      
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      const isValidPassword = await comparePassword(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      req.session.userId = user.id;
      req.session.role = user.role;
      
      const customer = await db.query.customers.findFirst({
        where: eq(customers.userId, user.id),
      });
      
      res.json({
        user: { id: user.id, email: user.email, role: user.role },
        customer: customer ? { id: customer.id, name: customer.name, tokens: customer.tokens } : null,
      });
    } catch (error: any) {
      console.error("Login error:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  // Public feedback HTML form (no auth required)
  // Short shareable redirects like Google Forms
  app.get("/f", (_req, res) => res.redirect(302, "/feedback"));
  app.get("/form", (_req, res) => res.redirect(302, "/feedback"));
  app.get("/gform", (_req, res) => res.redirect(302, "/feedback"));

  app.get("/feedback", (_req, res) => {
    const html = `<!DOCTYPE html>
<html lang="en" class="bg-gray-950 text-white">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>NeuraFeed Feedback Form</title>
    <meta name="description" content="Share feedback with NeuraFeed. Quick, secure, and privacy‑friendly." />
    <meta property="og:title" content="NeuraFeed Feedback Form" />
    <meta property="og:description" content="Share your feedback in seconds. Sentiment analyzed automatically." />
    <meta property="og:type" content="website" />
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body class="min-h-screen flex items-center justify-center p-6">
    <div class="w-full max-w-xl bg-gray-900/70 backdrop-blur border border-gray-800 rounded-2xl p-6 shadow-xl">
      <h1 class="text-2xl font-bold mb-2">NeuraFeed Feedback Form</h1>
      <p class="text-sm text-gray-400 mb-6">Share your thoughts. We analyze sentiment automatically.</p>
      <form action="/api/public-feedback" method="POST" class="space-y-4">
        <div>
          <label class="block text-sm mb-1" for="name">Name</label>
          <input id="name" name="name" required class="w-full rounded-md bg-gray-800 border border-gray-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Your name" />
        </div>
        <div>
          <label class="block text-sm mb-1" for="email">Email</label>
          <input id="email" name="email" type="email" required class="w-full rounded-md bg-gray-800 border border-gray-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="you@example.com" />
        </div>
        <div>
          <label class="block text-sm mb-1" for="feedback">Feedback</label>
          <textarea id="feedback" name="feedback" rows="5" required class="w-full rounded-md bg-gray-800 border border-gray-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Share your thoughts..."></textarea>
        </div>
        <button type="submit" class="w-full bg-indigo-600 hover:bg-indigo-500 transition-colors text-white font-medium px-4 py-2 rounded-md">Send Feedback</button>
        <p id="success" class="text-xs text-gray-400 text-center">Thank you for helping us improve.</p>
      </form>
    </div>
  </body>
 </html>`;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(200).send(html);
  });

  // Public feedback POST endpoint (no auth required)
  app.post("/api/public-feedback", async (req, res) => {
    try {
      const publicSchema = z.object({
        name: z.string().min(2),
        email: z.string().email(),
        feedback: z.string().min(5),
      });
      const { name, email, feedback: comment } = publicSchema.parse(req.body);

      // Ensure customer exists (or create minimal record)
      let customer = await db.query.customers.findFirst({ where: eq(customers.email, email) });
      if (!customer) {
        const [newCustomer] = await db.insert(customers).values({ name, email }).returning();
        customer = newCustomer!;
      }

      // Analyze sentiment using both our existing function and Hugging Face
      const sentimentResult = await analyzeSentiment(comment);
      
      // Generate AI empathetic email (robust to HF failures)
      let aiEmail = "Thank you for your feedback!";
      try {
        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
          // Try HF sentiment; fall back to our main result
          let hfLabel: string | undefined;
          let hfScore: number | undefined;
          try {
            if (process.env.HF_API_KEY) {
              const hfSent = await analyzeSentimentWithHF(comment);
              hfLabel = typeof hfSent?.label === 'string' ? hfSent.label : undefined;
              hfScore = typeof hfSent?.score === 'number' ? hfSent.score : undefined;
            }
          } catch (_e) {
            // ignore and use fallback below
          }

          const sentimentLabel = hfLabel || sentimentResult.label || 'neutral';
          const sentimentScore = hfScore ?? sentimentResult.confidence ?? 0.5;

          aiEmail = await generateEmpatheticEmail(name, comment, sentimentLabel, sentimentScore);
          await sendEmail(email, "Thanks for your feedback!", aiEmail);
        }
      } catch (emailError) {
        console.error("AI email generation failed:", emailError);
        // Continue without failing the whole request
      }

      // Save feedback; rating not provided in public form, default to neutral 3
      const [newFeedback] = await db
        .insert(feedback)
        .values({
          customerId: customer.id,
          comment,
          rating: 3,
          sentiment: sentimentResult.label,
          confidence: sentimentResult.confidence,
          emotion: sentimentResult.emotion,
        })
        .returning();

      await db.update(customers).set({ tokens: sql`${customers.tokens} + 1` }).where(eq(customers.id, customer.id));

      const confidencePct = Math.round(sentimentResult.confidence * 100);
      const emailSent = process.env.HF_API_KEY && process.env.EMAIL_USER && process.env.EMAIL_PASS;
      
      const thankYou = `<!DOCTYPE html>
<html lang="en" class="bg-gray-950 text-white">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Thanks for your feedback</title>
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body class="min-h-screen flex items-center justify-center p-6">
    <div class="w-full max-w-xl bg-gray-900/70 backdrop-blur border border-gray-800 rounded-2xl p-8 text-center">
      <h1 class="text-3xl font-bold mb-2">Thank you, ${name}!</h1>
      <p class="text-sm text-gray-300 mb-6">Your feedback has been recorded.${emailSent ? ' We\'ve sent you a personalized response via email!' : ''}</p>
      <p class="text-lg">Detected sentiment: <span class="font-semibold ${sentimentResult.label === 'Positive' ? 'text-green-400' : sentimentResult.label === 'Negative' ? 'text-red-400' : 'text-yellow-300'}">${sentimentResult.label} (${confidencePct}%)</span></p>
      <a href="/feedback" class="mt-6 inline-block bg-indigo-600 hover:bg-indigo-500 transition-colors text-white font-medium px-4 py-2 rounded-md">Submit another</a>
    </div>
  </body>
 </html>`;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.status(200).send(thankYou);
    } catch (error: any) {
      console.error("Public feedback error:", error);
      const errHtml = `<!DOCTYPE html><html class='bg-gray-950 text-white'><head><meta charset='utf-8'/><meta name='viewport' content='width=device-width, initial-scale=1'/><script src='https://cdn.tailwindcss.com'></script><title>Error</title></head><body class='min-h-screen flex items-center justify-center p-6'><div class='max-w-md bg-gray-900/70 border border-gray-800 rounded-2xl p-6 text-center'><h1 class='text-xl font-bold mb-2'>Something went wrong</h1><p class='text-sm text-gray-300 mb-4'>Please try again.</p><a href='/feedback' class='bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded'>Back to form</a></div></body></html>`;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.status(200).send(errHtml);
    }
  });

  app.get("/api/auth/session", (req, res) => {
    if (!req.session.userId) {
      return res.json({ authenticated: false });
    }
    res.json({
      authenticated: true,
      userId: req.session.userId,
      role: req.session.role,
    });
  });
  
  app.post("/api/feedback", async (req, res) => {
    try {
      const requestSchema = z.object({
        name: z.string().min(2),
        email: z.string().email(),
        comment: z.string().min(10),
        rating: z.number().min(1).max(5),
      });
      
      const validatedData = requestSchema.parse(req.body);
      const { name, email, comment, rating } = validatedData;
      
      let customer = await db.query.customers.findFirst({
        where: eq(customers.email, email),
      });

      if (!customer) {
        const customerData = insertCustomerSchema.parse({ name, email });
        const [newCustomer] = await db.insert(customers).values(customerData).returning();
        customer = newCustomer;
      }

      const sentimentResult = await analyzeSentiment(comment);
      
      const feedbackData = {
        customerId: customer.id,
        comment,
        rating,
        sentiment: sentimentResult.label,
        confidence: sentimentResult.confidence,
        emotion: sentimentResult.emotion,
      };

      const [newFeedback] = await db.insert(feedback).values(feedbackData).returning();

      await db
        .update(customers)
        .set({ tokens: customer.tokens + 1 })
        .where(eq(customers.id, customer.id));

      // Send empathetic email after successful save (robust to HF failures)
      try {
        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
          let hfLabel: string | undefined;
          let hfScore: number | undefined;
          try {
            if (process.env.HF_API_KEY) {
              const hfSent = await analyzeSentimentWithHF(comment);
              hfLabel = typeof hfSent?.label === 'string' ? hfSent.label : undefined;
              hfScore = typeof hfSent?.score === 'number' ? hfSent.score : undefined;
            }
          } catch (_e) {
            // ignore
          }

          const sentimentLabel = hfLabel || sentimentResult.label || 'neutral';
          const sentimentScore = hfScore ?? sentimentResult.confidence ?? 0.5;

          const aiEmail = await generateEmpatheticEmail(name, comment, sentimentLabel, sentimentScore);
          await sendEmail(email, "Thanks for your feedback!", aiEmail);
        }
      } catch (emailError) {
        console.error("Empathetic email send failed:", emailError);
      }

      res.json({
        ...newFeedback,
        tokensAwarded: 1,
      });
    } catch (error: any) {
      console.error("Feedback submission error:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ 
          error: "Invalid request data",
          details: error.errors 
        });
      }
      res.status(500).json({ 
        error: error.message || "Failed to submit feedback" 
      });
    }
  });

  app.get("/api/feedback/latest", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      
      const feedbackWithCustomers = await db
        .select({
          id: feedback.id,
          customerId: feedback.customerId,
          comment: feedback.comment,
          rating: feedback.rating,
          sentiment: feedback.sentiment,
          confidence: feedback.confidence,
          emotion: feedback.emotion,
          createdAt: feedback.createdAt,
          customerName: customers.name,
        })
        .from(feedback)
        .leftJoin(customers, eq(feedback.customerId, customers.id))
        .orderBy(desc(feedback.createdAt))
        .limit(limit);

      res.json(feedbackWithCustomers);
    } catch (error: any) {
      console.error("Fetch feedback error:", error);
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  });

  app.get("/api/metrics", async (req, res) => {
    try {
      const allFeedback = await db.select().from(feedback);
      
      if (allFeedback.length === 0) {
        return res.json({
          avgSentimentScore: 0,
          positiveRatio: "0%",
          negativeRatio: "0%",
          neutralRatio: "0%",
          csat: "0%",
          totalTokens: 0,
          totalFeedback: 0,
        });
      }

      const avgConfidence = allFeedback.reduce((sum, fb) => sum + fb.confidence, 0) / allFeedback.length;
      
      const positive = allFeedback.filter(fb => fb.sentiment.toLowerCase() === 'positive').length;
      const negative = allFeedback.filter(fb => fb.sentiment.toLowerCase() === 'negative').length;
      const neutral = allFeedback.length - positive - negative;
      
      const positiveRatio = Math.round((positive / allFeedback.length) * 100);
      const negativeRatio = Math.round((negative / allFeedback.length) * 100);
      const neutralRatio = Math.round((neutral / allFeedback.length) * 100);
      
      const avgRating = allFeedback.reduce((sum, fb) => sum + fb.rating, 0) / allFeedback.length;
      const csat = Math.round((avgRating / 5) * 100);
      
      const allCustomers = await db.select().from(customers);
      const totalTokens = allCustomers.reduce((sum, c) => sum + c.tokens, 0);

      res.json({
        avgSentimentScore: Math.round(avgConfidence * 100),
        positiveRatio: `${positiveRatio}%`,
        negativeRatio: `${negativeRatio}%`,
        neutralRatio: `${neutralRatio}%`,
        csat: `${csat}%`,
        totalTokens,
        totalFeedback: allFeedback.length,
      });
    } catch (error: any) {
      console.error("Metrics error:", error);
      res.status(500).json({ error: "Failed to fetch metrics" });
    }
  });

  app.get("/api/customers", async (req, res) => {
    try {
      const allCustomers = await db
        .select()
        .from(customers)
        .orderBy(desc(customers.createdAt));

      res.json(allCustomers);
    } catch (error: any) {
      console.error("Customers fetch error:", error);
      res.status(500).json({ error: "Failed to fetch customers" });
    }
  });

  app.get("/api/customer/me", requireAuth, async (req, res) => {
    try {
      const customer = await db.query.customers.findFirst({
        where: eq(customers.userId, req.session.userId!),
      });
      
      if (!customer) {
        return res.status(404).json({ error: "Customer profile not found" });
      }
      
      res.json({ customer });
    } catch (error: any) {
      console.error("Fetch customer error:", error);
      res.status(500).json({ error: "Failed to fetch customer info" });
    }
  });

  app.get("/api/customer/my-feedback", requireAuth, async (req, res) => {
    try {
      const customer = await db.query.customers.findFirst({
        where: eq(customers.userId, req.session.userId!),
      });
      
      if (!customer) {
        return res.status(404).json({ error: "Customer profile not found" });
      }
      
      const myFeedback = await db
        .select()
        .from(feedback)
        .where(eq(feedback.customerId, customer.id))
        .orderBy(desc(feedback.createdAt));
      
      res.json(myFeedback);
    } catch (error: any) {
      console.error("Fetch customer feedback error:", error);
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  });

  app.get("/api/admin/ai-summary", requireRole("admin"), async (req, res) => {
    try {
      const allFeedback = await db.select().from(feedback);
      
      if (allFeedback.length === 0) {
        return res.json({ summary: "No feedback data available for analysis." });
      }

      const feedbackText = allFeedback
        .map(fb => `Rating ${fb.rating}/5: ${fb.comment} (${fb.sentiment})`)
        .join('. ');
      
      const aiResult = await generateAISummary(feedbackText);
      
      let summary: string;
      if (aiResult.success && aiResult.summary) {
        const templateSummary = createTemplateSummary(allFeedback);
        summary = `🤖 AI-Powered Summary:\n${aiResult.summary}\n\n${templateSummary}`;
      } else {
        summary = createTemplateSummary(allFeedback);
      }
      
      res.json({ summary });
    } catch (error: any) {
      console.error("AI summary error:", error);
      res.status(500).json({ error: "Failed to generate summary" });
    }
  });

  app.post("/api/admin/ai-summary", requireRole("admin"), async (req, res) => {
    try {
      const allFeedback = await db.select().from(feedback);
      
      if (allFeedback.length === 0) {
        return res.json({ summary: "No feedback data available for analysis." });
      }

      const feedbackText = allFeedback
        .map(fb => `Rating ${fb.rating}/5: ${fb.comment} (${fb.sentiment})`)
        .join('. ');
      
      const aiResult = await generateAISummary(feedbackText);
      
      let summary: string;
      if (aiResult.success && aiResult.summary) {
        const templateSummary = createTemplateSummary(allFeedback);
        summary = `🤖 AI-Powered Summary (Generated: ${new Date().toLocaleString()}):\n${aiResult.summary}\n\n${templateSummary}`;
      } else {
        const templateSummary = createTemplateSummary(allFeedback);
        summary = `📊 Sentiment Analysis Summary (Generated: ${new Date().toLocaleString()})\n\n${templateSummary}`;
      }
      
      res.json({ summary });
    } catch (error: any) {
      console.error("AI summary error:", error);
      res.status(500).json({ error: "Failed to generate summary" });
    }
  });

  app.post("/api/admin/generate-dummy", async (req, res) => {
    try {
      const dummyCustomers = [
        { name: "Alice Johnson", email: "alice@example.com" },
        { name: "Bob Smith", email: "bob@example.com" },
        { name: "Carol Williams", email: "carol@example.com" },
      ];

      const dummyComments = [
        { comment: "Absolutely love the new features! Everything works smoothly.", rating: 5 },
        { comment: "The interface is intuitive and easy to navigate.", rating: 4 },
        { comment: "Had some issues with loading times, but overall good experience.", rating: 3 },
        { comment: "Disappointed with the recent changes. Not what I expected.", rating: 2 },
        { comment: "Great product! Highly recommend to everyone.", rating: 5 },
        { comment: "Customer support was very helpful and responsive.", rating: 5 },
        { comment: "Some bugs need to be fixed, but promising features.", rating: 3 },
        { comment: "Could be better. Missing some essential features.", rating: 2 },
      ];

      for (const custData of dummyCustomers) {
        let customer = await db.query.customers.findFirst({
          where: eq(customers.email, custData.email),
        });

        if (!customer) {
          const [newCustomer] = await db.insert(customers).values(custData).returning();
          customer = newCustomer!;
        }

        const customerId = customer.id;

        const randomComments = dummyComments
          .sort(() => Math.random() - 0.5)
          .slice(0, 2);

        for (const commentData of randomComments) {
          const sentimentResult = await analyzeSentiment(commentData.comment);
          
          await db.insert(feedback).values({
            customerId: customerId,
            comment: commentData.comment,
            rating: commentData.rating,
            sentiment: sentimentResult.label,
            confidence: sentimentResult.confidence,
            emotion: sentimentResult.emotion,
          });

          await db
            .update(customers)
            .set({ tokens: sql`${customers.tokens} + 1` })
            .where(eq(customers.id, customerId));
        }
      }

      res.json({ success: true, message: "Dummy data generated successfully" });
    } catch (error: any) {
      console.error("Dummy data generation error:", error);
      res.status(500).json({ error: "Failed to generate dummy data" });
    }
  });

  // AI Sentiment Response Email Feature
  app.post("/api/ai-sentiment-email", async (req, res) => {
    try {
      const { name, email, feedback } = req.body;

      // Validate input
      if (!name || !email || !feedback) {
        return res.status(400).json({ 
          success: false, 
          error: "Missing required fields: name, email, feedback" 
        });
      }

      // Analyze sentiment using Hugging Face
      const sentiment = await analyzeSentimentWithHF(feedback);
      
      // Generate empathetic AI email response
      const aiEmail = await generateEmpatheticEmail(name, feedback, sentiment.label, sentiment.score);

      // Send the generated email to the customer using Nodemailer
      await sendEmail(email, "Thanks for your feedback!", aiEmail);

      // Return success JSON with sentiment and confirmation
      res.json({
        success: true,
        sentiment: sentiment.label,
        confidence: sentiment.score,
        message: "AI-generated empathetic email sent to the customer.",
      });
    } catch (err: any) {
      console.error("AI Sentiment Email Error:", err);
      res.status(500).json({ 
        success: false, 
        error: err.message || "Failed to process AI sentiment email" 
      });
    }
  });

  // Test route
  app.get("/api/test", (req, res) => {
    res.json({ message: "Test route working" });
  });

  // AI Action Measures route
  app.post("/api/action-measures", async (req, res) => {
    try {
      const requestSchema = z.object({
        feedbacks: z.array(z.string().min(1)),
      });
      
      const { feedbacks } = requestSchema.parse(req.body);
      
      if (!process.env.HF_API_KEY) {
        return res.status(500).json({ 
          success: false, 
          error: "HF_API_KEY not configured" 
        });
      }

      const measures = await generateActionMeasures(feedbacks);
      res.json({ success: true, measures });
    } catch (error: any) {
      console.error("Action measures error:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ 
          success: false, 
          error: "Invalid request data", 
          details: error.errors 
        });
      }
      res.status(500).json({ 
        success: false, 
        error: error.message || "Failed to generate action measures" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
