import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Pricing = () => {
  const navigate = useNavigate();

  const plans = [
    {
      name: "Starter",
      daily: "10",
      weeklyPrice: 20,
      monthlyPrice: 72,
      promoMonthly: 72,
      features: [
        "10 auto-applies per day",
        "WhatsApp status updates",
        "UAE job focus",
        "Resume optimization"
      ]
    },
    {
      name: "Pro",
      daily: "25",
      weeklyPrice: 45,
      monthlyPrice: 162,
      promoMonthly: 162,
      popular: true,
      features: [
        "25 auto-applies per day",
        "WhatsApp status updates",
        "Priority matching",
        "Resume optimization",
        "Cover letter templates"
      ]
    },
    {
      name: "Ultra",
      daily: "50",
      weeklyPrice: 80,
      monthlyPrice: 288,
      promoMonthly: 288,
      features: [
        "50 auto-applies per day",
        "WhatsApp status updates",
        "Highest priority matching",
        "Resume optimization",
        "Custom cover letters",
        "Dedicated support"
      ]
    }
  ];

  return (
    <div className="min-h-screen py-16 px-4">
      <div className="container mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Choose Your <span className="text-gradient">Plan</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-6">
            First 10 auto-applies are FREE • Switch or cancel anytime
          </p>
          <p className="text-sm text-muted-foreground">
            UAE-only for Phase 1 • All prices in AED
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {plans.map((plan, index) => (
            <Card 
              key={index}
              className={`p-8 relative ${
                plan.popular 
                  ? "border-secondary/50 bg-secondary/5 glow-secondary" 
                  : "border-primary/20 bg-card/50"
              } backdrop-blur`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="bg-secondary text-secondary-foreground px-4 py-1 rounded-full text-sm font-semibold">
                    MOST POPULAR
                  </span>
                </div>
              )}

              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                  <p className="text-muted-foreground">
                    {plan.daily} applications per day
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-bold">AED {plan.weeklyPrice}</span>
                      <span className="text-muted-foreground">/week</span>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    or AED {plan.promoMonthly}/month (10% off)
                  </div>
                </div>

                <ul className="space-y-3">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <Check className={`w-5 h-5 mt-0.5 ${plan.popular ? "text-secondary" : "text-primary"}`} />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button 
                  className={`w-full ${
                    plan.popular 
                      ? "bg-secondary hover:bg-secondary/90" 
                      : ""
                  }`}
                  size="lg"
                  onClick={() =>
                    navigate(
                      `/form-auto-apply?dailyLimit=${plan.daily}&billing=weekly`
                    )
                  }
                >
                  Select Plan
                </Button>
              </div>
            </Card>
          ))}
        </div>

        <Card className="p-8 bg-card/50 backdrop-blur border-primary/20 max-w-3xl mx-auto">
          <h3 className="text-xl font-bold mb-4">Plan Details</h3>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li>✓ All plans include the first 10 auto-applies completely FREE</li>
            <li>✓ No hidden fees - pay only for what you use</li>
            <li>✓ Cancel anytime with no penalties</li>
            <li>✓ Switch plans based on your needs</li>
            <li>✓ 100% focused on UAE job market</li>
            <li>✓ Secure payment processing with UAE bank settlement</li>
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default Pricing;
