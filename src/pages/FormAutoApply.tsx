import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import DesignationSelector from "@/components/ui/DesignationSelector";
import { useToast } from "@/hooks/use-toast";
import { useNavigate, useLocation } from "react-router-dom";
import { Upload, Zap } from "lucide-react";
import { fileToBase64 } from "@/lib/sheets";
import PaymentGateway from "@/components/PaymentGateway";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/utils";

// Plan structure aligned with FR: Starter (10), Pro (25), Ultra (50) auto-applies per day.
const PRICING_MAP: Record<string, Record<string, number>> = {
  "10": { weekly: 20, monthly: 72 },
  "25": { weekly: 45, monthly: 162 },
  "50": { weekly: 80, monthly: 288 },
};

const FormAutoApply = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptWhatsApp, setAcceptWhatsApp] = useState(false);
  const [fileName, setFileName] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [dailyLimit, setDailyLimit] = useState("10");
  const [billingPlan, setBillingPlan] = useState("weekly");
  const [jobLocation, setJobLocation] = useState("");
  const [designation, setDesignation] = useState("");
  const [hasActivePaidPlan, setHasActivePaidPlan] = useState<boolean | null>(null);
  
  // New state for payment flow
  const [showPayment, setShowPayment] = useState(false);
  const [formData, setFormData] = useState<{
    userName: string;
    userEmail: string;
    subscription: string;
    whatsappNo: string;
    currentLocation: string;
    preferredLocation: string;
    expectedSalary: string;
  } | null>(null);


  const emirateOptions = [
    "Abu Dhabi",
    "Dubai",
    "Sharjah",
    "Ajman",
    "Umm Al Quwain",
    "Ras Al Khaimah",
    "Fujairah"
  ];

  // When coming from Pricing page, pre-select plan from URL
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlDailyLimit = params.get("dailyLimit");
    const urlBilling = params.get("billing");

    if (urlDailyLimit && PRICING_MAP[urlDailyLimit]) {
      setDailyLimit(urlDailyLimit);
    }

    if (urlBilling === "weekly" || urlBilling === "monthly") {
      setBillingPlan(urlBilling);
    }
  }, [location.search]);

  // Check if this user already has an active paid subscription; if yes,
  // do not let them run the onboarding + payment flow again.
  useEffect(() => {
    const checkSubscription = async () => {
      if (!user || !token) {
        setHasActivePaidPlan(false);
        return;
      }
      try {
        const res = await fetch(`${API_BASE_URL}/api/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          setHasActivePaidPlan(false);
          return;
        }
        const data = await res.json().catch(() => ({}));
        const currentMode = (data.stats?.currentMode || data.mode || data.profile?.package_type || "")
          .toString()
          .toLowerCase();
        const hasActivePaid = !!data.subscription;
        setHasActivePaidPlan(hasActivePaid || currentMode === "paid");
      } catch (err) {
        console.error("Failed to check paid subscription", err);
        setHasActivePaidPlan(false);
      }
    };

    checkSubscription();
  }, [user, token]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please upload a file smaller than 10MB",
          variant: "destructive"
        });
        return;
      }
      setFileName(file.name);
      setResumeFile(file);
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
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    toast({
      title: "Account created! 🎉",
      description: "Your first 10 auto-applies are FREE. Starting job hunt now!",
    });
    
    setIsSubmitting(false);
    navigate("/pricing");
  }; */

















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
  const expectedSalary = (f.elements.namedItem("expectedSalary") as HTMLInputElement).value.trim();

  const preferredJobLocation = jobLocation.trim();
  if (!preferredJobLocation) {
    toast({ title: "Select emirate", description: "Please choose your preferred job location.", variant: "destructive" });
    return;
  }

  // Build a Subscription string from your radio groups (e.g., "weekly-20")
  const subscription = `${billingPlan}-${dailyLimit}`;

  setIsSubmitting(true);
  try {
    let resumeUrl: string | null = null;
    if (resumeFile) {
      resumeUrl = await fileToBase64(resumeFile);
    }

    await fetch(`${API_BASE_URL}/api/users/me/profile`, {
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
        expectedSalary,
        jobType: "Full Time",
        resumeUrl,
        packageType: "paid",
      }),
    });

    setFormData({
      userName: name,
      userEmail: email,
      subscription,
      whatsappNo: whatsapp,
      currentLocation,
      preferredLocation: preferredJobLocation,
      expectedSalary,
    });

    toast({ 
      title: "Form submitted! 🎉", 
      description: "Please complete payment to activate your subscription." 
    });
    
    setShowPayment(true);
    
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

const handlePaymentSuccess = async (paymentDetails: {
  gateway: string;
  paymentId?: string;
  orderId?: string;
  amount: number;
  currency: string;
  subscription: string;
  testMode?: boolean;
}) => {
  // Best-effort: record payment + activate subscription on backend
  try {
    if (token) {
      await fetch(`${API_BASE_URL}/api/payments/record`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(paymentDetails),
      });
    }
  } catch (err) {
    console.error("Failed to record payment/subscription:", err);
  }

  navigate(
    `/payment-success?paymentId=${paymentDetails.paymentId || paymentDetails.orderId}&orderId=${paymentDetails.orderId || ""}&amount=${paymentDetails.amount}`
  );
};

const handlePaymentError = (error: { gateway: string; error?: { description?: string } } | undefined) => {
  const message = error?.error?.description || "Payment failed";
  navigate(`/payment-failure?message=${encodeURIComponent(message)}`);
};

  // Calculate payment amount based on selected plan
  const paymentAmount = PRICING_MAP[dailyLimit][billingPlan];

  // If we are still checking subscription status, show a lightweight loader
  if (hasActivePaidPlan === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading your subscription...</p>
      </div>
    );
  }

  // If user already has an active paid plan, avoid duplicate payments
  if (hasActivePaidPlan) {
    return (
      <div className="min-h-screen py-16 px-4 flex items-center justify-center">
        <div className="container mx-auto max-w-xl">
          <Card className="p-8 bg-card/80 backdrop-blur border-secondary/30 text-center space-y-4">
            <h1 className="text-2xl md:text-3xl font-bold">Paid plan already active</h1>
            <p className="text-sm text-muted-foreground">
              You already have an active Auto-Apply subscription. To change your plan, please contact support@applydailyjobs.com or manage basic options from your dashboard.
            </p>
            <Button onClick={() => navigate("/dashboard")} size="lg" className="mt-2">
              Go to Dashboard
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  // If payment step, show payment gateway
  if (showPayment && formData) {
    return (
      <div className="min-h-screen py-16 px-4">
        <div className="container mx-auto max-w-3xl">
          <div className="mb-8 text-center">
            <h1 className="text-3xl md:text-4xl font-bold mb-2">
              <span className="text-gradient">Complete Payment</span>
            </h1>
            <p className="text-muted-foreground">
              Subscription: {dailyLimit} applications/day - {billingPlan === "weekly" ? "Weekly" : "Monthly"}
            </p>
          </div>

          <PaymentGateway
            amount={paymentAmount}
            currency="AED"
            description={`Auto Apply Subscription - ${dailyLimit} applications/${billingPlan}`}
            subscription={formData.subscription}
            userEmail={formData.userEmail}
            userName={formData.userName}
            onSuccess={handlePaymentSuccess}
            onError={handlePaymentError}
          />

          <div className="mt-6 text-center">
            <Button
              variant="outline"
              onClick={() => setShowPayment(false)}
            >
              ← Back to Form
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Otherwise show the form
  return (
    <div className="min-h-screen py-16 px-4 bg-gradient-to-br from-background via-background/95 to-secondary/5">
      <div className="container mx-auto max-w-3xl">
        {!user ? (
          <Card className="p-8 md:p-12 bg-card/80 backdrop-blur-xl border-secondary/20 shadow-2xl hover:shadow-3xl transition-all duration-500 animate-in fade-in-0 slide-in-from-bottom-4 text-center">
            <h2 className="text-2xl font-bold mb-4 bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">Authentication Required</h2>
            <p className="text-muted-foreground mb-6">Please login to access the AI Auto-Apply form.</p>
            <Button onClick={() => window.location.href = '/login'} className="bg-gradient-to-r from-secondary to-primary hover:from-secondary/90 hover:to-primary/90">
              Go to Login
            </Button>
          </Card>
        ) : (
        <Card className="p-8 md:p-12 bg-card/80 backdrop-blur-xl border-secondary/20 shadow-2xl hover:shadow-3xl transition-all duration-500 animate-in fade-in-0 slide-in-from-bottom-4">
          <div className="flex items-center gap-4 mb-8 p-4 rounded-2xl bg-gradient-to-r from-secondary/10 via-primary/5 to-secondary/10 border border-secondary/20">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-secondary to-primary rounded-full blur-lg opacity-30 animate-pulse"></div>
              <img src="/ApplyDailyJobs--Logo.png" alt="ApplyDailyJobs.com logo" className="relative w-16 h-16 rounded-full border-2 border-secondary/30 shadow-lg object-contain bg-black/60" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-secondary via-primary to-secondary bg-clip-text text-transparent animate-in slide-in-from-left-5">
                AI Auto-Apply
              </h1>
              <p className="text-muted-foreground flex items-center gap-2 mt-1">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                First 10 applications are FREE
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

            <div className="space-y-2">
              <Label htmlFor="whatsapp" className="text-sm font-semibold text-foreground/90">WhatsApp Number *</Label>
              <Input 
                id="whatsapp" 
                name="whatsapp"
                type="tel" 
                required 
                placeholder="+971 50 123 4567"
                className="bg-background/80 border-secondary/30 focus:border-secondary/60 focus:bg-background transition-all duration-300 hover:border-secondary/40"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="currentLocation" className="text-sm font-semibold text-foreground/90">Current Location *</Label>
              <Input 
                id="currentLocation" 
                name="currentLocation"
                required 
                placeholder="e.g., Dubai Marina"
                className="bg-background/80 border-secondary/30 focus:border-secondary/60 focus:bg-background transition-all duration-300 hover:border-secondary/40"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="preferredLocation" className="text-sm font-semibold text-foreground/90">Preferred Job Location (Emirate) *</Label>
              <Select value={jobLocation} onValueChange={setJobLocation} required>
                <SelectTrigger className="bg-background/80 border-secondary/30 focus:border-secondary/60 hover:border-secondary/40 transition-all duration-300">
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
              <input type="hidden" name="jobLocation" value={jobLocation} />
            </div>










            <DesignationSelector
              label="Preferred Designation"
              value={designation}
              onChange={setDesignation}
              placeholder="e.g., Web Developer, Marketing Manager"
              required
            />

            <div className="space-y-2">
              <Label htmlFor="salary" className="text-sm font-semibold text-foreground/90">Expected Salary (AED) *</Label>
              <Input 
                id="salary" 
                type="number" 
                name="expectedSalary"
                required 
                placeholder="8000"
                className="bg-background/80 border-secondary/30 focus:border-secondary/60 focus:bg-background transition-all duration-300 hover:border-secondary/40"
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="resume" className="text-base font-semibold">Upload Resume (PDF/DOCX, max 10MB) *</Label>
              <div className="relative group">
                <div className="border-2 border-dashed border-secondary/40 hover:border-secondary group-hover:border-secondary transition-all duration-300 rounded-xl p-4 bg-gradient-to-br from-secondary/8 via-secondary/5 to-primary/8 hover:from-secondary/12 hover:via-secondary/8 hover:to-primary/12 cursor-pointer shadow-sm hover:shadow-md">
                  <div className="flex items-center gap-4">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-secondary to-secondary/80 group-hover:from-secondary group-hover:to-primary transition-all duration-300 flex items-center justify-center shadow-md group-hover:shadow-lg">
                        <Upload className="w-6 h-6 text-white" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-bold text-foreground group-hover:text-secondary transition-colors mb-1">Upload Your Resume</h3>
                      <p className="text-sm text-muted-foreground">Drag and drop or <span className="text-secondary font-semibold">browse</span> files</p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
                        <span className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                          PDF
                        </span>
                        <span className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                          DOCX
                        </span>
                        <span className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-orange-500 rounded-full"></div>
                          Max 10MB
                        </span>
                      </div>
                    </div>
                  </div>
                  <Input 
                    id="resume" 
                    type="file" 
                    required 
                    accept=".pdf,.docx"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
                {fileName && (
                  <div className="mt-3 p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-l-4 border-green-500 rounded-lg shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 dark:bg-green-800 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Upload className="w-4 h-4 text-green-600 dark:text-green-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-green-800 dark:text-green-200">File uploaded successfully!</p>
                        <p className="text-xs text-green-600 dark:text-green-400 truncate">{fileName}</p>
                      </div>
                      <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-xs">✓</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Auto-Apply Settings */}
            <div className="pt-6 border-t border-secondary/20 space-y-6">
              <div className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-r from-secondary/10 to-primary/10 border border-secondary/20">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-secondary to-primary flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">Auto-Apply Settings</h3>
              </div>

              <div className="space-y-4 p-4 rounded-xl bg-gradient-to-br from-background/50 to-secondary/5 border border-secondary/20">
                <Label className="text-base font-semibold text-foreground/90">Max Applications per Day *</Label>
                <RadioGroup value={dailyLimit} onValueChange={setDailyLimit} className="space-y-3">
                  <div className="flex items-center space-x-3 p-3 rounded-lg border border-secondary/20 hover:border-secondary/40 hover:bg-secondary/5 transition-all duration-300">
                    <RadioGroupItem value="10" id="limit-10" className="border-secondary/60" />
                    <Label htmlFor="limit-10" className="cursor-pointer font-medium">10 daily applications (Starter)</Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded-lg border border-secondary/20 hover:border-secondary/40 hover:bg-secondary/5 transition-all duration-300">
                    <RadioGroupItem value="25" id="limit-25" className="border-secondary/60" />
                    <Label htmlFor="limit-25" className="cursor-pointer font-medium">25 daily applications (Pro)</Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded-lg border border-secondary/20 hover:border-secondary/40 hover:bg-secondary/5 transition-all duration-300">
                    <RadioGroupItem value="50" id="limit-50" className="border-secondary/60" />
                    <Label htmlFor="limit-50" className="cursor-pointer font-medium">50 daily applications (Ultra)</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-4 p-4 rounded-xl bg-gradient-to-br from-background/50 to-primary/5 border border-secondary/20">
                <Label className="text-base font-semibold text-foreground/90">Billing Plan (after free 10 applies) *</Label>
                <RadioGroup value={billingPlan} onValueChange={setBillingPlan} className="space-y-3">
                  <div className="flex items-center space-x-3 p-3 rounded-lg border border-secondary/20 hover:border-secondary/40 hover:bg-secondary/5 transition-all duration-300">
                    <RadioGroupItem value="weekly" id="weekly" className="border-secondary/60" />
                    <Label htmlFor="weekly" className="cursor-pointer font-medium">
                      Weekly - AED {PRICING_MAP[dailyLimit].weekly}/week
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded-lg border border-secondary/20 hover:border-secondary/40 hover:bg-secondary/5 transition-all duration-300">
                    <RadioGroupItem value="monthly" id="monthly" className="border-secondary/60" />
                    <Label htmlFor="monthly" className="cursor-pointer font-medium">
                      Monthly (10% off) - AED {PRICING_MAP[dailyLimit].monthly}/month
                    </Label>
                  </div>
                </RadioGroup>
                <p className="text-sm text-muted-foreground p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border-l-4 border-green-500">
                  💚 You won't be charged until after your first 10 free applications
                </p>
              </div>
            </div>

            {/* Consent */}
            <div className="space-y-4 pt-4 border-t border-border">
              <div className="flex items-start space-x-3">
                <Checkbox 
                  id="whatsapp-consent" 
                  checked={acceptWhatsApp}
                  onCheckedChange={(checked) => setAcceptWhatsApp(checked as boolean)}
                />
                <label
                  htmlFor="whatsapp-consent"
                  className="text-sm leading-relaxed cursor-pointer"
                >
                  I agree to receive WhatsApp status updates *
                </label>
              </div>

              <div className="flex items-start space-x-3">
                <Checkbox 
                  id="terms" 
                  checked={acceptTerms}
                  onCheckedChange={(checked) => setAcceptTerms(checked as boolean)}
                />
                <label
                  htmlFor="terms"
                  className="text-sm leading-relaxed cursor-pointer"
                >
                  I accept the <a href="/terms" className="text-secondary hover:underline">Terms & Conditions</a> and <a href="/privacy" className="text-secondary hover:underline">Privacy Policy</a> *
                </label>
              </div>
            </div>

            <Button 
              type="submit" 
              size="lg" 
              className="w-full bg-gradient-to-r from-secondary via-secondary to-primary hover:from-secondary/90 hover:via-primary hover:to-secondary/90 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-300 animate-in slide-in-from-bottom-2"
              disabled={isSubmitting}>
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Setting Up...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  Activate Auto-Apply (10 FREE)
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

export default FormAutoApply;
