import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Mail, MapPin, Clock, Send, Headphones, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { API_BASE_URL } from "@/lib/utils";
import { useState } from "react";



const Contact = () => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  
  
  
  
  
  
  
  
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const form = e.currentTarget;

  const name = (form.elements.namedItem("name") as HTMLInputElement).value.trim();
  const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim();
  const message = (form.elements.namedItem("message") as HTMLTextAreaElement).value.trim();

  setIsSubmitting(true);
  try {
    const res = await fetch(`${API_BASE_URL}/api/contacts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, message }),
    });

    if (!res.ok) {
      const raw = await res.text();
      let data: unknown = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        // ignore
      }
      const message = (data as { message?: string })?.message || "Failed to send message";
      throw new Error(message);
    }

    toast({
      title: "Message sent!",
      description: "We'll get back to you as soon as possible.",
    });

    form.reset();
  } catch (err) {
    toast({
      title: "Failed to send",
      description:
        err instanceof Error ? err.message : "Please try again.",
      variant: "destructive",
    });
  } finally {
    setIsSubmitting(false);
  }
};

  
  
  
  
  
  
  
  
  
  
  
  
  
  /* const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Message sent!",
      description: "We'll get back to you as soon as possible.",
    });
    
    setIsSubmitting(false);
  }; */

  return (
    <div className="min-h-screen pt-20">
      {/* Hero Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-secondary/10 to-background">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-2 mb-6">
              <Headphones className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">24/7 Support Available</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
              Get in <span className="text-gradient bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text">Touch</span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground leading-relaxed">
              Have questions? We're here to help you succeed. Our team is ready to assist you.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 relative">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-5 gap-6 sm:gap-8">
            {/* Contact Form - Takes 3 columns */}
            <div className="lg:col-span-3">
              <Card className="p-6 sm:p-8 md:p-10 bg-gradient-to-br from-card to-background border-2 border-primary/20 shadow-2xl hover:border-primary/40 transition-all">
                <div className="flex items-center gap-3 mb-6 sm:mb-8">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center flex-shrink-0">
                    <Send className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold">Send us a Message</h2>
                    <p className="text-xs sm:text-sm text-muted-foreground">We'll respond within 24 hours</p>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-base font-semibold">Full Name *</Label>
                    <Input 
                      id="name" 
                      name="name"
                      required 
                      placeholder="John Doe"
                      className="bg-background/50 border-border h-12 text-base focus:border-primary transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-base font-semibold">Email Address *</Label>
                    <Input 
                      id="email" 
                      name="email"
                      type="email"
                      required 
                      placeholder="john@example.com"
                      className="bg-background/50 border-border h-12 text-base focus:border-primary transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message" className="text-base font-semibold">Your Message *</Label>
                    <Textarea 
                      id="message" 
                      name="message"
                      required 
                      placeholder="Tell us how we can help you..."
                      className="bg-background/50 border-border min-h-[180px] text-base focus:border-primary transition-colors resize-none"
                    />
                  </div>

                  <Button 
                    type="submit" 
                    size="lg"
                    className="w-full h-11 sm:h-12 text-sm sm:text-base font-semibold group"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Sparkles className="mr-2 w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        Send Message
                        <Send className="ml-2 w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </Button>

                  <p className="text-xs text-muted-foreground text-center">
                    By submitting this form, you agree to our Privacy Policy
                  </p>
                </form>
              </Card>
            </div>

            {/* Contact Info - Takes 2 columns */}
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              <Card className="group p-5 sm:p-6 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-2 border-border hover:border-primary transition-all hover:shadow-xl">
                  <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform shadow-lg">
                    <Mail className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base sm:text-lg mb-2">Email Support</h3>
                    <a href="mailto:support@applydailyjobs.com" className="text-sm sm:text-base text-primary hover:underline font-medium break-all">
                      support@applydailyjobs.com
                    </a>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-2">
                      Response time: 2-4 hours
                    </p>
                  </div>
                </div>
              </Card>

              {/* WhatsApp support card removed as there is no official support number.
                  Customers should use email support only. */}

              <Card className="group p-5 sm:p-6 bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-2 border-border hover:border-primary transition-all hover:shadow-xl">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform shadow-lg">
                    <MapPin className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base sm:text-lg mb-2">Our Location</h3>
                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                      Dubai, United Arab Emirates
                    </p>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-2">
                      Serving the UAE market
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="group p-5 sm:p-6 bg-gradient-to-br from-orange-500/10 to-red-500/10 border-2 border-border hover:border-primary transition-all hover:shadow-xl">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform shadow-lg">
                    <Clock className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base sm:text-lg mb-2">Office Hours</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground mb-1">
                      <span className="font-medium text-foreground">Sat - Thu:</span> 9:00 AM - 6:00 PM GST
                    </p>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">Friday:</span> Closed
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Email support available 24/7
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Quick Links */}
      <section className="py-16 bg-gradient-to-b from-card/30 to-background">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">Need Quick Answers?</h2>
            <p className="text-lg text-muted-foreground mb-8">
              Check out our most frequently asked questions
            </p>
            <div className="grid md:grid-cols-3 gap-4">
              <Card className="p-6 hover:border-primary transition-all cursor-pointer group">
                <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">How does pricing work?</h3>
                <p className="text-sm text-muted-foreground">Learn about our flexible plans</p>
              </Card>
              <Card className="p-6 hover:border-primary transition-all cursor-pointer group">
                <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">Getting started guide</h3>
                <p className="text-sm text-muted-foreground">Set up your account in minutes</p>
              </Card>
              <Card className="p-6 hover:border-primary transition-all cursor-pointer group">
                <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">Manage applications</h3>
                <p className="text-sm text-muted-foreground">Track your job applications</p>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
