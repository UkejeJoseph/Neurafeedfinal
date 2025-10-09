import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Brain, Star, Coins, ArrowLeft } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const feedbackSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  comment: z.string().min(10, "Comment must be at least 10 characters"),
  rating: z.number().min(1).max(5),
});

type FeedbackForm = z.infer<typeof feedbackSchema>;

export default function Feedback() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showSuccess, setShowSuccess] = useState(false);
  const [tokensEarned, setTokensEarned] = useState(0);
  const [selectedRating, setSelectedRating] = useState(0);

  const form = useForm<FeedbackForm>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      name: "",
      email: "",
      comment: "",
      rating: 0,
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: FeedbackForm) => {
      return await apiRequest("POST", "/api/feedback", data);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/metrics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/latest"] });
      setTokensEarned(data.tokensAwarded || 1);
      setShowSuccess(true);
      form.reset();
      setSelectedRating(0);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit feedback",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FeedbackForm) => {
    submitMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8">
        <Link href="/">
          <Button variant="ghost" className="gap-2 mb-6" data-testid="button-back-home">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Button>
        </Link>

        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-[hsl(271,91%,65%)] rounded-lg flex items-center justify-center">
              <Brain className="w-6 h-6 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold">Share Your Feedback</h1>
          </div>
          <p className="text-muted-foreground">
            Help us improve by sharing your thoughts. Earn 1 NeuraFeed token for every feedback submission!
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Feedback Form</CardTitle>
            <CardDescription>
              Your feedback will be analyzed using AI to understand sentiment and emotions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Your name" 
                            {...field} 
                            data-testid="input-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input 
                            type="email" 
                            placeholder="your@email.com" 
                            {...field}
                            data-testid="input-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="comment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your Feedback</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Share your thoughts, experiences, or suggestions..."
                          className="min-h-32 resize-none"
                          {...field}
                          data-testid="input-comment"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="rating"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Overall Rating</FormLabel>
                      <FormControl>
                        <div className="flex gap-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => {
                                setSelectedRating(star);
                                field.onChange(star);
                              }}
                              className="transition-all hover:scale-110"
                              data-testid={`button-star-${star}`}
                            >
                              <Star
                                className={`w-8 h-8 ${
                                  star <= (selectedRating || field.value)
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-gray-600"
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  size="lg" 
                  className="w-full gap-2"
                  disabled={submitMutation.isPending}
                  data-testid="button-submit-feedback-form"
                >
                  {submitMutation.isPending ? (
                    "Analyzing..."
                  ) : (
                    <>
                      Submit Feedback
                      <Coins className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent data-testid="dialog-success">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-[hsl(271,91%,65%)] flex items-center justify-center">
                <Coins className="w-6 h-6 text-primary-foreground" />
              </div>
              Thank You!
            </DialogTitle>
            <DialogDescription className="pt-4 space-y-4">
              <p className="text-base">
                Your feedback has been successfully submitted and analyzed using AI sentiment analysis.
              </p>
              <div className="p-4 rounded-lg bg-gradient-to-r from-[hsl(271,91%,65%)]/20 to-primary/20 border border-[hsl(271,91%,65%)]/30">
                <p className="text-sm text-muted-foreground mb-2">Tokens Earned</p>
                <p className="text-3xl font-bold font-mono text-[hsl(271,91%,65%)]" data-testid="text-tokens-earned">
                  +{tokensEarned} 🪙
                </p>
              </div>
              <div className="flex gap-3 pt-2">
                <Button 
                  onClick={() => setLocation("/dashboard")} 
                  className="flex-1"
                  data-testid="button-view-dashboard-success"
                >
                  View Dashboard
                </Button>
                <Button 
                  onClick={() => setShowSuccess(false)} 
                  variant="outline" 
                  className="flex-1"
                  data-testid="button-close-success"
                >
                  Submit Another
                </Button>
              </div>
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
