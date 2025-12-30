import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Download, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { token } = useAuth();
  const [isConnectingGmail, setIsConnectingGmail] = useState(false);
  const [isGmailConnected, setIsGmailConnected] = useState(false);
  const [showGmailInfo, setShowGmailInfo] = useState(false);
  
  const paymentId = searchParams.get("paymentId");
  const orderId = searchParams.get("orderId");
  const amount = searchParams.get("amount");

  useEffect(() => {
    // Scroll to top on load
    window.scrollTo(0, 0);
  }, []);

  // After payment, check if Gmail is already connected
  useEffect(() => {
    const checkStatus = async () => {
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE_URL}/api/gmail/status`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!res.ok) return;
        const data = await res.json();
        setIsGmailConnected(!!data.connected);
      } catch {
        // best-effort only
      }
    };

    checkStatus();
  }, [token]);

  const handleConnectGmail = async () => {
    if (!token) {
      toast({
        title: "Login required",
        description: "Please login again before connecting Gmail.",
        variant: "destructive",
      });
      return;
    }

    setIsConnectingGmail(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/gmail/auth-url`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const raw = await response.text();
      let data: unknown = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch (err) {
        console.error("Failed to parse Gmail auth URL response:", raw);
        throw err;
      }

      const url = (data as { url?: string }).url;
      if (!response.ok || !url) {
        console.error("Gmail auth-url backend error:", data);
        const message =
          (data as { error?: string; message?: string }).error ||
          (data as { error?: string; message?: string }).message ||
          "Failed to get Gmail connect URL";
        throw new Error(message);
      }

      window.location.href = url;
    } catch (error) {
      console.error("Connect Gmail error:", error);
      toast({
        title: "Failed to connect Gmail",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsConnectingGmail(false);
    }
  };

  const downloadReceipt = () => {
    const receiptData = {
      paymentId: paymentId || "N/A",
      orderId: orderId || "N/A",
      amount: amount || "0.00",
      date: new Date().toLocaleDateString(),
      time: new Date().toLocaleTimeString()
    };

    // Create receipt HTML
    const receiptHtml = ` 
      <!DOCTYPE html>
      <html>
      <head>
        <title>Payment Receipt - ApplyDailyJobs.com</title>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh; 
            display: flex; 
            align-items: center; 
            justify-content: center;
            padding: 20px;
          }
          .receipt-container {
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            overflow: hidden;
            max-width: 500px;
            width: 100%;
          }
          .header { 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
            position: relative;
          }
          .header::after {
            content: '';
            position: absolute;
            bottom: -10px;
            left: 50%;
            transform: translateX(-50%);
            width: 0;
            height: 0;
            border-left: 20px solid transparent;
            border-right: 20px solid transparent;
            border-top: 20px solid #764ba2;
          }
          .logo { 
              display: inline-flex;
              align-items: center;
              justify-content: center;
              margin-bottom: 8px;
          }
            .logo img {
              height: 40px;
              width: auto;
              display: block;
            }
            .brand-name {
              font-size: 20px;
              font-weight: 600;
              color: #111827;
            }
          .title { 
            font-size: 18px; 
            opacity: 0.9;
            font-weight: 300;
          }
          .content {
            padding: 40px 30px;
          }
          .details { 
            background: #f8fafc;
            border-radius: 15px;
            padding: 25px;
            margin: 20px 0;
          }
          .row { 
            display: flex; 
            justify-content: space-between; 
            align-items: center;
            padding: 12px 0; 
            border-bottom: 1px solid #e2e8f0;
          }
          .row:last-child { border-bottom: none; }
          .label { 
            font-weight: 600;
            color: #4a5568;
            font-size: 14px;
          }
          .value { 
            text-align: right;
            color: #2d3748;
            font-weight: 500;
            font-family: 'Courier New', monospace;
          }
          .amount-row {
            background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
            border-radius: 10px;
            padding: 15px;
            margin: 20px 0;
            color: white;
          }
          .amount-row .label, .amount-row .value {
            color: white;
            font-size: 16px;
            font-weight: bold;
          }
          .service-badge {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 600;
            display: inline-block;
          }
          .footer { 
            text-align: center; 
            padding: 30px;
            background: #f7fafc;
            color: #718096;
            border-top: 1px solid #e2e8f0;
          }
          .footer p {
            margin: 8px 0;
            font-size: 14px;
          }
          .footer .support {
            color: #667eea;
            font-weight: 600;
          }
          .success-icon {
            background: #48bb78;
            color: white;
            width: 50px;
            height: 50px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 20px;
            font-size: 24px;
          }
          @media print {
            body { background: white; }
            .receipt-container { box-shadow: none; }
          }
        </style>
      </head>
      <body>
        <div class="receipt-container">
          <div class="header">
            <div class="logo">
              <img src="${window.location.origin}/ApplyDailyJobs--Logo.png" alt="ApplyDailyJobs.com logo" />
            </div>
            <div class="brand-name">ApplyDailyJobs.com</div>
            <div class="title">Payment Receipt</div>
          </div>
          
          <div class="content">
            <div class="success-icon">✓</div>
            
            <div class="details">
              <div class="row">
                <span class="label">Payment ID</span>
                <span class="value">${receiptData.paymentId}</span>
              </div>
              <div class="row">
                <span class="label">Order ID</span>
                <span class="value">${receiptData.orderId}</span>
              </div>
              <div class="row">
                <span class="label">Date & Time</span>
                <span class="value">${receiptData.date} at ${receiptData.time}</span>
              </div>
              <div class="row">
                <span class="label">Service</span>
                <span class="value">
                  <span class="service-badge">AI Auto-Apply Subscription</span>
                </span>
              </div>
            </div>
            
            <div class="amount-row">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span class="label">Amount Paid</span>
                <span class="value">AED ${receiptData.amount}</span>
              </div>
            </div>
          </div>
          
          <div class="footer">
            <p><strong>Thank you for choosing ApplyDailyJobs.com! 🎉</strong></p>
            <p>Your subscription is now active and we'll start applying to jobs immediately.</p>
            <p>For support, contact us at <span class="support">admin@applydailyjobs.com</span></p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Create and download the receipt
    const blob = new Blob([receiptHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AutoApply_Receipt_${paymentId || 'payment'}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen py-16 px-4 flex items-center justify-center">
      <Card className="p-8 md:p-12 max-w-2xl bg-card/50 backdrop-blur border-secondary/30 text-center">
        <Dialog open={showGmailInfo} onOpenChange={setShowGmailInfo}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Connect Gmail for Auto-Apply</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>
                To send applications on your behalf, we connect to your Gmail using the
                minimal send-only permission <span className="font-mono text-xs">https://www.googleapis.com/auth/gmail.send</span>.
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>We <span className="font-semibold">cannot read</span> your inbox or existing emails.</li>
                <li>We only send job applications that you trigger via this platform.</li>
                <li>You can revoke access anytime from your Google Account &gt; Security &gt; Third‑party access.</li>
              </ul>
              <p className="text-xs">
                By continuing, you allow ApplyDailyJobs.com to send job application emails from your Gmail
                according to your selected plan and limits.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowGmailInfo(false)}
                  disabled={isConnectingGmail}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={async () => {
                    setShowGmailInfo(false);
                    await handleConnectGmail();
                  }}
                  disabled={isConnectingGmail}
                >
                  {isConnectingGmail ? "Connecting..." : "Continue & Connect Gmail"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
        </div>

        <h1 className="text-3xl md:text-4xl font-bold mb-4">
          <span className="text-gradient">Payment Successful!</span>
        </h1>

        <p className="text-lg text-muted-foreground mb-8">
          Your subscription is now active. Next, connect your Gmail so we can send applications from your email.
        </p>

        <div className="bg-background/50 rounded-lg p-6 mb-8 space-y-3 text-left">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Payment ID:</span>
            <span className="font-mono text-sm">{paymentId || "N/A"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Order ID:</span>
            <span className="font-mono text-sm">{orderId || "N/A"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Amount Paid:</span>
            <span className="font-semibold">AED {amount || "0.00"}</span>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            You'll receive a confirmation email shortly with your payment receipt.
          </p>
          
          <div className="flex gap-3 justify-center flex-wrap">
            <Button
              onClick={downloadReceipt}
              size="lg"
              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 border-0"
            >
              <Download className="w-4 h-4 mr-2" />
              Download Receipt
            </Button>
            <Button
              onClick={() => navigate("/")}
              variant="outline"
              size="lg"
              className="hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Go to Home
            </Button>
            <Button
              onClick={() => navigate("/dashboard")}
              className="bg-gradient-to-r from-secondary to-primary hover:from-secondary/90 hover:to-primary/90 text-white font-semibold shadow-lg"
              size="lg"
            >
              Go to Dashboard
            </Button>
          </div>

          {!isGmailConnected && (
            <div className="mt-8 p-4 rounded-xl bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 border border-red-200 dark:border-red-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-red-500/10 flex items-center justify-center flex-shrink-0">
                  <Mail className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-red-900 dark:text-red-100">
                    Connect Gmail for Auto-Apply
                  </p>
                  <p className="text-xs text-red-700 dark:text-red-200/80">
                    Step 2: connect your Gmail account so we can send paid-mode applications directly from your email ID.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowGmailInfo(true)}
                disabled={isConnectingGmail}
                className="sm:w-auto w-full border-2 border-red-500 bg-black/90 text-red-100 hover:bg-black dark:bg-black dark:text-red-100 dark:border-red-500 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isConnectingGmail
                  ? <span className="text-xs">Connecting...</span>
                  : (
                    <span className="flex items-center gap-2 text-xs sm:text-sm">
                      <Mail className="w-4 h-4" />
                      Connect Gmail
                    </span>
                    )}
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
