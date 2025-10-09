import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Brain, Sparkles, TrendingUp, Award } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-purple-950/20 to-background">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-12">
        <header className="flex items-center justify-between mb-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-[hsl(271,91%,65%)] rounded-lg flex items-center justify-center">
              <Brain className="w-6 h-6 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold">NeuraFeed</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/feedback">
              <Button variant="ghost" data-testid="button-customer-login">
                Submit Feedback
              </Button>
            </Link>
            <Link href="/admin">
              <Button variant="outline" data-testid="button-admin-login">
                Admin Portal
              </Button>
            </Link>
          </div>
        </header>

        <div className="text-center max-w-4xl mx-auto space-y-8 mt-20">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">AI-Powered Sentiment Analysis</span>
          </div>

          <h2 className="text-5xl md:text-6xl font-bold leading-tight">
            Transform Customer Feedback
            <br />
            <span className="bg-gradient-to-r from-primary to-[hsl(271,91%,65%)] bg-clip-text text-transparent">
              Into Actionable Insights
            </span>
          </h2>

          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Real-time sentiment analysis powered by advanced AI. Understand emotions, track satisfaction, and reward engagement with NeuraFeed tokens.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-8">
            <Link href="/dashboard">
              <Button size="lg" className="gap-2" data-testid="button-get-started">
                Get Started
                <Sparkles className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="lg" variant="outline" className="gap-2" data-testid="button-live-dashboard">
                Live Dashboard
                <TrendingUp className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20">
            <div className="p-6 rounded-xl bg-card border border-card-border">
              <div className="w-12 h-12 rounded-lg bg-chart-1/20 flex items-center justify-center mb-4">
                <Brain className="w-6 h-6 text-[hsl(var(--chart-1))]" />
              </div>
              <h3 className="text-lg font-semibold mb-2">AI Sentiment Analysis</h3>
              <p className="text-sm text-muted-foreground">
                Powered by Hugging Face's advanced NLP models to understand customer emotions in real-time
              </p>
            </div>

            <div className="p-6 rounded-xl bg-card border border-card-border">
              <div className="w-12 h-12 rounded-lg bg-chart-2/20 flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-[hsl(var(--chart-2))]" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Live Metrics</h3>
              <p className="text-sm text-muted-foreground">
                Track sentiment trends, CSAT scores, and emotion distribution with real-time updates
              </p>
            </div>

            <div className="p-6 rounded-xl bg-card border border-card-border">
              <div className="w-12 h-12 rounded-lg bg-[hsl(271,91%,65%)]/20 flex items-center justify-center mb-4">
                <Award className="w-6 h-6 text-[hsl(271,91%,65%)]" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Token Rewards</h3>
              <p className="text-sm text-muted-foreground">
                Earn NeuraFeed tokens for every feedback submission and track engagement over time
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
