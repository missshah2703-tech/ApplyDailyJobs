import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Shield, 
  FileText, 
  Users, 
  CreditCard, 
  RefreshCw, 
  AlertTriangle, 
  UserX, 
  Mail,
  ChevronRight,
  CheckCircle,
  Calendar,
  ArrowLeft
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const Terms = () => {
  const navigate = useNavigate();

  const termsData = [
    {
      icon: Shield,
      title: "Acceptance of Terms",
      content: "By accessing and using ApplyDailyJobs.com, you accept and agree to be bound by the terms and provisions of this agreement. Your continued use of our platform constitutes acceptance of any updates to these terms.",
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: Mail,
      title: "Gmail Integration & Email Sending",
      content: "When you connect your Gmail account, you authorize ApplyDailyJobs.com to send job application emails on your behalf using Google's OAuth 2.0 framework. We only request the gmail.send permission, do not read your inbox, and use your connected account solely to send applications you have initiated through the platform. You may revoke this access at any time from your Google Account security settings.",
      color: "from-indigo-500 to-blue-500"
    },
    {
      icon: FileText,
      title: "Service Description",
      content: "ApplyDailyJobs.com provides automated job application services, intelligent job matching, and daily job recommendations via email, WhatsApp, and in-app notifications for professionals seeking employment opportunities.",
      color: "from-purple-500 to-pink-500"
    },
    {
      icon: Users,
      title: "User Responsibilities",
      content: [
        "Provide accurate and up-to-date information",
        "Maintain the confidentiality of your account credentials",
        "Ensure your resume and application materials are truthful",
        "Comply with all applicable laws and regulations",
        "Respect intellectual property rights"
      ],
      color: "from-green-500 to-emerald-500"
    },
    {
      icon: CreditCard,
      title: "Payment Terms",
      content: "Free tier includes basic job matching and limited applications. Premium features require subscription. All prices are clearly displayed and subject to change with 30-day notice. Payments are processed securely through our payment partners.",
      color: "from-orange-500 to-red-500"
    },
    {
      icon: RefreshCw,
      title: "Refund Policy",
      content: "We offer a 14-day money-back guarantee for premium subscriptions. Refund requests must be submitted within the guarantee period. Please refer to our separate Refund & Cancellation Policy for complete details.",
      color: "from-teal-500 to-blue-500"
    },
    {
      icon: AlertTriangle,
      title: "Limitation of Liability",
      content: "SmartJobPortal facilitates job applications but cannot guarantee employment outcomes. We are not responsible for hiring decisions made by employers. Our liability is limited to the amount paid for our services.",
      color: "from-yellow-500 to-orange-500"
    },
    {
      icon: UserX,
      title: "Account Termination",
      content: "We reserve the right to terminate or suspend access to our service for violations of these terms, fraudulent activity, or misuse of the platform. Users may cancel their accounts at any time through account settings.",
      color: "from-red-500 to-pink-500"
    },
    {
      icon: Mail,
      title: "Contact Information",
      content: "For questions about these Terms & Conditions, please contact our support team through the Contact page or email us at admin@applydailyjobs.com. We respond to all inquiries within 24-48 hours.",
      color: "from-indigo-500 to-purple-500"
    }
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
                <FileText className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                Terms & <span className="text-gradient">Conditions</span>
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Please read these terms carefully before using our services
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Terms Content */}
      <section className="pb-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto space-y-8">
            {termsData.map((term, index) => (
              <Card key={index} className="p-6 md:p-8 bg-card/50 backdrop-blur border-2 hover:border-primary/20 transition-all group">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${term.color} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}>
                    <term.icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                      {index + 1}. {term.title}
                      <ChevronRight className="w-5 h-5 text-primary" />
                    </h2>
                    {Array.isArray(term.content) ? (
                      <ul className="space-y-3">
                        {term.content.map((item, itemIndex) => (
                          <li key={itemIndex} className="flex items-start gap-3 text-muted-foreground">
                            <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted-foreground leading-relaxed">
                        {term.content}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            ))}

            {/* Important Notice */}
            <Card className="p-6 md:p-8 bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-2 border-amber-500/20">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-3 text-amber-600 dark:text-amber-400">
                    Important Notice
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    These terms may be updated periodically. We will notify users of significant changes via email or platform notifications. Continued use after changes constitutes acceptance of new terms.
                  </p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>Last updated: {new Date().toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Contact CTA */}
            <Card className="p-6 md:p-8 bg-gradient-to-br from-primary/10 to-secondary/10 border-2 border-primary/20 text-center">
              <h3 className="text-2xl font-bold mb-4">Questions About Our Terms?</h3>
              <p className="text-muted-foreground mb-6">
                Our support team is here to help clarify any questions you may have
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={() => navigate('/contact')} size="lg" className="group">
                  <Mail className="w-4 h-4 mr-2" />
                  Contact Support
                  <ChevronRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button variant="outline" onClick={() => navigate('/')} size="lg">
                  Back to Home
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Terms;
