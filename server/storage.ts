import { type Customer, type InsertCustomer, type Feedback, type InsertFeedback, type MetricsResponse, type FeedbackWithCustomer } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  getCustomer(id: string): Promise<Customer | undefined>;
  getCustomerByEmail(email: string): Promise<Customer | undefined>;
  getAllCustomers(): Promise<Customer[]>;
  updateCustomerTokens(customerId: string, tokens: number): Promise<void>;
  
  createFeedback(feedback: InsertFeedback): Promise<Feedback>;
  getAllFeedback(limit?: number): Promise<FeedbackWithCustomer[]>;
  getMetrics(): Promise<MetricsResponse>;
}

export class MemStorage implements IStorage {
  private customers: Map<string, Customer>;
  private feedbacks: Map<string, Feedback>;

  constructor() {
    this.customers = new Map();
    this.feedbacks = new Map();
  }

  async createCustomer(insertCustomer: InsertCustomer): Promise<Customer> {
    const id = randomUUID();
    const customer: Customer = { 
      ...insertCustomer, 
      id, 
      tokens: 0,
      createdAt: new Date()
    };
    this.customers.set(id, customer);
    return customer;
  }

  async getCustomer(id: string): Promise<Customer | undefined> {
    return this.customers.get(id);
  }

  async getCustomerByEmail(email: string): Promise<Customer | undefined> {
    return Array.from(this.customers.values()).find(
      (customer) => customer.email === email,
    );
  }

  async getAllCustomers(): Promise<Customer[]> {
    return Array.from(this.customers.values());
  }

  async updateCustomerTokens(customerId: string, tokens: number): Promise<void> {
    const customer = this.customers.get(customerId);
    if (customer) {
      customer.tokens = tokens;
      this.customers.set(customerId, customer);
    }
  }

  async createFeedback(insertFeedback: InsertFeedback): Promise<Feedback> {
    const id = randomUUID();
    const feedback: Feedback = {
      ...insertFeedback,
      emotion: insertFeedback.emotion || null,
      id,
      createdAt: new Date()
    };
    this.feedbacks.set(id, feedback);
    return feedback;
  }

  async getAllFeedback(limit?: number): Promise<FeedbackWithCustomer[]> {
    const feedbackArray = Array.from(this.feedbacks.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    const limitedFeedback = limit ? feedbackArray.slice(0, limit) : feedbackArray;
    
    return limitedFeedback.map(fb => {
      const customer = this.customers.get(fb.customerId);
      return {
        ...fb,
        customerName: customer?.name || 'Unknown'
      };
    });
  }

  async getMetrics(): Promise<MetricsResponse> {
    const allFeedback = Array.from(this.feedbacks.values());
    
    if (allFeedback.length === 0) {
      return {
        avgSentimentScore: 0,
        positiveRatio: "0%",
        negativeRatio: "0%",
        neutralRatio: "0%",
        csat: "0%",
        totalTokens: 0,
        totalFeedback: 0
      };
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
    
    const totalTokens = Array.from(this.customers.values()).reduce((sum, c) => sum + c.tokens, 0);

    return {
      avgSentimentScore: Math.round(avgConfidence * 100),
      positiveRatio: `${positiveRatio}%`,
      negativeRatio: `${negativeRatio}%`,
      neutralRatio: `${neutralRatio}%`,
      csat: `${csat}%`,
      totalTokens,
      totalFeedback: allFeedback.length
    };
  }
}

export const storage = new MemStorage();
