import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Shield, LogOut, Users, MessageSquare, TrendingUp, Brain, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ["/api/auth/session"],
  });

  const { data: metrics } = useQuery({
    queryKey: ["/api/metrics"],
    enabled: session?.authenticated && session?.role === "admin",
    refetchInterval: 5000,
  });

  const { data: customers } = useQuery({
    queryKey: ["/api/customers"],
    enabled: session?.authenticated && session?.role === "admin",
  });

  const { data: allFeedback } = useQuery({
    queryKey: ["/api/feedback/latest"],
    enabled: session?.authenticated && session?.role === "admin",
    refetchInterval: 5000,
  });

  const { data: aiSummary } = useQuery({
    queryKey: ["/api/admin/ai-summary"],
    enabled: session?.authenticated && session?.role === "admin",
  });

  const logoutMutation = useMutation({
    mutationFn: async () => apiRequest("/api/auth/logout", { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
      toast({ title: "Logged out successfully" });
      setLocation("/admin-login");
    },
  });

  const generateSummaryMutation = useMutation({
    mutationFn: async () => apiRequest("/api/admin/ai-summary", { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ai-summary"] });
      toast({ title: "AI summary generated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to generate summary", variant: "destructive" });
    },
  });

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-12 h-12 animate-pulse mx-auto mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!session?.authenticated || session?.role !== "admin") {
    setLocation("/admin-login");
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 bg-background/95 backdrop-blur-sm z-50 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-[hsl(271,91%,65%)] rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Admin Dashboard</h1>
                <p className="text-sm text-muted-foreground">NeuraFeed Management Portal</p>
              </div>
            </div>
            <Button variant="outline" onClick={() => logoutMutation.mutate()} data-testid="button-admin-logout">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-l-4 border-l-chart-1">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Avg Sentiment Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-[hsl(var(--chart-1))]" data-testid="text-admin-sentiment">
                {metrics?.avgSentimentScore}%
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-chart-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Users className="w-4 h-4" />
                Total Customers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-[hsl(var(--chart-2))]" data-testid="text-admin-customers">
                {customers?.length || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-chart-5">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Total Feedback
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-[hsl(var(--chart-5))]" data-testid="text-admin-feedback">
                {metrics?.totalFeedback || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5" />
                  AI Decision Summary
                </CardTitle>
                <CardDescription>AI-powered insights for decision-making</CardDescription>
              </div>
              <Button
                onClick={() => generateSummaryMutation.mutate()}
                disabled={generateSummaryMutation.isPending}
                data-testid="button-generate-summary"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {generateSummaryMutation.isPending ? "Generating..." : "Regenerate"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {aiSummary ? (
              <div className="p-4 bg-muted rounded-lg" data-testid="ai-summary">
                <p className="text-sm whitespace-pre-line">{aiSummary.summary}</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Click "Regenerate" to generate an AI summary</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer Overview</CardTitle>
            <CardDescription>All registered customers and their tokens</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2" data-testid="customers-list">
              {customers && customers.length > 0 ? (
                customers.map((customer: any) => (
                  <div
                    key={customer.id}
                    className="flex items-center justify-between p-3 rounded-lg border hover-elevate transition-all"
                    data-testid={`customer-${customer.id}`}
                  >
                    <div>
                      <p className="font-medium">{customer.name}</p>
                      <p className="text-sm text-muted-foreground">{customer.email}</p>
                    </div>
                    <Badge variant="secondary" data-testid={`tokens-${customer.id}`}>
                      {customer.tokens} tokens
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-8">No customers yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>All Feedback & Sentiment Analysis</CardTitle>
            <CardDescription>Complete feedback history with AI sentiment scores</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3" data-testid="all-feedback-list">
              {allFeedback && allFeedback.length > 0 ? (
                allFeedback.map((fb: any) => (
                  <div
                    key={fb.id}
                    className="p-4 rounded-xl bg-card border hover-elevate transition-all"
                    data-testid={`admin-feedback-${fb.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <p className="text-sm mb-2">{fb.comment}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{fb.customerName}</span>
                          <span>•</span>
                          <span>Rating: {fb.rating}/5</span>
                          <span>•</span>
                          <span>{new Date(fb.createdAt).toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge
                          variant={
                            fb.sentiment.toLowerCase() === "positive"
                              ? "default"
                              : fb.sentiment.toLowerCase() === "negative"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {fb.sentiment}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{Math.round(fb.confidence * 100)}%</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-8">No feedback submitted yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
