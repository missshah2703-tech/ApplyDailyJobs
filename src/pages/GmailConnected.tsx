import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MailCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/utils";

const GmailConnected = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, token } = useAuth();
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  const handleSendTestEmail = async () => {
    if (!token || !user?.email) {
      toast({
        title: "Not logged in",
        description: "Please log in again before sending a test email.",
        variant: "destructive",
      });
      return;
    }

    setIsSendingTest(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/gmail/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: user.email,
          subject: "Test email from ApplyDailyJobs.com",
          body: `<p>This is a test email to confirm your Gmail connection with <strong>ApplyDailyJobs.com</strong>.</p>`,
        }),
      });

      const data: unknown = await res.json().catch(() => ({}));

      if (!res.ok) {
        const code = (data as { code?: string })?.code;

        if (code === "NO_ACTIVE_SUBSCRIPTION") {
          toast({
            title: "Test email not sent",
            description:
              "Your first 10 auto-applies are already used. Gmail is connected, but you now need an active plan to send more auto-apply emails.",
            variant: "destructive",
          });
        } else if (code === "DAILY_LIMIT_REACHED") {
          toast({
            title: "Daily limit reached",
            description:
              "You have reached today's auto-apply limit for your plan. Gmail is connected correctly; please try again tomorrow.",
            variant: "destructive",
          });
        } else {
          const message = (data as { message?: string })?.message;
          toast({
            title: "Failed to send test email",
            description: message || "Please try again.",
            variant: "destructive",
          });
        }
        return;
      }

      toast({
        title: "Test email sent",
        description: `We have sent a test email to ${user.email}. Please check your inbox (and spam folder).`,
      });
    } catch (err) {
      toast({
        title: "Failed to send test email",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleDisconnect = async () => {
    if (!token) {
      toast({
        title: "Not logged in",
        description: "Please log in again before disconnecting Gmail.",
        variant: "destructive",
      });
      return;
    }

    setIsDisconnecting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/gmail/disconnect`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const data: unknown = await res.json().catch(() => ({}));
        const message = (data as { message?: string })?.message;
        throw new Error(message || "Failed to disconnect Gmail");
      }

      toast({
        title: "Gmail disconnected",
        description: "We have removed your Gmail connection from ApplyDailyJobs.com.",
      });

      navigate("/dashboard");
    } catch (err) {
      toast({
        title: "Failed to disconnect Gmail",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDisconnecting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-background via-background/95 to-secondary/5">
      <div className="w-full max-w-md">
        <Card className="p-8 text-center space-y-6 bg-card/80 backdrop-blur-xl border-secondary/20 shadow-2xl">
          <div className="w-16 h-16 mx-auto rounded-full bg-green-500/10 flex items-center justify-center mb-2">
            <MailCheck className="w-8 h-8 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold">Gmail Connected</h1>
          <p className="text-sm text-muted-foreground">
            Your Gmail account has been linked successfully. We will use it to
            send auto-apply emails on your behalf when you activate the paid mode.
          </p>
          <div className="space-y-2 text-xs text-muted-foreground">
            <p>
              You can safely close this tab or go back to your dashboard.
            </p>
          </div>
          <div className="flex flex-col gap-3 mt-4">
            <Button
              variant="outline"
              disabled={isSendingTest}
              onClick={handleSendTestEmail}
            >
              {isSendingTest ? "Sending test email..." : "Send test email"}
            </Button>
            <Button onClick={() => navigate("/form-auto-apply")}>Go to Auto-Apply</Button>
            <Button
              variant="outline"
              disabled={isDisconnecting}
              onClick={handleDisconnect}
            >
              {isDisconnecting ? "Disconnecting..." : "Disconnect Gmail"}
            </Button>
            <Button variant="ghost" onClick={() => navigate("/dashboard")}>
              Back to Dashboard
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default GmailConnected;
