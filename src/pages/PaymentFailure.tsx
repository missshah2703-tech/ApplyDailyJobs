import { useNavigate, useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle } from "lucide-react";

export default function PaymentFailure() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const errorMessage = searchParams.get("message") || "Payment failed. Please try again.";

  return (
    <div className="min-h-screen py-16 px-4 flex items-center justify-center">
      <Card className="p-8 md:p-12 max-w-2xl bg-card/50 backdrop-blur border-secondary/30 text-center">
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center">
            <XCircle className="w-12 h-12 text-red-500" />
          </div>
        </div>

        <h1 className="text-3xl md:text-4xl font-bold mb-4">
          Payment Failed
        </h1>

        <p className="text-lg text-muted-foreground mb-8">
          {errorMessage}
        </p>

        <div className="bg-background/50 rounded-lg p-6 mb-8">
          <h3 className="font-semibold mb-3">Common reasons for payment failure:</h3>
          <ul className="text-left text-sm text-muted-foreground space-y-2">
            <li>• Insufficient funds in your account</li>
            <li>• Incorrect card details</li>
            <li>• Card expired or blocked</li>
            <li>• Payment cancelled by user</li>
            <li>• Network connection issues</li>
          </ul>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            If you continue to experience issues, please contact our support team.
          </p>
          
          <div className="flex gap-3 justify-center">
            <Button
              onClick={() => navigate("/")}
              variant="outline"
              size="lg"
            >
              Go to Home
            </Button>
            <Button
              onClick={() => navigate("/form-auto-apply")}
              className="bg-secondary hover:bg-secondary/90"
              size="lg"
            >
              Try Again
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
