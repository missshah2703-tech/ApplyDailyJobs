import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import GoogleSignIn from "@/components/GoogleSignIn";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2 } from "lucide-react";

export default function Signup() {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [signupEmail, setSignupEmail] = useState("");

  useEffect(() => {
    // If already logged in, redirect to home
    if (isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, navigate]);

  const handleGoogleSuccess = () => {
    // Redirect to choose mode page after successful signup
    navigate("/choose-mode");
  };

  const handleEmailSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!acceptTerms) {
      toast({
        title: "Terms Required",
        description: "Please accept the terms and conditions",
        variant: "destructive",
      });
      return;
    }

    const form = e.currentTarget;
    const firstName = (form.elements.namedItem("firstName") as HTMLInputElement).value.trim();
    const lastName = (form.elements.namedItem("lastName") as HTMLInputElement).value.trim();
    const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim();

    setIsSubmitting(true);

    try {
      // Start signup: backend will create a pending user and send magic-link email
      const res = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          firstName,
          lastName,
        }),
      });

      const data = await res.json();

      // If backend says signup already started, treat it as success and
      // just ask user to check their inbox instead of showing an error.
      if (!res.ok && data?.message && data.message.includes("Signup already started")) {
        toast({
          title: "Check your inbox",
          description: data.message,
        });
        setEmailSent(true);
        setSignupEmail(email);
        setIsSubmitting(false);
        return;
      }

      if (!res.ok || data?.success === false) {
        toast({
          title: "Signup Failed",
          description: data?.message || "Please try again",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      toast({
        title: "Check your inbox",
        description: data?.message || "We've sent you a secure link to finish signup.",
      });
      setEmailSent(true);
      setSignupEmail(email);
    } catch (error) {
      toast({
        title: "Signup Failed",
        description:
          error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen py-16 px-4 flex items-center justify-center">
      <Card className="p-8 md:p-12 max-w-md w-full bg-card/50 backdrop-blur border-secondary/30">
        <div className="flex flex-col items-center mb-8">
          <img src="/ApplyDailyJobs--Logo.png" alt="ApplyDailyJobs.com logo" className="w-20 h-20 mb-4" />
          <h1 className="text-3xl md:text-4xl font-bold text-center mb-2">
            <span className="text-gradient">Get Started</span>
          </h1>
          <p className="text-muted-foreground text-center">
            Create your account and receive a secure login link
          </p>
        </div>

        {emailSent ? (
          <div className="space-y-4 text-center">
            <div className="bg-secondary/10 rounded-lg p-4 space-y-2">
              <p className="text-sm font-medium">Check your email</p>
              <p className="text-xs text-muted-foreground">
                We have sent a secure link to <span className="font-semibold">{signupEmail}</span> to
                complete your signup and create a password.
              </p>
            </div>
            <Button
              className="w-full"
              onClick={() => navigate("/login")}
              variant="outline"
            >
              Go to Login
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-secondary/10 rounded-lg p-4 space-y-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-secondary mt-0.5" />
                <p className="text-sm">Free daily job recommendations</p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-secondary mt-0.5" />
                <p className="text-sm">AI-powered auto-apply feature</p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-secondary mt-0.5" />
                <p className="text-sm">Track all your applications</p>
              </div>
            </div>

            <GoogleSignIn onSuccess={handleGoogleSuccess} />

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-card text-muted-foreground">
                  Or sign up with email
                </span>
              </div>
            </div>

            {/* Email Signup Form (no password; magic-link based) */}
            <form onSubmit={handleEmailSignup} className="space-y-4" noValidate>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    name="firstName"
                    type="text"
                    required
                    placeholder="John"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    name="lastName"
                    type="text"
                    required
                    placeholder="Doe"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="john.doe@example.com"
                />
              </div>

              <div className="flex items-start gap-2">
                <Checkbox
                  id="terms"
                  checked={acceptTerms}
                  onCheckedChange={(checked) => setAcceptTerms(checked as boolean)}
                />
                <Label htmlFor="terms" className="text-sm leading-5 cursor-pointer">
                  I agree to the{" "}
                  <Button
                    type="button"
                    variant="link"
                    className="p-0 h-auto font-semibold text-secondary"
                    onClick={() => navigate("/terms")}
                  >
                    Terms and Conditions
                  </Button>{" "}
                  and{" "}
                  <Button
                    type="button"
                    variant="link"
                    className="p-0 h-auto font-semibold text-secondary"
                    onClick={() => navigate("/privacy")}
                  >
                    Privacy Policy
                  </Button>
                </Label>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={isSubmitting || !acceptTerms}
              >
                {isSubmitting ? "Creating Account..." : "Create Account"}
              </Button>
            </form>

            <div className="text-center text-sm text-muted-foreground">
              <p>
                Already have an account?{" "}
                <Button
                  variant="link"
                  className="text-secondary p-0 h-auto font-semibold"
                  onClick={() => navigate("/login")}
                >
                  Sign in
                </Button>
              </p>
            </div>

            <div className="pt-4 border-t border-border">
              <p className="text-xs text-center text-muted-foreground">
                By signing up, you agree to our{" "}
                <a href="/terms" className="text-secondary hover:underline">
                  Terms & Conditions
                </a>{" "}
                and{" "}
                <a href="/privacy" className="text-secondary hover:underline">
                  Privacy Policy
                </a>
              </p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
