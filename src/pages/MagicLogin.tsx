import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/utils";

export default function MagicLogin() {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { login } = useAuth();

  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const t = params.get("token");
    setToken(t);

    if (!t) {
      toast({
        title: "Invalid link",
        description: "This signup link is missing or invalid.",
        variant: "destructive",
      });
    }
  }, [location.search, toast]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;

    if (!password || password.length < 6) {
      toast({
        title: "Weak password",
        description: "Password must be at least 6 characters.",
        variant: "destructive",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Make sure both passwords are the same.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/complete-magic-link`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        toast({
          title: "Link error",
          description: data.message || "This link is invalid or expired.",
          variant: "destructive",
        });
        return;
      }

      login(
        {
          id: data.user.id,
          email: data.user.email,
          firstName: data.user.firstName || "",
          lastName: data.user.lastName || "",
          googleId: "",
          role: data.user.role,
        },
        data.token
      );

      toast({
        title: "Signup complete!",
        description: "Your account is ready. Welcome to ApplyDailyJobs.com.",
      });

      navigate("/choose-mode");
    } catch (err) {
      toast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "Failed to complete signup.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen py-16 px-4 flex items-center justify-center">
      <Card className="p-8 md:p-10 max-w-md w-full bg-card/70 backdrop-blur border-primary/30">
        <div className="mb-6 text-center">
          <h1 className="text-2xl md:text-3xl font-bold mb-2">
            <span className="text-gradient">Create Your Password</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Set a secure password to finish your ApplyDailyJobs.com signup.
          </p>
        </div>

        {!token ? (
          <p className="text-sm text-red-500 text-center">
            This link is invalid. Please request a new signup email.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                minLength={6}
                required
              />
            </div>

            <Button
              type="submit"
              className="w-full mt-2"
              size="lg"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving..." : "Save Password & Continue"}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
