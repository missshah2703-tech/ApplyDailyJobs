import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, CreditCard, AlertTriangle, Calendar, ArrowLeft, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";

const RefundPolicy = () => {
  const navigate = useNavigate();

  const sections = [
    {
      icon: FileText,
      title: "Overview",
      description:
        "This Refund & Cancellation Policy applies to all paid plans and subscriptions purchased on ApplyDailyJobs.com. Our services are delivered digitally and begin immediately after a successful payment.",
    },
    {
      icon: RefreshCw,
      title: "Refund Eligibility",
      description:
        "We offer a 14-day refund window on first-time premium subscriptions. To be eligible, you must contact us within 14 calendar days of purchase and your account must not have used the bulk auto-apply feature for more than a reasonable trial (for example, a small number of test applications).",
    },
    {
      icon: CreditCard,
      title: "Non-Refundable Payments",
      description:
        "Renewals of existing subscriptions, promotional or discounted plans, and payments made after the initial 14-day period are non-refundable. Once a job application campaign has been executed in full, the associated service fee is considered consumed.",
    },
    {
      icon: AlertTriangle,
      title: "How to Request a Refund",
      description:
        "To request a refund, please email support@applydailyjobs.com from your registered email address, including your payment reference, registered mobile number, and a brief reason for the request. Our team will review your request and respond within 2–4 business days.",
    },
  ];

  return (
    <div className="min-h-screen pt-20 pb-16">
      {/* Header Section */}
      <section className="py-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/5 to-background" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto">
            <Button
              variant="ghost"
              onClick={() => navigate(-1)}
              className="mb-6 group"
            >
              <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
              Back
            </Button>

            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-6">
                <RefreshCw className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                Cancellation & <span className="text-gradient">Refunds</span>
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Please read this policy carefully before purchasing any paid plan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="pb-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto space-y-6">
            {sections.map((section, index) => (
              <Card
                key={section.title}
                className="p-6 md:p-8 bg-card/50 backdrop-blur border-2 hover:border-primary/20 transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center flex-shrink-0">
                    <section.icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold mb-3">
                      {index + 1}. {section.title}
                    </h2>
                    <p className="text-muted-foreground leading-relaxed">
                      {section.description}
                    </p>
                  </div>
                </div>
              </Card>
            ))}

            <Card className="p-6 md:p-8 bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-2 border-amber-500/20">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-3 text-amber-600 dark:text-amber-400">
                    Important Notes
                  </h3>
                  <p className="text-muted-foreground mb-2">
                    Refund decisions are made at the sole discretion of ApplyDailyJobs.com based on usage of the service and compliance with this policy.
                  </p>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>
                      Last updated: {new Date().toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
};

export default RefundPolicy;
