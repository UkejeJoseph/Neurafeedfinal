import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Brain, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function AdminLogin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const { data: session } = useQuery({
    queryKey: ["/api/auth/session"],
  });

  useEffect(() => {
    if ((session as any)?.authenticated && (session as any)?.role === "admin") {
      setLocation("/admin-dashboard");
    }
  }, [session, setLocation]);

  const loginMutation = useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
      }
      return res.json();
    },
    onSuccess: (data: any) => {
      if (data.user?.role === "admin") {
        queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
        toast({ title: "Admin access granted" });
        setLocation("/admin-dashboard");
      } else {
        toast({ title: "Access denied", description: "Admin credentials required", variant: "destructive" });
      }
    },
    onError: (error: any) => {
      toast({ title: "Login failed", description: error.message, variant: "destructive" });
    },
  });

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-12 h-12 bg-gradient-to-br from-primary to-[hsl(271,91%,65%)] rounded-lg flex items-center justify-center">
            <Shield className="w-7 h-7 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Admin Portal</h1>
            <p className="text-sm text-muted-foreground">NeuraFeed Management</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Admin Login</CardTitle>
            <CardDescription>Enter your admin credentials to access the management dashboard</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-email">Admin Email</Label>
              <Input
                id="admin-email"
                type="email"
                placeholder="admin@neurafeed.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="input-admin-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                data-testid="input-admin-password"
              />
            </div>
            <Button
              className="w-full"
              onClick={() => loginMutation.mutate({ email, password })}
              disabled={loginMutation.isPending}
              data-testid="button-admin-login"
            >
              <Shield className="w-4 h-4 mr-2" />
              {loginMutation.isPending ? "Authenticating..." : "Login as Admin"}
            </Button>
          </CardContent>
        </Card>

        <div className="mt-4 text-center">
          <Button variant="ghost" onClick={() => setLocation("/")} data-testid="link-back-home">
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  );
}
