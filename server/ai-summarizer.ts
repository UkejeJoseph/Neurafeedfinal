interface SummaryResult {
  summary: string;
  success: boolean;
}

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function generateAISummary(feedbackText: string): Promise<SummaryResult> {
  const API_URL = "https://api-inference.huggingface.co/models/facebook/bart-large-cnn";
  
  if (!process.env.HF_API_KEY) {
    console.warn("HF_API_KEY not configured, using template summary");
    return {
      summary: "",
      success: false,
    };
  }

  const maxRetries = 2;
  let lastError: any = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          inputs: feedbackText,
          parameters: {
            max_length: 150,
            min_length: 40,
            do_sample: false,
          }
        }),
      });

      if (response.status === 503) {
        console.log(`Summarization model loading (attempt ${attempt}/${maxRetries})...`);
        if (attempt < maxRetries) {
          await sleep(3000 * attempt);
          continue;
        }
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Hugging Face Summarization API error:`, response.status, errorText);
        lastError = new Error(`Summarization failed: ${response.status}`);
        
        if (attempt < maxRetries && (response.status === 503 || response.status === 500)) {
          await sleep(2000 * attempt);
          continue;
        }
        
        break;
      }

      const result = await response.json();
      
      if (result.error && result.error.includes('loading')) {
        console.log(`Model still loading (attempt ${attempt}/${maxRetries})...`);
        if (attempt < maxRetries) {
          await sleep(4000);
          continue;
        }
      }
      
      if (Array.isArray(result) && result.length > 0 && result[0].summary_text) {
        return {
          summary: result[0].summary_text,
          success: true,
        };
      }

    } catch (error: any) {
      console.error(`Summarization attempt ${attempt} failed:`, error.message);
      lastError = error;
      if (attempt < maxRetries) {
        await sleep(2000 * attempt);
      }
    }
  }

  console.warn("AI summarization failed, will use template-based summary");
  
  return {
    summary: "",
    success: false,
  };
}

export function createTemplateSummary(feedback: any[]): string {
  if (feedback.length === 0) {
    return "No feedback data available for analysis.";
  }

  const positive = feedback.filter(fb => fb.sentiment.toLowerCase() === 'positive').length;
  const negative = feedback.filter(fb => fb.sentiment.toLowerCase() === 'negative').length;
  const neutral = feedback.length - positive - negative;
  
  const avgRating = feedback.reduce((sum, fb) => sum + fb.rating, 0) / feedback.length;
  
  const recentNegative = feedback
    .filter(fb => fb.sentiment.toLowerCase() === 'negative')
    .slice(0, 3)
    .map(fb => fb.comment)
    .join('; ');
  
  const summary = `
📊 Customer Sentiment Analysis Summary

Total Feedback: ${feedback.length} submissions
Sentiment Breakdown: ${positive} Positive, ${neutral} Neutral, ${negative} Negative
Average Rating: ${avgRating.toFixed(1)}/5.0

🎯 Decision Recommendations:
${positive > negative * 2 ? '✅ Customer satisfaction is high. Consider expanding successful features and marketing current strengths.' : ''}
${negative > positive ? '⚠️ Negative sentiment detected. Immediate action needed: review pain points and prioritize fixes for critical issues.' : ''}
${avgRating < 3 ? '🔴 Low average rating. Consider: 1) Direct customer outreach, 2) Product improvements, 3) Support enhancement.' : ''}
${avgRating >= 4 ? '🟢 Strong customer satisfaction. Focus on retention and referral programs.' : ''}

${negative > 0 ? `🔍 Key Issues to Address:\n${recentNegative}\n` : ''}

💡 Next Steps:
1. ${positive > negative ? 'Capitalize on positive momentum with feature expansion' : 'Address negative feedback with targeted improvements'}
2. ${avgRating < 4 ? 'Implement customer feedback loop for continuous improvement' : 'Launch customer success program to maintain high satisfaction'}
3. Monitor sentiment trends weekly to catch issues early
  `.trim();
  
  return summary;
}
