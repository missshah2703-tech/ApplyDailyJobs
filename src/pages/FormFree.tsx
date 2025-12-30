import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DesignationSelector from "@/components/ui/DesignationSelector";
import { useToast } from "@/hooks/use-toast";
import { Upload } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL, WHATSAPP_SUPPORT_URL } from "@/lib/utils";
import { useNavigate } from "react-router-dom";


const FormFree = () => {
  const { toast } = useToast();
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptWhatsApp, setAcceptWhatsApp] = useState(false);

  const emirateOptions = [
    "Abu Dhabi",
    "Dubai",
    "Sharjah",
    "Ajman",
    "Umm Al Quwain",
    "Ras Al Khaimah",
    "Fujairah"
  ];

  const [jobLocation, setJobLocation] = useState("");
  const [jobType, setJobType] = useState("");
  const [designation, setDesignation] = useState("");















const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();

    if (!user || !token) {
    toast({
      title: "Authentication required",
        description: "Please login again to submit this form",
      variant: "destructive",
    });
    return;
  }

  if (!acceptTerms || !acceptWhatsApp) {
    toast({
      title: "Consent required",
      description: "Please accept both terms and WhatsApp consent to continue",
      variant: "destructive",
    });
    return;
  }

  const f = e.currentTarget;

  // Use authenticated user data
  const name = `${user.firstName} ${user.lastName}`.trim();
  const email = user.email;
  
  // Get form values (removed name and email inputs)
  const whatsapp = (f.elements.namedItem("whatsapp") as HTMLInputElement).value.trim();
  const currentLocation = (f.elements.namedItem("currentLocation") as HTMLInputElement).value.trim();

  // dropdown value from state
  const preferredJobLocation = jobLocation.trim();


  if (!preferredJobLocation) {
    toast({
      title: "Select emirate",
      description: "Please choose your preferred job location (emirate).",
      variant: "destructive",
    });
    return;
  }

  if (!jobType) {
    toast({
      title: "Select job type",
      description: "Please choose Part Time or Full Time.",
      variant: "destructive",
    });
    return;
  }

    setIsSubmitting(true);
    try {
      const profileRes = await fetch(`${API_BASE_URL}/api/users/me/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          whatsappNo: whatsapp,
          currentLocation,
          preferredLocation: preferredJobLocation,
          designation,
          jobType,
          packageType: "free",
        }),
      });

      if (!profileRes.ok) {
        const data: unknown = await profileRes.json().catch(() => ({}));
        const message = (data as { message?: string })?.message || "Failed to save profile";
        throw new Error(message);
      }

      // Trigger instant 2 jobs for Free mode
      try {
        const instantRes = await fetch(`${API_BASE_URL}/api/free/instant-two`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (!instantRes.ok) {
          const data: unknown = await instantRes.json().catch(() => ({}));
          console.error("Instant free jobs failed", data);
          toast({
            title: "Profile saved",
            description:
              "Your Free plan is active. Daily WhatsApp jobs will start at 9 PM.",
          });
        } else {
          toast({
            title: "Submitted! 🎉",
            description:
              "2 jobs are being sent to your WhatsApp now. Daily matches will continue at 9 PM.",
          });
        }
      } catch (err) {
        console.error("Instant free jobs error", err);
        toast({
          title: "Profile saved",
          description:
            "Your Free plan is active. Daily WhatsApp jobs will start at 9 PM.",
        });
      }
      navigate("/dashboard");
    } catch (err) {
      toast({
        title: "Failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
};













  /* const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!acceptTerms || !acceptWhatsApp) {
      toast({
        title: "Consent required",
        description: "Please accept both terms and WhatsApp consent to continue",
        variant: "destructive"
      });
      return;
    } 

    setIsSubmitting(true);
    
    // Simulate submission
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    toast({
      title: "Success! 🎉",
      description: "You'll start receiving daily job matches on WhatsApp soon!",
    });
    
    setIsSubmitting(false);
  }; */

  return (
    <div className="min-h-screen py-16 px-4 bg-gradient-to-br from-background via-background/95 to-primary/5">
      <div className="container mx-auto max-w-3xl">
        {!user ? (
          <Card className="p-8 md:p-12 bg-card/80 backdrop-blur-xl border-primary/20 shadow-2xl hover:shadow-3xl transition-all duration-500 animate-in fade-in-0 slide-in-from-bottom-4 text-center">
            <h2 className="text-2xl font-bold mb-4 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Authentication Required</h2>
            <p className="text-muted-foreground mb-6">Please login to access the Free Daily Jobs form.</p>
            <Button onClick={() => window.location.href = '/login'} className="bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90">
              Go to Login
            </Button>
          </Card>
        ) : (
          <Card className="p-8 md:p-12 bg-card/80 backdrop-blur-xl border-primary/20 shadow-2xl hover:shadow-3xl transition-all duration-500 animate-in fade-in-0 slide-in-from-bottom-4">
            {/* Header with Logo */}
            <div className="flex items-center gap-4 mb-8 p-4 rounded-2xl bg-gradient-to-r from-primary/10 via-secondary/5 to-primary/10 border border-primary/20">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-primary to-secondary rounded-full blur-lg opacity-30 animate-pulse"></div>
                <img src="/ApplyDailyJobs--Logo.png" alt="ApplyDailyJobs.com logo" className="relative w-16 h-16 rounded-full border-2 border-primary/30 shadow-lg object-contain bg-black/60" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold">
                  Get <span className="bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent animate-in slide-in-from-left-5">Free Daily Jobs</span>
                </h1>
                <p className="text-muted-foreground flex items-center gap-2 mt-1">
                  <span className="inline-block w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  on WhatsApp
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* User Info Display */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border border-blue-200 dark:border-blue-800 mb-6 shadow-sm">
                <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  Account Information
                </h3>
                <div className="space-y-2">
                  <p className="text-blue-700 dark:text-blue-200"><strong>Name:</strong> {user?.firstName} {user?.lastName}</p>
                  <p className="text-blue-700 dark:text-blue-200"><strong>Email:</strong> {user?.email}</p>
                </div>
              </div>

              {/* WhatsApp Number */}
              <div className="space-y-2">
                <Label htmlFor="whatsapp" className="text-sm font-semibold text-foreground/90">WhatsApp Number *</Label>
                <Input 
                  id="whatsapp" 
                  name="whatsapp"
                  type="tel" 
                  required 
                  placeholder="+971 50 123 4567"
                  className="bg-background/80 border-primary/30 focus:border-primary/60 focus:bg-background transition-all duration-300 hover:border-primary/40"
                />
              </div>

              {/* Current Location */}
              <div className="space-y-2">
                <Label htmlFor="currentLocation" className="text-sm font-semibold text-foreground/90">Current Location *</Label>
                <Input 
                  id="currentLocation" 
                  name="currentLocation"
                  required 
                  placeholder="e.g., Dubai Marina"
                  className="bg-background/80 border-primary/30 focus:border-primary/60 focus:bg-background transition-all duration-300 hover:border-primary/40"
                />
              </div>

              {/* Preferred Job Location */}
              <div className="space-y-2">
                <Label htmlFor="preferredLocation" className="text-sm font-semibold text-foreground/90">Preferred Job Location (Emirate) *</Label>
                <Select
                  required
                  value={jobLocation}
                  onValueChange={(value) => setJobLocation(value)}
                >
                  <SelectTrigger className="bg-background/80 border-primary/30 focus:border-primary/60 hover:border-primary/40 transition-all duration-300">
                    <SelectValue placeholder="Select emirate" />
                  </SelectTrigger>
                  <SelectContent>
                    {emirateOptions.map((emirate) => (
                      <SelectItem key={emirate} value={emirate}>
                        {emirate}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Preferred Designation */}
              <DesignationSelector
                label="Preferred Designation"
                value={designation}
                onChange={setDesignation}
                placeholder="e.g., Web Developer, Marketing Manager"
                required
              />

              {/* Part Time/Full Time */}
              <div className="space-y-2">
                <Label htmlFor="jobType" className="text-sm font-semibold text-foreground/90">Job Type *</Label>
                <Select
                  required
                  value={jobType}
                  onValueChange={(value) => setJobType(value)}
                >
                  <SelectTrigger className="bg-background/80 border-primary/30 focus:border-primary/60 hover:border-primary/40 transition-all duration-300">
                    <SelectValue placeholder="Select job type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Part Time">Part Time</SelectItem>
                    <SelectItem value="Full Time">Full Time</SelectItem>
                    <SelectItem value="Remote">Remote</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Consent Checkboxes */}
              <div className="space-y-4 pt-6 border-t border-primary/20">
                <div className="flex items-start space-x-3 p-3 rounded-lg border border-primary/20 hover:border-primary/40 hover:bg-primary/5 transition-all duration-300">
                  <Checkbox 
                    id="whatsapp-consent" 
                    checked={acceptWhatsApp}
                    onCheckedChange={(checked) => setAcceptWhatsApp(checked as boolean)}
                    className="border-primary/60"
                  />
                  <label
                    htmlFor="whatsapp-consent"
                    className="text-sm leading-relaxed cursor-pointer font-medium"
                  >
                    I agree to receive WhatsApp messages from ApplyDailyJobs.com *
                  </label>
                </div>

                <div className="flex items-start space-x-3 p-3 rounded-lg border border-primary/20 hover:border-primary/40 hover:bg-primary/5 transition-all duration-300">
                  <Checkbox 
                    id="terms" 
                    checked={acceptTerms}
                    onCheckedChange={(checked) => setAcceptTerms(checked as boolean)}
                    className="border-primary/60"
                  />
                  <label
                    htmlFor="terms"
                    className="text-sm leading-relaxed cursor-pointer font-medium"
                  >
                    I accept the <a href="/terms" className="text-primary hover:underline font-semibold">Terms & Conditions</a> and <a href="/privacy" className="text-primary hover:underline font-semibold">Privacy Policy</a> *
                  </label>
                </div>
              </div>

              {/* Submit Button */}
              <Button 
                type="submit" 
                size="lg" 
                className="w-full bg-gradient-to-r from-primary via-primary to-secondary hover:from-primary/90 hover:via-secondary hover:to-primary/90 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-300 animate-in slide-in-from-bottom-2"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    Submitting...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Save & Start Free Plan
                  </div>
                )}
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
};

export default FormFree;
