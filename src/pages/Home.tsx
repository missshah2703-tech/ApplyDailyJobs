import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Sparkles, CheckCircle, Clock, ArrowRight, Zap, Users, TrendingUp, Award, Star, Rocket, Shield, User } from "lucide-react";
import robotHero from "@/assets/robot-hero.png";

const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative flex items-start justify-center overflow-hidden px-4 pt-0 pb-10 sm:pt-4 sm:pb-14 xl:pt-8 xl:pb-16 xl:min-h-screen">
        {/* Animated background effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] animate-pulse-glow" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-[120px] animate-pulse-glow" style={{ animationDelay: "1s" }} />
          <div className="absolute top-1/2 right-1/3 w-64 h-64 bg-purple-500/10 rounded-full blur-[100px] animate-pulse-glow" style={{ animationDelay: "2s" }} />
        </div>

        <div className="container mx-auto max-w-7xl relative z-10">
          <div className="grid xl:grid-cols-2 gap-12 items-center">
            {/* Left: Text Content */}
            <div className="text-left space-y-8 max-w-2xl mx-auto xl:mx-0">
              {/* New Badge (hidden on small mobile) */}
              <div className="hidden sm:inline-flex items-center gap-2 bg-gradient-to-r from-primary/20 to-secondary/20 border border-primary/30 rounded-full px-5 py-2.5 backdrop-blur-sm">
                <Rocket className="w-4 h-4 text-primary animate-pulse" />
                <span className="text-sm font-semibold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  #1 AI Job Application Platform in UAE
                </span>
              </div>

              <div className="space-y-6">
                <h1 className="text-6xl sm:text-7xl md:text-7xl lg:text-8xl font-bold tracking-tight leading-none sm:leading-[0.9]">
                  <span className="text-gradient bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text">Automate</span>
                  <br />
                  <span className="text-foreground">Your Job Hunt</span>
                </h1>
                <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-md leading-snug">
                  Get daily targeted jobs on WhatsApp or let our AI auto-apply to <span className="font-semibold text-foreground">hundreds of positions</span> while you sleep.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-2 max-w-md sm:max-w-xl mx-auto xl:mx-0 xl:flex xl:flex-wrap xl:justify-start xl:items-center">
                <div className="flex items-center gap-1.5 bg-card/50 backdrop-blur border border-border rounded-full px-3 sm:px-4 py-1 sm:py-1.5 text-[9px] sm:text-[10px] md:text-xs whitespace-nowrap">
                  <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary flex-shrink-0" />
                  <span className="font-medium leading-tight">2 Instant Jobs Guaranteed</span>
                </div>
                <div className="flex items-center gap-1.5 bg-card/50 backdrop-blur border border-border rounded-full px-3 sm:px-4 py-1 sm:py-1.5 text-[9px] sm:text-[10px] md:text-xs whitespace-nowrap">
                  <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary flex-shrink-0" />
                  <span className="font-medium leading-tight">Data Secure</span>
                </div>
                <div className="flex items-center gap-1.5 bg-card/50 backdrop-blur border border-border rounded-full px-3 sm:px-4 py-1 sm:py-1.5 text-[9px] sm:text-[10px] md:text-xs whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary flex-shrink-0" />
                  <span className="font-medium leading-tight">Daily Drop at 9 PM</span>
                </div>
                <div className="flex items-center gap-1.5 bg-card/50 backdrop-blur border border-border rounded-full px-3 sm:px-4 py-1 sm:py-1.5 text-[9px] sm:text-[10px] md:text-xs whitespace-nowrap">
                  <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary flex-shrink-0" />
                  <span className="font-medium leading-tight">100% UAE Focused</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center xl:justify-start">
                <Button 
                  size="lg" 
                  className="text-base sm:text-lg px-5 sm:px-8 lg:px-10 py-4 sm:py-6 lg:py-7 rounded-xl shadow-2xl hover:shadow-primary/50 group relative overflow-hidden"
                  onClick={() => navigate(isAuthenticated ? "/edit-profile" : "/signup")}
                >
                  <span className="relative z-10 flex items-center gap-2">
                    {isAuthenticated ? "Get Started Now" : "Start Free Trial"}
                    <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
                  className="text-base sm:text-lg px-5 sm:px-8 lg:px-10 py-4 sm:py-6 lg:py-7 rounded-xl border-2 hover:bg-card"
                  onClick={() => navigate("/how-it-works")}
                >
                  See How It Works
                </Button>
              </div>

              {/* Trust Indicators */}
              <div className="flex flex-wrap gap-x-6 gap-y-2 sm:gap-x-8 sm:gap-y-3 justify-center xl:justify-start text-xs sm:text-sm pt-2">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 border-2 border-background flex items-center justify-center text-white">
                      <User className="w-3 h-3 sm:w-4 sm:h-4" />
                    </div>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 border-2 border-background flex items-center justify-center text-white">
                      <User className="w-3 h-3 sm:w-4 sm:h-4" />
                    </div>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-orange-500 to-red-500 border-2 border-background flex items-center justify-center text-white">
                      <User className="w-3 h-3 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <span className="font-medium">2,500+ Active Users</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-yellow-500 text-yellow-500" />
                    <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-yellow-500 text-yellow-500" />
                    <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-yellow-500 text-yellow-500" />
                    <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-yellow-500 text-yellow-500" />
                    <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-yellow-500 text-yellow-500" />
                  </div>
                  <span className="font-medium">4.9/5 Rating</span>
                </div>
              </div>
            </div>

            {/* Right: Robot Image (shown only on large desktop) */}
            <div className="relative hidden xl:block">
              <div className="relative animate-float">
                {/* Glow effect behind robot */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/30 to-secondary/30 blur-[60px] rounded-full" />
                <img 
                  src={robotHero} 
                  alt="AI Robot Assistant" 
                  className="w-full h-auto drop-shadow-2xl relative z-10"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      

      {/* Features Section */}
      <section className="py-24 px-4 bg-gradient-to-b from-background to-card/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Why Choose <span className="text-gradient text-[0.9em]">ApplyDailyJobs.com</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
            <Card className="p-4 sm:p-6 hover:border-primary transition-all group cursor-pointer">
              <Award className="w-8 h-8 sm:w-10 sm:h-10 text-primary mb-3 sm:mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg sm:text-xl font-semibold mb-1 sm:mb-2">AI-Powered Matching</h3>
              <p className="text-muted-foreground text-xs sm:text-sm">Smart algorithms match you with the perfect job opportunities</p>
            </Card>

            <Card className="p-4 sm:p-6 hover:border-primary transition-all group cursor-pointer">
              <Clock className="w-8 h-8 sm:w-10 sm:h-10 text-primary mb-3 sm:mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg sm:text-xl font-semibold mb-1 sm:mb-2">Save 10+ Hours/Week</h3>
              <p className="text-muted-foreground text-xs sm:text-sm">Automate the tedious application process and focus on interviews</p>
            </Card>

            <Card className="p-4 sm:p-6 hover:border-primary transition-all group cursor-pointer">
              <Users className="w-8 h-8 sm:w-10 sm:h-10 text-primary mb-3 sm:mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg sm:text-xl font-semibold mb-1 sm:mb-2">WhatsApp Integration</h3>
              <p className="text-muted-foreground text-xs sm:text-sm">Get job alerts and updates directly on your phone</p>
            </Card>

            <Card className="p-4 sm:p-6 hover:border-primary transition-all group cursor-pointer">
              <Shield className="w-8 h-8 sm:w-10 sm:h-10 text-primary mb-3 sm:mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg sm:text-xl font-semibold mb-1 sm:mb-2">Secure & Private</h3>
              <p className="text-muted-foreground text-xs sm:text-sm">Your data is encrypted and never shared with third parties</p>
            </Card>

            <Card className="p-4 sm:p-6 hover:border-primary transition-all group cursor-pointer">
              <TrendingUp className="w-8 h-8 sm:w-10 sm:h-10 text-primary mb-3 sm:mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg sm:text-xl font-semibold mb-1 sm:mb-2">Real-time Tracking</h3>
              <p className="text-muted-foreground text-xs sm:text-sm">Monitor all your applications from one centralized dashboard</p>
            </Card>

            <Card className="p-4 sm:p-6 hover:border-primary transition-all group cursor-pointer">
              <Rocket className="w-8 h-8 sm:w-10 sm:h-10 text-primary mb-3 sm:mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg sm:text-xl font-semibold mb-1 sm:mb-2">UAE Market Focus</h3>
              <p className="text-muted-foreground text-xs sm:text-sm">Specialized for the UAE job market with local expertise</p>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-secondary/20 to-background">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/30 rounded-full blur-[150px]" />
        </div>
        <div className="container mx-auto max-w-4xl text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-2 mb-6">
            <Sparkles className="w-4 h-4 text-primary animate-pulse" />
            <span className="text-sm font-medium text-primary">Limited Time Offer</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-6 leading-none md:leading-tight">
            Ready to Land Your Dream Job?
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-snug">
            Join thousands of job seekers who get <span className="font-semibold text-foreground">2 instant job matches</span>
            and new curated roles every night at <span className="font-semibold text-foreground">9 PM</span> — all automated for the UAE market.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              onClick={() => navigate(isAuthenticated ? "/edit-profile" : "/signup")} 
              className="text-base sm:text-lg px-8 sm:px-10 py-6 sm:py-7 rounded-xl group"
            >
              Start Free Trial
              <ArrowRight className="ml-2 w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              onClick={() => navigate("/pricing")}
              className="text-base sm:text-lg px-8 sm:px-10 py-6 sm:py-7 rounded-xl border-2"
            >
              View Pricing Plans
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mt-6">
            ✨ No credit card required • 2 instant jobs + nightly 9 PM drops • Cancel anytime
          </p>
        </div>
      </section>
    </div>
  );
};

export default Home;
