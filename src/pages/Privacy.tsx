import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Shield, 
  Database, 
  Target, 
  Lock, 
  Share2, 
  MessageCircle, 
  UserCheck, 
  Cookie,
  RefreshCw,
  Mail,
  ChevronRight,
  CheckCircle,
  Calendar,
  ArrowLeft,
  Eye,
  AlertCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const Privacy = () => {
  const navigate = useNavigate();

  const privacyData = [
    {
      icon: Database,
      title: "Information We Collect",
      content: {
        description: "We collect information that you provide directly to us and some data automatically:",
        items: [
          "Personal information (name, email, phone number)",
          "Professional information (resume, job preferences, salary expectations)",
          "Contact information for notifications",
          "Location data (current and preferred job locations)",
          "Usage data and preferences for service improvement"
        ]
      },
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: Mail,
      title: "Gmail Access & Permissions",
      content: {
        description: "When you choose to connect your Gmail account for Auto-Apply, we use Google's secure OAuth process and only request the minimum access required to send job application emails on your behalf:",
        items: [
          "We use the gmail.send scope to send emails from your connected Gmail account",
          "We do NOT read, store, or index the content of your inbox or existing emails",
          "Access tokens are stored securely and used only to send job applications you authorize",
          "You can disconnect Gmail at any time by revoking access from your Google Account settings",
          "All emails are sent using your own email address so employers reply directly to you"
        ]
      },
      color: "from-emerald-500 to-teal-500"
    },
    {
      icon: Target,
      title: "How We Use Your Information",
      content: {
        description: "Your information helps us provide personalized job search services:",
        items: [
          "Match you with relevant job opportunities",
          "Apply to jobs on your behalf (when using auto-apply)",
          "Send you job notifications and updates",
          "Process payments for premium services",
          "Improve our services and user experience",
          "Provide customer support and assistance"
        ]
      },
      color: "from-purple-500 to-pink-500"
    },
    {
      icon: Lock,
      title: "Data Security",
      content: {
        description: "We take your privacy seriously and implement robust security measures:",
        items: [
          "Industry-standard encryption for data transmission",
          "Secure storage with regular security audits",
          "Limited access to personal data by authorized personnel only",
          "Regular security updates and monitoring",
          "We never sell your resume or personal data to third parties"
        ]
      },
      color: "from-green-500 to-emerald-500"
    },
    {
      icon: Share2,
      title: "Data Sharing",
      content: {
        description: "We only share your information in these specific circumstances:",
        items: [
          "With employers when you apply for jobs (with your consent)",
          "With service providers who assist in our operations (under strict agreements)",
          "When required by law or legal process",
          "To protect our rights, property, or safety",
          "With your explicit consent for specific purposes"
        ]
      },
      color: "from-orange-500 to-red-500"
    },
    {
      icon: MessageCircle,
      title: "Communications",
      content: {
        description: "We communicate with you through various channels:",
        items: [
          "Email notifications for job matches and updates",
          "In-app notifications for important information",
          "SMS notifications (with your consent)",
          "Marketing communications (you can opt out anytime)",
          "Customer support communications"
        ]
      },
      color: "from-teal-500 to-blue-500"
    },
    {
      icon: UserCheck,
      title: "Your Rights",
      content: {
        description: "You have several rights regarding your personal data:",
        items: [
          "Access your personal data and download a copy",
          "Request correction of inaccurate or incomplete data",
          "Request deletion of your data (right to be forgotten)",
          "Withdraw consent at any time",
          "Opt out of communications and marketing",
          "Data portability to another service provider"
        ]
      },
      color: "from-indigo-500 to-purple-500"
    },
    {
      icon: Cookie,
      title: "Cookies and Tracking",
      content: {
        description: "We use cookies and similar technologies to enhance your experience:",
        items: [
          "Essential cookies for platform functionality",
          "Analytics cookies to understand usage patterns",
          "Preference cookies to remember your settings",
          "Marketing cookies for personalized content (with consent)",
          "You can manage cookie preferences in your browser"
        ]
      },
      color: "from-yellow-500 to-orange-500"
    },
    {
      icon: RefreshCw,
      title: "Policy Updates",
      content: {
        description: "We may update this Privacy Policy from time to time:",
        items: [
          "We will notify you of significant changes via email",
          "Updated policy will be posted on this page",
          "Continued use constitutes acceptance of changes",
          "We encourage periodic review of this policy"
        ]
      },
      color: "from-pink-500 to-red-500"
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
                <Shield className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                Privacy <span className="text-gradient">Policy</span>
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Your privacy is important to us. Here's how we protect and use your information.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy Content */}
      <section className="pb-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto space-y-8">
            {privacyData.map((section, index) => (
              <Card key={index} className="p-6 md:p-8 bg-card/50 backdrop-blur border-2 hover:border-primary/20 transition-all group">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${section.color} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}>
                    <section.icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                      {index + 1}. {section.title}
                      <ChevronRight className="w-5 h-5 text-primary" />
                    </h2>
                    <p className="text-muted-foreground mb-4 leading-relaxed">
                      {section.content.description}
                    </p>
                    <ul className="space-y-3">
                      {section.content.items.map((item, itemIndex) => (
                        <li key={itemIndex} className="flex items-start gap-3 text-muted-foreground">
                          <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            ))}

            {/* GDPR Compliance Notice */}
            <Card className="p-6 md:p-8 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-2 border-blue-500/20">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center flex-shrink-0">
                  <Eye className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-3 text-blue-600 dark:text-blue-400">
                    GDPR Compliance
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    We are committed to protecting your privacy rights under GDPR and other applicable privacy laws. You have the right to know what data we collect, how it's used, and to request its deletion at any time.
                  </p>
                </div>
              </div>
            </Card>

            {/* Data Retention Notice */}
            <Card className="p-6 md:p-8 bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-2 border-amber-500/20">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center flex-shrink-0">
                  <AlertCircle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-3 text-amber-600 dark:text-amber-400">
                    Data Retention
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    We retain your personal information only as long as necessary to provide our services and comply with legal obligations. You can request data deletion at any time through your account settings or by contacting support.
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
              <h3 className="text-2xl font-bold mb-4">Questions About Your Privacy?</h3>
              <p className="text-muted-foreground mb-6">
                We're here to help you understand how we protect your data.
                You can also email us at <span className="font-medium">admin@applydailyjobs.com</span>.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={() => navigate('/contact')} size="lg" className="group">
                  <Mail className="w-4 h-4 mr-2" />
                  Contact Privacy Team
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

export default Privacy;
