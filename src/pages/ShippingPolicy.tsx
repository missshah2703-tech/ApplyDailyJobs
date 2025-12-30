import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package, Globe2, Mail, Calendar, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const ShippingPolicy = () => {
  const navigate = useNavigate();

  const sections = [
    {
      icon: Globe2,
      title: "Digital Service Only",
      description:
        "ApplyDailyJobs.com provides digital, cloud-based job application and career support services. We do not ship any physical products to customers.",
    },
    {
      icon: Mail,
      title: "Service Delivery",
      description:
        "Access to your account, plans, and features is provided instantly after a successful online payment. All communication and updates are shared via email and in-app notifications.",
    },
    {
      icon: Package,
      title: "Shipping Charges",
      description:
        "Because we do not deliver any physical goods, there are no shipping, handling, or courier charges associated with any of our plans.",
    },
    {
      icon: Globe2,
      title: "Service Availability",
      description:
        "Our services are available online from anywhere with a stable internet connection. Some features or payment options may be limited in certain regions based on local regulations or payment partner rules.",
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
                <Package className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                Shipping <span className="text-gradient">Policy</span>
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Information about how our purely digital services are delivered.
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

            <Card className="p-6 md:p-8 bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border-2 border-emerald-500/20">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center flex-shrink-0">
                  <Globe2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-3 text-emerald-600 dark:text-emerald-400">
                    Last Updated
                  </h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {new Date().toLocaleDateString("en-US", {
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

export default ShippingPolicy;
