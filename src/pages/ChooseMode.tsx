import React, { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { MessageSquare, Zap, Clock, Gift } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { API_BASE_URL } from "@/lib/utils";

const ChooseMode = () => {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { toast } = useToast();

  // If user has already selected a mode / plan earlier, send them
  // straight to their dashboard instead of letting them repeat the
  // onboarding + payment flow.
  useEffect(() => {
    const checkExistingMode = async () => {
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE_URL}/api/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));

        const currentMode = (data.stats?.currentMode || data.mode || data.profile?.package_type || "")
          .toString()
          .toLowerCase();
        const hasActivePaid = !!data.subscription;

        if (hasActivePaid || currentMode === "paid") {
          toast({
            title: "Paid plan already active",
            description: "You already have an active Auto-Apply plan. Manage it from your dashboard.",
          });
          navigate("/dashboard");
        } else if (currentMode === "free") {
          toast({
            title: "Free mode already active",
            description: "You are already set up on Free WhatsApp alerts.",
          });
          navigate("/dashboard");
        }
      } catch (err) {
        console.error("Failed to check existing mode", err);
      }
    };

    checkExistingMode();
  }, [token, navigate, toast]);

  const handleChooseMode = async (mode: "free" | "paid") => {
    try {
      if (!token) {
        toast({
          title: "Please log in",
          description: "You need to sign in before choosing a mode.",
          variant: "destructive",
        });
        navigate("/login");
        return;
      }

      const res = await fetch(`${API_BASE_URL}/api/users/me/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ packageType: mode }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast({
          title: "Failed to save choice",
          description: data.message || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      if (mode === "free") {
        navigate("/form-free");
      } else {
        navigate("/form-auto-apply");
      }
    } catch (error) {
      console.error(error);
      const message =
        error instanceof Error ? error.message : "Failed to update mode. Please try again.";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="container mx-auto max-w-5xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">
            Choose Your <span className="text-gradient">Job Hunt Mode</span>
          </h1>
          <p className="text-lg text-muted-foreground mb-4">
            How would you like to receive job opportunities?
          </p>
          
          {/* Instant Benefit Banner */}
          <div className="bg-gradient-to-r from-green-500/10 to-blue-500/10 rounded-lg p-3 max-w-xl mx-auto">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Gift className="w-4 h-4 text-green-500" />
              <span className="font-semibold text-sm">Instant Reward!</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Get <strong>2 jobs immediately</strong> + daily updates at 9 PM
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Free WhatsApp Mode */}
          <Card className="p-6 bg-card/50 backdrop-blur border-primary/30 hover:border-primary transition-all cursor-pointer group">
            <div className="absolute top-3 right-3">
              <Badge variant="secondary" className="bg-blue-500/20 text-blue-500 text-xs">
                FREE
              </Badge>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <MessageSquare className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Free Mode</h2>
                  <p className="text-primary font-medium text-sm">WhatsApp Job Alerts</p>
                </div>
              </div>

              <p className="text-muted-foreground text-sm">
                Perfect for hands-on job seekers who prefer manual control.
              </p>

              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span><strong>2 jobs instantly</strong> after completing profile</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span><strong>Daily WhatsApp</strong> notifications at 9 PM</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span><strong>Job portal links</strong> - you apply manually</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span><strong>Free forever</strong> - no hidden costs</span>
                </li>
              </ul>

              <Button 
                className="w-full" 
                size="lg"
                onClick={() => handleChooseMode("free")}
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Start Free Mode
              </Button>
            </div>
          </Card>

          {/* Auto-Apply Mode */}
          <Card className="p-6 bg-card/50 backdrop-blur border-secondary/30 hover:border-secondary transition-all cursor-pointer group relative">
            <div className="absolute top-3 right-3">
              <Badge variant="secondary" className="bg-purple-500/20 text-purple-500 text-xs">
                PREMIUM
              </Badge>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-secondary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Zap className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Paid Mode</h2>
                  <p className="text-secondary font-medium text-sm">AI Auto-Applications</p>
                </div>
              </div>

              <p className="text-muted-foreground text-sm">
                Perfect for busy professionals who want complete automation.
              </p>

              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-secondary">✓</span>
                  <span><strong>2 auto-applications</strong> sent immediately</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-secondary">✓</span>
                  <span><strong>Daily auto-apply</strong> at 9 PM</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-secondary">✓</span>
                  <span><strong>Company details</strong> & job descriptions</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-secondary">✓</span>
                  <span><strong>Application tracking</strong> & status updates</span>
                </li>
              </ul>

              <Button 
                className="w-full bg-secondary hover:bg-secondary/90" 
                size="lg"
                onClick={() => handleChooseMode("paid")}
              >
                <Zap className="w-4 h-4 mr-2" />
                Start Premium Mode
              </Button>
            </div>
          </Card>
        </div>
        
        {/* Compact Daily Schedule */}
        <div className="mt-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-orange-500" />
            <span className="font-semibold text-sm">Daily Delivery at 9:00 PM</span>
          </div>
          <div className="flex justify-center gap-4 text-xs text-muted-foreground">
            <span>Free: WhatsApp job links</span>
            <span>•</span>
            <span>Paid: Auto applications sent</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChooseMode;
