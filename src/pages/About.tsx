import { Users, Target, Zap, Award, ArrowRight, Rocket, Heart, Globe, TrendingUp, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const About = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen pt-20">
      {/* Hero Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-secondary/10 to-background">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-2 mb-6">
              <Rocket className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">Transforming Job Search Since 2024</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
              About <span className="text-gradient bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text">ApplyDailyJobs.com</span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 leading-relaxed">
              ApplyDailyJobs.com is a specialized brand of <span className="font-semibold text-foreground">ReachUs.ae</span>,
              a Dubai-based recruitment technology company. We help job seekers across the UAE get
              daily curated jobs and AI-powered auto applications so they can focus on interviews,
              not filling forms all day.
            </p>
            <div className="flex flex-wrap gap-6 justify-center text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                <span>AI-Powered Automation</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                <span>24/7 Job Applications</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                <span>2,500+ Active Users</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-20 bg-gradient-to-b from-background to-card/30">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold mb-6">Our Mission</h2>
              <p className="text-xl text-muted-foreground leading-relaxed">
                We believe job hunting shouldn't be a full-time job. As ReachUs.ae, our mission
                is to build simple, powerful tools that connect talent and companies across the UAE.
                With the ApplyDailyJobs.com brand, we focus on candidates: delivering relevant jobs
                every day, automatically applying on their behalf, and making sure they always know
                what is happening with their applications.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="group bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-border rounded-2xl p-8 hover:border-primary transition-all hover:shadow-xl hover:scale-105 duration-300">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Target className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-semibold mb-4">Our Vision</h3>
                <p className="text-muted-foreground leading-relaxed">
                  To become the world's leading AI-powered job application platform,
                  helping millions of professionals find their perfect career match and
                  transform the way people search for opportunities.
                </p>
              </div>

              <div className="group bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-border rounded-2xl p-8 hover:border-primary transition-all hover:shadow-xl hover:scale-105 duration-300">
                <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-semibold mb-4">Our Approach</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Combining advanced AI algorithms with human-centric design to create
                  a seamless, efficient, and personalized job application experience that
                  saves time and increases success rates.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Our Core Values</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              These principles guide everything we do and shape how we serve our community
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <div className="group text-center p-8 rounded-2xl bg-gradient-to-b from-card to-background border border-border hover:border-primary transition-all hover:shadow-2xl">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform shadow-lg">
                <Users className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-2xl font-semibold mb-4">User-Centric</h3>
              <p className="text-muted-foreground leading-relaxed">
                Every feature we build is designed with our users' success in mind. 
                Your feedback drives our innovation and improvements.
              </p>
            </div>

            <div className="group text-center p-8 rounded-2xl bg-gradient-to-b from-card to-background border border-border hover:border-primary transition-all hover:shadow-2xl">
              <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform shadow-lg">
                <Award className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-2xl font-semibold mb-4">Excellence</h3>
              <p className="text-muted-foreground leading-relaxed">
                We're committed to delivering the highest quality service and results.
                Your success is our success, and we never settle for less.
              </p>
            </div>

            <div className="group text-center p-8 rounded-2xl bg-gradient-to-b from-card to-background border border-border hover:border-primary transition-all hover:shadow-2xl">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform shadow-lg">
                <Rocket className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-2xl font-semibold mb-4">Innovation</h3>
              <p className="text-muted-foreground leading-relaxed">
                Continuously improving and adapting to the changing job market landscape
                with cutting-edge AI technology and features.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-gradient-to-b from-card/30 to-background relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/5" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold mb-4">Our Impact in Numbers</h2>
              <p className="text-lg text-muted-foreground">
                Real results from real job seekers using ApplyDailyJobs.com
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="group text-center p-8 rounded-2xl bg-gradient-to-br from-primary/5 to-secondary/5 border border-border hover:border-primary transition-all hover:shadow-xl">
                <TrendingUp className="w-12 h-12 text-primary mx-auto mb-4 group-hover:scale-110 transition-transform" />
                <div className="text-5xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent mb-3">10,000+</div>
                <p className="text-lg font-medium mb-2">Applications Submitted</p>
                <p className="text-sm text-muted-foreground">Automated applications sent on behalf of our users</p>
              </div>
              <div className="group text-center p-8 rounded-2xl bg-gradient-to-br from-primary/5 to-secondary/5 border border-border hover:border-primary transition-all hover:shadow-xl">
                <Users className="w-12 h-12 text-primary mx-auto mb-4 group-hover:scale-110 transition-transform" />
                <div className="text-5xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent mb-3">2,500+</div>
                <p className="text-lg font-medium mb-2">Active Users</p>
                <p className="text-sm text-muted-foreground">Job seekers actively using our platform daily</p>
              </div>
              <div className="group text-center p-8 rounded-2xl bg-gradient-to-br from-primary/5 to-secondary/5 border border-border hover:border-primary transition-all hover:shadow-xl">
                <Award className="w-12 h-12 text-primary mx-auto mb-4 group-hover:scale-110 transition-transform" />
                <div className="text-5xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent mb-3">85%</div>
                <p className="text-lg font-medium mb-2">Success Rate</p>
                <p className="text-sm text-muted-foreground">Users receiving interview calls within 30 days</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-secondary/20 to-background">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/30 rounded-full blur-[150px]" />
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-2 mb-6">
              <Heart className="w-4 h-4 text-primary animate-pulse" />
              <span className="text-sm font-medium text-primary">Join Our Growing Community</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
              Ready to Transform Your Job Search?
            </h2>
            <p className="text-lg sm:text-xl text-muted-foreground mb-10 leading-relaxed max-w-2xl mx-auto">
              Join thousands of successful job seekers who trust ApplyDailyJobs.com to 
              automate their applications and land their dream jobs faster.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={() => navigate("/choose-mode")} className="group text-base sm:text-lg px-6 sm:px-8 py-6">
                Get Started Today
                <ArrowRight className="ml-2 w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate("/how-it-works")} className="text-base sm:text-lg px-6 sm:px-8 py-6">
                Learn How It Works
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mt-6">
              ✨ No credit card required • Start with 10 free applications
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
