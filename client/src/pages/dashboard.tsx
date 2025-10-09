import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, TrendingUp, ThumbsUp, BarChart3, Coins, Moon, Sun, ArrowLeft } from "lucide-react";
import { LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import type { MetricsResponse, FeedbackWithCustomer, SentimentTrendPoint, EmotionData } from "@shared/schema";
import { useTheme } from "@/components/ThemeProvider";

export default function Dashboard() {
  const { theme, setTheme } = useTheme();
  const [trendData, setTrendData] = useState<SentimentTrendPoint[]>([]);

  const { data: metrics, isLoading: metricsLoading } = useQuery<MetricsResponse>({
    queryKey: ["/api/metrics"],
    refetchInterval: 5000,
  });

  const { data: feedbackList, isLoading: feedbackLoading } = useQuery<FeedbackWithCustomer[]>({
    queryKey: ["/api/feedback/latest"],
    refetchInterval: 5000,
  });

  useEffect(() => {
    if (metrics) {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      
      setTrendData(prev => {
        const newData = [...prev, { time: timeStr, score: metrics.avgSentimentScore }];
        return newData.slice(-10);
      });
    }
  }, [metrics]);

  const emotionData: EmotionData[] = [
    { emotion: "Positive", value: parseInt(metrics?.positiveRatio || "0"), fill: "hsl(var(--chart-2))" },
    { emotion: "Neutral", value: parseInt(metrics?.neutralRatio || "0"), fill: "hsl(var(--chart-4))" },
    { emotion: "Negative", value: parseInt(metrics?.negativeRatio || "0"), fill: "hsl(var(--chart-5))" },
  ].filter(item => item.value > 0);

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 bg-background/95 backdrop-blur-sm z-50 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="icon" data-testid="button-back-home">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-primary to-[hsl(271,91%,65%)] rounded-lg flex items-center justify-center">
                  <Brain className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">Dashboard</h1>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span>Live Updates</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/feedback">
                <Button className="gap-2" data-testid="button-submit-feedback">
                  Submit Feedback
                  <Coins className="w-4 h-4" />
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                data-testid="button-theme-toggle"
              >
                {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-chart-1 hover-elevate transition-all duration-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Avg Sentiment Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              {metricsLoading ? (
                <div className="h-8 bg-muted animate-pulse rounded" />
              ) : (
                <div className="text-3xl font-bold font-mono text-[hsl(var(--chart-1))]" data-testid="text-avg-sentiment">
                  {metrics?.avgSentimentScore}%
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-chart-2 hover-elevate transition-all duration-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <ThumbsUp className="w-4 h-4" />
                CSAT Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              {metricsLoading ? (
                <div className="h-8 bg-muted animate-pulse rounded" />
              ) : (
                <div className="text-3xl font-bold font-mono text-[hsl(var(--chart-2))]" data-testid="text-csat">
                  {metrics?.csat}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-chart-4 hover-elevate transition-all duration-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Sentiment Ratio
              </CardTitle>
            </CardHeader>
            <CardContent>
              {metricsLoading ? (
                <div className="h-8 bg-muted animate-pulse rounded" />
              ) : (
                <div className="flex items-center gap-2" data-testid="text-sentiment-ratio">
                  <span className="text-lg font-bold text-[hsl(var(--chart-2))]">{metrics?.positiveRatio}</span>
                  <span className="text-sm text-muted-foreground">/</span>
                  <span className="text-lg font-bold text-[hsl(var(--chart-5))]">{metrics?.negativeRatio}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-[hsl(271,91%,65%)] hover-elevate transition-all duration-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Coins className="w-4 h-4" />
                Total Tokens
              </CardTitle>
            </CardHeader>
            <CardContent>
              {metricsLoading ? (
                <div className="h-8 bg-muted animate-pulse rounded" />
              ) : (
                <div className="text-3xl font-bold font-mono text-[hsl(271,91%,65%)]" data-testid="text-total-tokens">
                  {metrics?.totalTokens} 🪙
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Sentiment Trend</CardTitle>
              <CardDescription>Real-time sentiment score over time</CardDescription>
            </CardHeader>
            <CardContent>
              {trendData.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  No trend data yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="time" 
                      stroke="hsl(var(--muted-foreground))"
                      tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="score" 
                      stroke="hsl(var(--chart-1))" 
                      strokeWidth={3}
                      dot={{ fill: 'hsl(var(--chart-1))' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sentiment Distribution</CardTitle>
              <CardDescription>Breakdown of feedback sentiment</CardDescription>
            </CardHeader>
            <CardContent>
              {emotionData.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  No feedback data yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={emotionData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ emotion, value }) => `${emotion}: ${value}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {emotionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Live Feedback Stream
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            </CardTitle>
            <CardDescription>
              Recent customer feedback with AI sentiment analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 overflow-y-auto max-h-96" data-testid="feedback-stream">
              {feedbackLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-24 bg-muted animate-pulse rounded-xl" />
                ))
              ) : feedbackList && feedbackList.length > 0 ? (
                feedbackList.map((fb) => (
                  <div 
                    key={fb.id} 
                    className="p-4 rounded-xl bg-card border border-card-border hover-elevate transition-all"
                    data-testid={`feedback-item-${fb.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground mb-2 line-clamp-2">{fb.comment}</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs text-muted-foreground">{fb.customerName}</span>
                          <span className="text-xs text-muted-foreground">•</span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(fb.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge 
                          variant={fb.sentiment.toLowerCase() === 'positive' ? 'default' : 
                                  fb.sentiment.toLowerCase() === 'negative' ? 'destructive' : 'secondary'}
                          data-testid={`badge-sentiment-${fb.id}`}
                        >
                          {fb.sentiment}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono">
                          {Math.round(fb.confidence * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-muted-foreground">
                  No feedback submitted yet. Be the first to share your thoughts!
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Admin Actions</CardTitle>
            <CardDescription>Manage feedback and generate test data</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Link href="/admin">
              <Button variant="secondary" data-testid="button-admin-panel">
                Admin Panel
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
