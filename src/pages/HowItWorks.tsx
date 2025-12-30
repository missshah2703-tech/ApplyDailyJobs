import { Upload, Settings, Zap, CheckCircle, ArrowRight, Clock, Smartphone, MessageCircle, Mail, Bot, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";

const HowItWorks = () => {
  const navigate = useNavigate();

  const steps = [
    {
      icon: Upload,
      title: "Sign Up & Choose Mode",
      description: "Create your account and select between Free Mode (WhatsApp notifications) or Paid Mode (automatic applications).",
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: Settings,
      title: "Complete Your Profile",
      description: "Fill out your details, upload resume, set preferences for location, designation, and salary expectations.",
      color: "from-purple-500 to-pink-500"
    },
    {
      icon: Zap,
      title: "Instant Job Matching",
      description: "Get 2 instant job matches based on your profile. See immediate results after form completion.",
      color: "from-orange-500 to-red-500"
    },
    {
      icon: CheckCircle,
      title: "Daily Job Delivery",
      description: "Receive fresh job opportunities daily at 9 PM through your selected mode (WhatsApp or Auto-Apply).",
      color: "from-green-500 to-emerald-500"
    }
  ];

  const modeComparison = [
    {
      title: "Free Mode",
      subtitle: "WhatsApp Notifications",
      color: "from-blue-500 to-cyan-500",
      icon: MessageCircle,
      features: [
        "✓ 2 jobs immediately after signup",
        "✓ Daily job notifications at 9 PM via WhatsApp",
        "✓ Manual application (you apply yourself)",
        "✓ Job links sent to your WhatsApp",
        "✓ Free forever",
        "✓ Perfect for hands-on job seekers"
      ],
      process: "You receive → You review → You apply manually"
    },
    {
      title: "Paid Mode", 
      subtitle: "Auto Applications",
      color: "from-purple-500 to-pink-500",
      icon: Bot,
      features: [
        "✓ 2 jobs applied automatically after signup",
        "✓ Daily auto-applications at 9 PM",
        "✓ AI applies directly to companies",
        "✓ Company contact details provided",
        "✓ Application tracking & status updates",
        "✓ Perfect for busy professionals"
      ],
      process: "You setup → AI finds → AI applies automatically"
    }
  ];

  return (
    <div className="min-h-screen pt-4 md:pt-20">
      {/* Hero Section */}
      <section className="pt-6 pb-10 md:py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/5 to-background" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <Zap className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 sm:mb-4 leading-tight">
              How <span className="text-gradient">ApplyDailyJobs.com</span> Works
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground mb-6 sm:mb-8 max-w-2xl mx-auto leading-snug">
              Simple 4-step process to land your dream job. Choose your preferred mode and let us handle the rest.
            </p>
            
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12 max-w-2xl mx-auto">
              <div className="text-center">
                <div className="text-xl md:text-2xl font-bold text-primary leading-tight">2</div>
                <div className="text-xs sm:text-sm text-muted-foreground leading-snug">Instant Jobs</div>
              </div>
              <div className="text-center">
                <div className="text-xl md:text-2xl font-bold text-primary leading-tight">9 PM</div>
                <div className="text-xs sm:text-sm text-muted-foreground leading-snug">Daily Delivery</div>
              </div>
              <div className="text-center">
                <div className="text-xl md:text-2xl font-bold text-primary leading-tight">2</div>
                <div className="text-xs sm:text-sm text-muted-foreground leading-snug">Modes Available</div>
              </div>
              <div className="text-center">
                <div className="text-xl md:text-2xl font-bold text-primary leading-tight">Free</div>
                <div className="text-xs sm:text-sm text-muted-foreground leading-snug">To Start</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mode Comparison Section */}
      <section className="py-12 md:py-16 bg-gradient-to-br from-card/30 to-background">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4 leading-tight">
                Choose Your <span className="text-gradient">Job Hunt Mode</span>
              </h2>
              <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-snug">
                Both modes give you 2 instant jobs after signup, then continue with daily deliveries at 9 PM
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-8">
              {modeComparison.map((mode, index) => (
                <Card key={index} className="p-6 sm:p-8 bg-card/50 backdrop-blur border-2 hover:border-primary/20 transition-all group relative overflow-hidden">
                  <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${mode.color} opacity-10 rounded-full -translate-y-8 translate-x-8`} />
                  
                  <div className="flex items-center gap-4 mb-6">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${mode.color} flex items-center justify-center`}>
                      <mode.icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl sm:text-2xl font-bold leading-tight">{mode.title}</h3>
                      <p className="text-sm text-muted-foreground leading-snug">{mode.subtitle}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3 mb-6">
                    {mode.features.map((feature, idx) => (
                      <div key={idx} className="text-xs sm:text-sm leading-snug">{feature}</div>
                    ))}
                  </div>
                  
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <h4 className="font-semibold mb-1 text-xs sm:text-sm">How it works:</h4>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-snug">{mode.process}</p>
                  </div>
                </Card>
              ))}
            </div>
            
            {/* Daily Schedule */}
            <div className="mt-10 md:mt-12 text-center">
              <Card className="p-5 sm:p-6 bg-gradient-to-r from-orange-500/10 to-red-500/10 border-2 border-orange-500/20 max-w-2xl mx-auto">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500" />
                  <h3 className="text-lg sm:text-xl font-bold leading-tight">Daily Job Delivery</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4 leading-snug">
                  Every day at <span className="font-bold text-orange-500">9:00 PM</span>, you'll receive fresh job opportunities
                </p>
                <div className="grid md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="flex items-center justify-center gap-2 p-3 bg-blue-500/10 rounded-lg">
                    <Smartphone className="w-4 h-4 text-blue-500" />
                    <span className="leading-snug">Free: WhatsApp notifications</span>
                  </div>
                  <div className="flex items-center justify-center gap-2 p-3 bg-purple-500/10 rounded-lg">
                    <Bot className="w-4 h-4 text-purple-500" />
                    <span className="leading-snug">Paid: Auto applications sent</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Steps Section */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold mb-3 sm:mb-4 leading-tight">
                Get Started in <span className="text-gradient">4 Simple Steps</span>
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-snug">
                From signup to receiving jobs - it's that easy!
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-8">
              {steps.map((step, index) => (
                <Card key={index} className="p-5 sm:p-6 bg-card/50 backdrop-blur border-2 hover:border-primary/20 transition-all group">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${step.color} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}>
                      <step.icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm text-primary font-semibold mb-1">STEP {index + 1}</div>
                      <h3 className="text-lg sm:text-xl font-bold mb-2 leading-tight">{step.title}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-snug">{step.description}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Benefits */}
      <section className="py-12 md:py-16 bg-card/20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8 leading-tight">
              Why Choose <span className="text-gradient">ApplyDailyJobs.com?</span>
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-6">
                <div className="w-11 h-11 sm:w-12 sm:h-12 bg-blue-500/20 rounded-lg flex items-center justify-center mx-auto mb-3 sm:mb-4">
                  <Clock className="w-6 h-6 text-blue-500" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold mb-2 leading-tight">Instant Results</h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-snug">Get 2 job opportunities immediately after completing your profile. No waiting required!</p>
              </div>
              <div className="p-6">
                <div className="w-11 h-11 sm:w-12 sm:h-12 bg-green-500/20 rounded-lg flex items-center justify-center mx-auto mb-3 sm:mb-4">
                  <Smartphone className="w-6 h-6 text-green-500" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold mb-2 leading-tight">Daily Updates</h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-snug">Consistent job delivery every day at 9 PM. Never miss an opportunity again.</p>
              </div>
              <div className="p-6">
                <div className="w-11 h-11 sm:w-12 sm:h-12 bg-purple-500/20 rounded-lg flex items-center justify-center mx-auto mb-3 sm:mb-4">
                  <Star className="w-6 h-6 text-purple-500" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold mb-2 leading-tight">Your Choice</h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-snug">Choose between hands-on control (Free) or complete automation (Paid).</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-center mb-6 sm:mb-8 leading-tight">
              <span className="text-gradient">Frequently Asked Questions</span>
            </h2>
            
            <div className="space-y-6">
              <Card className="p-6">
                <h3 className="text-sm sm:text-base font-bold mb-1">When do I get my first jobs?</h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-snug">Immediately after completing your profile! You'll receive 2 job matches right away, then daily updates at 9 PM.</p>
              </Card>
              
              <Card className="p-6">
                <h3 className="text-sm sm:text-base font-bold mb-1">What's the difference between Free and Paid modes?</h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-snug">Free mode sends WhatsApp notifications and you apply manually. Paid mode automatically applies to jobs for you and provides detailed company information.</p>
              </Card>
              
              <Card className="p-6">
                <h3 className="text-sm sm:text-base font-bold mb-1">Can I switch between modes later?</h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-snug">Yes! You can upgrade from Free to Paid mode anytime through your dashboard. Your previous applications will still be visible.</p>
              </Card>
              
              <Card className="p-6">
                <h3 className="text-sm sm:text-base font-bold mb-1">How many jobs will I receive daily?</h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-snug">We deliver quality over quantity. You'll receive targeted job matches that fit your profile, typically 1-3 per day at 9 PM.</p>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 md:py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-secondary/10 to-background" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4 leading-tight">
              Ready to Land Your Dream Job?
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground mb-6 sm:mb-8 leading-snug">
              Join thousands who've found their perfect job with our smart matching system
            </p>
            
            <div className="bg-gradient-to-r from-green-500/10 to-blue-500/10 rounded-lg p-5 sm:p-6 mb-8">
              <div className="text-xs sm:text-sm text-muted-foreground mb-2">What happens next:</div>
              <div className="text-left max-w-md mx-auto space-y-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm leading-snug">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>Sign up and choose your mode (2 minutes)</span>
                </div>
                <div className="flex items-center gap-2 text-xs sm:text-sm leading-snug">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>Complete profile and get 2 instant jobs</span>
                </div>
                <div className="flex items-center gap-2 text-xs sm:text-sm leading-snug">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>Receive daily opportunities at 9 PM</span>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={() => navigate("/signup")} className="group">
                <Upload className="w-4 h-4 mr-2" />
                Start Free - Get 2 Jobs Now
                <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate("/pricing")}>
                View Paid Features
              </Button>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-4 leading-snug">
              No credit card required • 2 instant jobs guaranteed • Switch modes anytime
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HowItWorks;
