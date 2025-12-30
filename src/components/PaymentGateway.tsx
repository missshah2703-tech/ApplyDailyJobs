import { useState } from "react";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { CreditCard, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type GatewayName = "razorpay" | "paypal" | "test";

interface PaymentSuccessDetails {
  gateway: GatewayName;
  paymentId?: string;
  orderId?: string;
  signature?: string;
  details?: unknown;
  amount: number;
  currency: string;
  subscription: string;
  testMode?: boolean;
  payerId?: string;
}

interface PaymentErrorDetails {
  gateway: GatewayName;
  error: unknown;
}

interface PaymentGatewayProps {
  amount: number; // Amount in AED
  currency?: string;
  description: string;
  subscription: string;
  userEmail: string;
  userName: string;
  onSuccess: (paymentDetails: PaymentSuccessDetails) => void;
  onError: (error: PaymentErrorDetails) => void;
}

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayErrorResponse {
  error: {
    description?: string;
    [key: string]: unknown;
  };
}

interface RazorpayInstance {
  on: (event: string, handler: (response: RazorpayErrorResponse) => void) => void;
  open: () => void;
}

interface RazorpayConstructor {
  new (options: unknown): RazorpayInstance;
}

declare global {
  interface Window {
    Razorpay: RazorpayConstructor;
  }
}

export default function PaymentGateway({
  amount,
  currency = "AED",
  description,
  subscription,
  userEmail,
  userName,
  onSuccess,
  onError,
}: PaymentGatewayProps) {
  const { toast } = useToast();
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "paypal">("razorpay");
  const [isProcessing, setIsProcessing] = useState(false);
  const razorpayKeyId = import.meta.env.VITE_RAZORPAY_KEY_ID;
  const paypalClientId = import.meta.env.VITE_PAYPAL_CLIENT_ID;

  const razorpayConfigured = !!razorpayKeyId && razorpayKeyId !== "your_razorpay_key_id_here";
  const paypalConfigured = !!paypalClientId && paypalClientId !== "your_paypal_client_id_here";

  // Enable test payment skip either via env flag or when no live gateway is configured yet
  const enableTestSkip =
    import.meta.env.VITE_ENABLE_TEST_PAYMENT_SKIP === "true" || (!razorpayConfigured && !paypalConfigured);

  // Convert AED to USD for PayPal (approximate rate: 1 AED = 0.27 USD)
  const amountUSD = (amount * 0.27).toFixed(2);

  const handleRazorpayPayment = () => {
    if (!razorpayConfigured) {
      toast({
        title: "Configuration Error",
        description: "Razorpay is not configured. Please contact support.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);

    const options = {
      key: razorpayKeyId,
      amount: amount * 100, // Convert to paise (Razorpay uses smallest currency unit)
      currency: currency,
      name: "SmartJobPortal",
      description: description,
      image: "/ApplyDailyJobs--Logo.png", // ApplyDailyJobs.com logo with name
      handler: function (response: RazorpaySuccessResponse) {
        setIsProcessing(false);
        onSuccess({
          gateway: "razorpay",
          paymentId: response.razorpay_payment_id,
          orderId: response.razorpay_order_id,
          signature: response.razorpay_signature,
          amount,
          currency,
          subscription,
        });
        
        toast({
          title: "Payment Successful! 🎉",
          description: "Your subscription is now active.",
        });
      },
      prefill: {
        name: userName,
        email: userEmail,
      },
      theme: {
        color: "#7c3aed",
      },
      modal: {
        ondismiss: function () {
          setIsProcessing(false);
          toast({
            title: "Payment Cancelled",
            description: "You cancelled the payment.",
            variant: "destructive",
          });
        },
      },
    };

    const rzp = new window.Razorpay(options);
    
    rzp.on("payment.failed", function (response: RazorpayErrorResponse) {
      setIsProcessing(false);
      onError({
        gateway: "razorpay",
        error: response.error,
      });
      
      toast({
        title: "Payment Failed",
        description: response.error.description || "Please try again.",
        variant: "destructive",
      });
    });

    rzp.open();
  };

  return (
    <Card className="p-8 bg-card/80 backdrop-blur-xl border-secondary/20 shadow-2xl hover:shadow-3xl transition-all duration-500 animate-in fade-in-0 slide-in-from-bottom-4">
      <div className="space-y-6">
        <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-secondary/10 to-primary/10 border border-secondary/20">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-secondary to-primary flex items-center justify-center shadow-lg">
            <CreditCard className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">Payment Method</h3>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <span className="text-lg font-bold text-green-600">Total: {currency} {amount.toFixed(2)}</span>
            </p>
          </div>
        </div>

        {razorpayConfigured || paypalConfigured ? (
          <>
            <RadioGroup
              value={paymentMethod}
              onValueChange={(value: GatewayName) => setPaymentMethod(value)}
              className="space-y-3"
            >
              {razorpayConfigured && (
                <div className="flex items-center space-x-3 p-4 rounded-xl border border-secondary/30 hover:border-secondary/60 hover:bg-secondary/5 cursor-pointer transition-all duration-300 group">
                  <RadioGroupItem value="razorpay" id="razorpay" className="border-secondary/60" />
                  <Label htmlFor="razorpay" className="cursor-pointer flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium group-hover:text-secondary transition-colors">💳 Razorpay</span>
                      <span className="text-xs text-muted-foreground bg-secondary/10 px-2 py-1 rounded-full">Cards, UPI, Wallets</span>
                    </div>
                  </Label>
                </div>
              )}

              {paypalConfigured && (
                <div className="flex items-center space-x-3 p-4 rounded-xl border border-secondary/30 hover:border-secondary/60 hover:bg-secondary/5 cursor-pointer transition-all duration-300 group">
                  <RadioGroupItem value="paypal" id="paypal" className="border-secondary/60" />
                  <Label htmlFor="paypal" className="cursor-pointer flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium group-hover:text-secondary transition-colors">🌍 PayPal</span>
                      <span className="text-xs text-muted-foreground bg-primary/10 px-2 py-1 rounded-full">International Cards</span>
                    </div>
                  </Label>
                </div>
              )}
            </RadioGroup>

            <div className="pt-6 border-t border-secondary/20">
              {paymentMethod === "razorpay" && razorpayConfigured ? (
                <Button
                  onClick={handleRazorpayPayment}
                  disabled={isProcessing}
                  className="w-full bg-gradient-to-r from-secondary to-primary hover:from-secondary/90 hover:to-primary/90 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-300"
                  size="lg"
                >
                  {isProcessing ? (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Processing Payment...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-5 h-5" />
                      Pay {currency} {amount.toFixed(2)} with Razorpay
                    </div>
                  )}
                </Button>
              ) : paypalConfigured ? (
                <PayPalScriptProvider
                  options={{
                    clientId: paypalClientId || "",
                    currency: "USD",
                  }}
                >
                  <PayPalButtons
                    style={{ layout: "vertical", label: "pay" }}
                    createOrder={(data, actions) => {
                      return actions.order.create({
                        intent: "CAPTURE",
                        purchase_units: [
                          {
                            description: description,
                            amount: {
                              value: amountUSD,
                              currency_code: "USD",
                            },
                          },
                        ],
                      });
                    }}
                    onApprove={(data, actions) => {
                      if (!actions.order) return Promise.resolve();
                      
                      return actions.order.capture().then((details) => {
                        onSuccess({
                          gateway: "paypal",
                          orderId: data.orderID,
                          payerId: data.payerID,
                          details,
                          amount,
                          currency,
                          subscription,
                        });
                        
                        toast({
                          title: "Payment Successful! 🎉",
                          description: "Your subscription is now active.",
                        });
                      });
                    }}
                    onError={(err) => {
                      onError({
                        gateway: "paypal",
                        error: err,
                      });
                      
                      toast({
                        title: "Payment Failed",
                        description: "Please try again or use a different payment method.",
                        variant: "destructive",
                      });
                    }}
                  />
                </PayPalScriptProvider>
              ) : null}
            </div>
          </>
        ) : (
          <div className="p-4 rounded-xl bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-sm text-yellow-900 dark:text-yellow-100">
            Live payment gateway is not configured yet. You can use test payment below to continue.
          </div>
        )}

        {enableTestSkip && (
          <div className="pt-4 border-t border-secondary/20">
            <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800 mb-4">
              <p className="text-sm text-yellow-800 dark:text-yellow-200 font-medium mb-2">
                🚧 Testing Mode - Skip Payment for Now
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  // Simulate successful payment for testing
                  onSuccess({
                    gateway: "test",
                    paymentId: "test_" + Date.now(),
                    orderId: "test_order_" + Date.now(),
                    amount,
                    currency,
                    subscription,
                    testMode: true
                  });
                  
                  toast({
                    title: "Test Mode Activated! 🧪",
                    description: "Payment skipped for testing purposes.",
                  });
                }}
                className="w-full hover:bg-yellow-100 dark:hover:bg-yellow-900/40"
              >
                Skip Payment (Testing Only)
              </Button>
            </div>
          </div>
        )}

        <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <p className="text-sm text-green-800 dark:text-green-200 flex items-center justify-center gap-2">
            🔒 <span className="font-medium">
              {razorpayConfigured || paypalConfigured
                ? `Secure payment powered by ${paymentMethod === "razorpay" ? "Razorpay" : "PayPal"}`
                : "Test payment mode active (no live gateway configured)"}
            </span>
          </p>
        </div>
      </div>
    </Card>
  );
}
