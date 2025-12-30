import { useLocation, useNavigate } from "react-router-dom";
import { Mail, MapPin, Twitter, Linkedin, Github } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const Footer = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const onAdminPage = location.pathname.startsWith("/admin");
  const isAdmin = user?.role === "admin";

  return (
    <footer className="relative border-t border-border/50 bg-gradient-to-b from-background to-card/50 backdrop-blur">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30">
        <div className="absolute top-0 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-secondary/10 rounded-full blur-[100px]" />
      </div>

      <div className="container mx-auto px-4 py-16 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 mb-12">
          {/* Brand Section */}
          <div className="col-span-2 md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/ApplyDailyJobs--Logo.png"
                alt="ApplyDailyJobs.com logo"
                className="h-8 w-8 rounded-md shadow-sm object-contain"
              />
              <h3 className="font-bold text-2xl">
                ApplyDailyJobs<span className="text-gradient">.com</span>
              </h3>
            </div>
            <p className="text-muted-foreground mb-6 max-w-md">
              Revolutionizing job hunting with AI-powered automation. Apply to hundreds of jobs while you sleep.
            </p>
            <div className="flex flex-col gap-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" />
                <span>Dubai, United Arab Emirates</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary" />
                <a href="mailto:support@applydailyjobs.com" className="hover:text-primary transition-colors">
                  support@applydailyjobs.com
                </a>
              </div>
            </div>
          </div>

          {/* Quick Links - hide entirely for admin users */}
          {!onAdminPage && !isAdmin && (
            <div>
              <h4 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <span className="w-1 h-6 bg-gradient-to-b from-primary to-secondary rounded-full"></span>
                Quick Links
              </h4>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li>
                  <button 
                    onClick={() => navigate("/")} 
                    className="hover:text-primary transition-colors hover:translate-x-1 inline-block"
                  >
                    → Home
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => navigate("/pricing")} 
                    className="hover:text-primary transition-colors hover:translate-x-1 inline-block"
                  >
                    → Pricing Plans
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => navigate("/contact")} 
                    className="hover:text-primary transition-colors hover:translate-x-1 inline-block"
                  >
                    → Contact Support
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => navigate("/about")} 
                    className="hover:text-primary transition-colors hover:translate-x-1 inline-block"
                  >
                    → About Us
                  </button>
                </li>
              </ul>
            </div>
          )}

          {/* Legal - also hide for admin users so they can't navigate away */}
          {!isAdmin && (
            <div>
              <h4 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <span className="w-1 h-6 bg-gradient-to-b from-primary to-secondary rounded-full"></span>
                Legal
              </h4>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li>
                  <button 
                    onClick={() => navigate("/terms")} 
                    className="hover:text-primary transition-colors hover:translate-x-1 inline-block"
                  >
                    → Terms & Conditions
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => navigate("/privacy")} 
                    className="hover:text-primary transition-colors hover:translate-x-1 inline-block"
                  >
                    → Privacy Policy
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => navigate("/refund-policy")} 
                    className="hover:text-primary transition-colors hover:translate-x-1 inline-block"
                  >
                    → Cancellation & Refunds
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => navigate("/shipping-policy")} 
                    className="hover:text-primary transition-colors hover:translate-x-1 inline-block"
                  >
                    → Shipping Policy
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => navigate("/contact")} 
                    className="hover:text-primary transition-colors hover:translate-x-1 inline-block"
                  >
                    → Contact Us
                  </button>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Bottom Section */}
        <div className="pt-8 border-t border-border/50">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} AutoApply.AI. All rights reserved. Built with ❤️ for job seekers.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
