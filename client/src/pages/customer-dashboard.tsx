import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Brain, Coins, LogOut, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function CustomerDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ["/api/auth/session"],
  });

  const { data: customerData } = useQuery({
    queryKey: ["/api/customer/me"],
    enabled: session?.authenticated && session?.role === "customer",
  });

  const { data: myFeedback } = useQuery({
    queryKey: ["/api/customer/my-feedback"],
    enabled: session?.authenticated && session?.role === "customer",
    refetchInterval: 5000,
  });

  const logoutMutation = useMutation({
    mutationFn: async () => apiRequest("/api/auth/logout", { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
      toast({ title: "Logged out successfully" });
      setLocation("/customer-login");
    },
  });

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Brain className="w-12 h-12 animate-pulse mx-auto mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!session?.authenticated || session?.role !== "customer") {
    setLocation("/customer-login");
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 bg-background/95 backdrop-blur-sm z-50 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-[hsl(271,91%,65%)] rounded-lg flex items-center justify-center">
                <Brain className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">My Dashboard</h1>
                <p className="text-sm text-muted-foreground">Welcome back, {customerData?.customer?.name}</p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => logoutMutation.mutate()}
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border-l-4 border-l-[hsl(271,91%,65%)]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Coins className="w-4 h-4" />
                NeuraFeed Tokens
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-[hsl(271,91%,65%)]" data-testid="text-customer-tokens">
                {customerData?.customer?.tokens || 0} 🪙
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Earned from feedback submissions
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-primary">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Total Feedback
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-primary" data-testid="text-feedback-count">
                {myFeedback?.length || 0}
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Submissions analyzed by AI
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>My Feedback History</CardTitle>
            <CardDescription>All your submissions and sentiment analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3" data-testid="feedback-history">
              {myFeedback && myFeedback.length > 0 ? (
                myFeedback.map((fb: any) => (
                  <div
                    key={fb.id}
                    className="p-4 rounded-xl bg-card border border-card-border hover-elevate transition-all"
                    data-testid={`feedback-${fb.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <p className="text-sm text-foreground mb-2">{fb.comment}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>Rating: {fb.rating}/5</span>
                          <span>•</span>
                          <span>{new Date(fb.createdAt).toLocaleDateString()}</span>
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
                          data-testid={`sentiment-${fb.id}`}
                        >
                          {fb.sentiment}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {Math.round(fb.confidence * 100)}% confident
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-muted-foreground">
                  No feedback submitted yet
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-center">
          <Button
            size="lg"
            onClick={() => setLocation("/feedback")}
            data-testid="button-submit-new-feedback"
          >
            <MessageSquare className="w-4 h-4 mr-2" />
            Submit New Feedback
          </Button>
        </div>
      </div>
    </div>
  );
}
