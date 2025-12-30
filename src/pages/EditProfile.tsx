import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import DesignationSelector from "@/components/ui/DesignationSelector";
import PaymentGateway from "@/components/PaymentGateway";
import { useToast } from "@/hooks/use-toast";
import { fileToBase64 } from "@/lib/sheets";
import { 
  User, 
  Mail, 
  Briefcase, 
  MapPin, 
  Phone,
  Save,
  Loader2,
  ArrowLeft,
  Upload,
  RefreshCw,
  Package,
  CreditCard,
  X,
  Download
} from "lucide-react";
import { useNavigate } from "react-router-dom";

interface UserProfile {
  fullName: string;
  email: string;
  whatsappNo: string;
  currentLocation: string;
  preferredLocation: string;
  designation: string;
  expectedSalary: string;
  resumeFileName: string;
  jobType: string;
  mode: string; // "Free" or "Paid"
  dailyLimit: string; // "10", "25", "50"
  billingPlan: string; // "weekly", "monthly"
}

const EditProfile = () => {
  const { user, token, updateUser, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [originalMode, setOriginalMode] = useState<string>("");
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [initialProfile, setInitialProfile] = useState<UserProfile | null>(null);
  const [isGmailConnected, setIsGmailConnected] = useState<boolean | null>(null);
  const [isCheckingGmail, setIsCheckingGmail] = useState(false);
  const [isConnectingGmail, setIsConnectingGmail] = useState(false);
  
  const [profile, setProfile] = useState<UserProfile>({
    fullName: user?.firstName + " " + user?.lastName || "",
    email: user?.email || "",
    whatsappNo: "",
    currentLocation: "",
    preferredLocation: "",
    designation: "",
    expectedSalary: "",
    resumeFileName: "",
    jobType: "",
    mode: "Free", // Default mode
    dailyLimit: "10",
    billingPlan: "weekly"
  });

  const emirateOptions = [
    "Abu Dhabi",
    "Dubai",
    "Sharjah",
    "Ajman",
    "Umm Al Quwain",
    "Ras Al Khaimah",
    "Fujairah"
  ];

  const pricingMap: Record<string, Record<string, number>> = {
    "10": { weekly: 20, monthly: 72 },
    "25": { weekly: 45, monthly: 162 },
    "50": { weekly: 80, monthly: 288 }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.email || !token) {
        setIsFetching(false);
        return;
      }

      try {
        setIsFetching(true);

        const res = await fetch(`${API_BASE_URL}/api/users/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const raw = await res.text();
        let data: unknown = {};
        try {
          data = raw ? JSON.parse(raw) : {};
        } catch (err) {
          console.error("Failed to parse /me response:", raw);
        }

        if (!res.ok) {
          const message = (data as { message?: string })?.message || "Failed to load profile";
          throw new Error(message);
        }

        const apiUser = (data as { user?: Record<string, unknown> }).user || {};
        const apiProfile = (data as { profile?: Record<string, unknown> }).profile || {};

        const currentMode = (apiProfile.package_type || "").toLowerCase() === "paid"
          ? "Paid"
          : (apiProfile.package_type || "").toLowerCase() === "free"
          ? "Free"
          : "Free";

        setOriginalMode(currentMode);

        setProfile(prev => {
          const updated: UserProfile = {
            ...prev,
            fullName:
              `${apiUser.first_name || user.firstName || ""} ${
                apiUser.last_name || user.lastName || ""
              }`.trim(),
            email: apiUser.email || user.email || "",
            whatsappNo: apiProfile.whatsapp_no || "",
            currentLocation: apiProfile.current_location || "",
            preferredLocation: apiProfile.preferred_location || "",
            designation: apiProfile.designation || "",
            expectedSalary: apiProfile.expected_salary || "",
            resumeFileName: apiProfile.resume_url ? "Uploaded" : "",
            jobType: apiProfile.job_type || "",
            mode: currentMode,
          };

          setInitialProfile(updated);
          return updated;
        });
      } catch (error) {
        console.error("Error fetching profile:", error);
        toast({
          title: "Notice",
          description: "Could not load previous data. You can still fill the form.",
          variant: "default",
        });

        setProfile(prev => {
          const updated: UserProfile = {
            ...prev,
            fullName: `${user?.firstName || ""} ${user?.lastName || ""}`.trim(),
            email: user?.email || "",
          };

          setInitialProfile(updated);
          return updated;
        });
        setOriginalMode("Free");
      } finally {
        setIsFetching(false);
      }
    };

    fetchProfile();
  }, [user, token, toast]);

  // Check Gmail connection status when in Paid mode
  useEffect(() => {
    if (!token) return;

    if (profile.mode !== "Paid") {
      setIsGmailConnected(null);
      return;
    }

    let cancelled = false;

    const checkStatus = async () => {
      try {
        setIsCheckingGmail(true);
        const res = await fetch(`${API_BASE_URL}/api/gmail/status`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          if (!cancelled) setIsGmailConnected(false);
          return;
        }

        const data = await res.json();
        if (!cancelled) setIsGmailConnected(!!data.connected);
      } catch {
        if (!cancelled) setIsGmailConnected(false);
      } finally {
        if (!cancelled) setIsCheckingGmail(false);
      }
    };

    checkStatus();

    return () => {
      cancelled = true;
    };
  }, [token, profile.mode]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleModeChange = (newMode: string) => {
    setProfile(prev => ({ ...prev, mode: newMode }));
    // Payment section will show inline in the form when switching from Free to Paid
  };
  
  const handleDowngradeToFree = async () => {
    if (!token) {
      toast({
        title: "Session expired",
        description: "Please login again before changing your plan.",
        variant: "destructive",
      });
      return;
    }

    const confirmed = window.confirm(
      "Downgrade to Free will stop auto-apply from your Gmail. You will only receive WhatsApp job alerts (subject to free trial limits). Continue?"
    );
    if (!confirmed) return;

    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/users/me/downgrade`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const raw = await res.text();
      let data: unknown = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        // ignore parse errors
      }

      if (!res.ok) {
        const message =
          (data as { message?: string })?.message || "Failed to downgrade to Free mode.";
        throw new Error(message);
      }

      setOriginalMode("Free");
      setProfile(prev => ({ ...prev, mode: "Free" }));
      setPaymentCompleted(false);

      toast({
        title: "Downgraded to Free",
        description:
          (data as { message?: string })?.message ||
          "Auto-apply has been stopped. You will continue to receive WhatsApp alerts.",
      });

      setTimeout(() => {
        navigate("/dashboard");
      }, 1200);
    } catch (error) {
      console.error("Downgrade error:", error);
      toast({
        title: "Downgrade Failed",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnectGmail = async () => {
    if (!token) {
      toast({
        title: "Login required",
        description: "Please login again before connecting Gmail.",
        variant: "destructive",
      });
      return;
    }

    setIsConnectingGmail(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/gmail/auth-url`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const raw = await response.text();
      let data: unknown = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch (err) {
        console.error("Failed to parse Gmail auth URL response:", raw);
        throw err;
      }

      const url = (data as { url?: string }).url;
      if (!response.ok || !url) {
        console.error("Gmail auth-url backend error:", data);
        const message =
          (data as { error?: string; message?: string }).error ||
          (data as { error?: string; message?: string }).message ||
          "Failed to get Gmail connect URL";
        throw new Error(message);
      }

      window.location.href = url;
    } catch (error) {
      console.error("Connect Gmail error:", error);
      toast({
        title: "Failed to connect Gmail",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsConnectingGmail(false);
    }
  };

  const handlePaymentSuccess = (paymentDetails: {
    gateway: string;
    paymentId?: string;
    orderId?: string;
    amount: number;
    currency: string;
    subscription: string;
    testMode?: boolean;
  }) => {
    console.log("Payment successful:", paymentDetails);

    // Best-effort: record payment so admin revenue stats stay accurate
    (async () => {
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
        console.error("Failed to record payment from profile upgrade:", err);
      }
    })();

    setPaymentCompleted(true);

    toast({
      title: "Payment Successful! 🎉",
      description: `Your ${profile.billingPlan} subscription for ${profile.dailyLimit} applications/day is now active.`,
      duration: 5000,
    });
  };

  const isProfileDirty = initialProfile
    ? JSON.stringify(profile) !== JSON.stringify(initialProfile)
    : false;

  const requiresUpgradeGmail =
    profile.mode === "Paid" && originalMode === "Free";

  const generateReceipt = () => {
    const receiptData = {
      companyName: "ApplyDailyJobs.com",
      invoiceNumber: `AA-${Date.now()}`,
      date: new Date().toLocaleDateString(),
      customerDetails: {
        name: profile.fullName,
        email: profile.email,
        location: profile.currentLocation
      },
      subscriptionDetails: {
        plan: `${profile.dailyLimit} Applications/Day`,
        billingCycle: profile.billingPlan.charAt(0).toUpperCase() + profile.billingPlan.slice(1),
        amount: pricingMap[profile.dailyLimit]?.[profile.billingPlan as 'weekly' | 'monthly'],
        currency: "AED"
      }
    };

    // Create canvas for receipt image
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = 600;
    canvas.height = 800;

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Border
    ctx.strokeStyle = '#e5e5e5';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    // Header - Company Logo/Name
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(40, 40, canvas.width - 80, 80);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('ApplyDailyJobs.com', canvas.width / 2, 85);
    
    ctx.font = '16px Arial';
    ctx.fillText('Digital Job Application Service', canvas.width / 2, 105);

    // Receipt Title
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 24px Arial';
    ctx.fillText('PAYMENT RECEIPT', canvas.width / 2, 160);

    // Invoice details
    ctx.textAlign = 'left';
    ctx.font = '16px Arial';
    ctx.fillText(`Invoice #: ${receiptData.invoiceNumber}`, 60, 200);
    ctx.fillText(`Date: ${receiptData.date}`, 60, 225);

    // Divider line
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(60, 250);
    ctx.lineTo(canvas.width - 60, 250);
    ctx.stroke();

    // Customer Details Section
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('CUSTOMER DETAILS', 60, 285);
    
    ctx.fillStyle = '#1f2937';
    ctx.font = '16px Arial';
    ctx.fillText(`Name: ${receiptData.customerDetails.name}`, 60, 315);
    ctx.fillText(`Email: ${receiptData.customerDetails.email}`, 60, 340);
    ctx.fillText(`Location: ${receiptData.customerDetails.location}`, 60, 365);

    // Divider line
    ctx.beginPath();
    ctx.moveTo(60, 390);
    ctx.lineTo(canvas.width - 60, 390);
    ctx.stroke();

    // Subscription Details Section
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('SUBSCRIPTION DETAILS', 60, 425);
    
    ctx.fillStyle = '#1f2937';
    ctx.font = '16px Arial';
    ctx.fillText(`Plan: ${receiptData.subscriptionDetails.plan}`, 60, 455);
    ctx.fillText(`Billing: ${receiptData.subscriptionDetails.billingCycle}`, 60, 480);
    
    // Amount highlight box
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(60, 500, canvas.width - 120, 50);
    ctx.strokeStyle = '#d1d5db';
    ctx.strokeRect(60, 500, canvas.width - 120, 50);
    
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 20px Arial';
    ctx.fillText(`Amount: ${receiptData.subscriptionDetails.currency} ${receiptData.subscriptionDetails.amount}`, 80, 530);

    // Divider line
    ctx.strokeStyle = '#d1d5db';
    ctx.beginPath();
    ctx.moveTo(60, 575);
    ctx.lineTo(canvas.width - 60, 575);
    ctx.stroke();

    // Payment Status
    ctx.fillStyle = '#059669';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('PAYMENT STATUS: COMPLETED ✓', canvas.width / 2, 610);

    // Thank you message
    ctx.fillStyle = '#1f2937';
    ctx.font = '18px Arial';
    ctx.fillText('Thank you for choosing ApplyDailyJobs.com!', canvas.width / 2, 650);

    // Footer
    ctx.fillStyle = '#6b7280';
    ctx.font = '14px Arial';
    ctx.fillText('For support, contact us at:', canvas.width / 2, 690);
    ctx.fillText('Email: support@applydailyjobs.com', canvas.width / 2, 710);
    ctx.fillText('Visit: www.applydailyjobs.com', canvas.width / 2, 730);

    // Footer note
    ctx.font = '12px Arial';
    ctx.fillText('This is an automatically generated receipt.', canvas.width / 2, 760);

    // Convert canvas to blob and download
    canvas.toBlob((blob) => {
      if (blob) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `ApplyDailyJobs_Receipt_${receiptData.invoiceNumber}.png`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        toast({
          title: "Receipt Downloaded! 🖼️",
          description: "Your payment receipt image has been downloaded successfully.",
          duration: 3000,
        });
      }
    }, 'image/png');
  };

  const handlePaymentError = (error: unknown) => {
    console.error("Payment failed:", error);
    // Reset mode to original if payment fails
    setProfile(prev => ({ ...prev, mode: originalMode }));
    
    toast({
      title: "Payment Failed",
      description: "Your mode has been reset to the original setting. Please try again.",
      variant: "destructive",
      duration: 5000,
    });
  };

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
      setResumeFile(file);
      setProfile(prev => ({
        ...prev,
        resumeFileName: file.name
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (!token) {
        toast({
          title: "Session expired",
          description: "Please login again to update your profile.",
          variant: "destructive",
        });
        return;
      }

      let resumeUrl: string | null = null;
      if (resumeFile) {
        resumeUrl = await fileToBase64(resumeFile);
      }

      const packageType = profile.mode === "Paid" ? "paid" : "free";

      await fetch(`${API_BASE_URL}/api/users/me/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          whatsappNo: profile.whatsappNo,
          currentLocation: profile.currentLocation,
          preferredLocation: profile.preferredLocation,
          designation: profile.designation,
          expectedSalary: profile.expectedSalary,
          jobType: profile.jobType || null,
          resumeUrl,
          packageType,
        }),
      });

      toast({
        title: "Profile Updated! 🎉",
        description: "Your profile has been successfully updated.",
      });

      // Navigate back to dashboard
      setTimeout(() => {
        navigate("/dashboard");
      }, 1500);

    } catch (error) {
      console.error("Profile update error:", error);
      toast({
        title: "Update Failed",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 pb-16 px-4 bg-gradient-to-b from-background to-card/30">
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <Button 
            variant="ghost" 
            onClick={() => navigate("/dashboard")}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            Edit <span className="text-gradient bg-gradient-to-r from-primary to-secondary bg-clip-text">Profile</span>
          </h1>
          <p className="text-muted-foreground">Update your information and it will sync with your applications</p>
        </div>

        {/* Profile Form */}
        <Card className="p-6 md:p-8 border-2">
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {/* Mode Selection */}
            <div className="p-4 bg-primary/10 rounded-lg border-2 border-primary/20">
              <h2 className="text-lg sm:text-xl font-semibold mb-4 flex items-center gap-2">
                <Package className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                Change Mode or Plan
              </h2>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Select Mode *</Label>
                  <Select
                    value={profile.mode}
                    onValueChange={handleModeChange}
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Free">Free Daily Jobs on WhatsApp</SelectItem>
                      <SelectItem value="Paid">Paid Auto Apply</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Paid Plan Options */}
                {profile.mode === "Paid" && (
                  <div className="space-y-4 mt-4 p-4 bg-background rounded border">
                    {/* Payment Status Indicator */}
                    {paymentCompleted && (
                      <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-sm">✓</span>
                          </div>
                          <p className="text-lg font-semibold text-green-800 dark:text-green-200">
                            Payment Completed - Subscription Active
                          </p>
                        </div>
                        <div className="bg-white dark:bg-green-900/40 rounded-lg p-4 border border-green-200 dark:border-green-700">
                          <h3 className="font-medium text-green-800 dark:text-green-200 mb-2">Your Selected Package:</h3>
                          <div className="space-y-2 text-sm text-green-700 dark:text-green-300">
                            <div className="flex justify-between">
                              <span>Daily Applications:</span>
                              <span className="font-semibold">{profile.dailyLimit} applications/day</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Billing Cycle:</span>
                              <span className="font-semibold capitalize">{profile.billingPlan}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Amount Paid:</span>
                              <span className="font-semibold">AED {pricingMap[profile.dailyLimit]?.[profile.billingPlan as 'weekly' | 'monthly']}</span>
                            </div>
                          </div>
                          <div className="mt-3 pt-3 border-t border-green-200 dark:border-green-700">
                            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                              <p className="text-xs text-green-600 dark:text-green-400">
                                Package cannot be changed after payment. Contact support if you need to modify your subscription.
                              </p>
                              <button 
                                onClick={generateReceipt}
                                className="flex items-center gap-2 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
                              >
                                <Download size={16} />
                                Download Receipt
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Show payment required message and package options for new Paid mode without payment */}
                    {originalMode === "Free" && !paymentCompleted && (
                      <>
                        <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                          <div className="flex items-center gap-2">
                            <CreditCard className="w-5 h-5 text-amber-600" />
                            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                              Step 1: Payment  Complete payment to activate your Paid auto-apply subscription
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Daily Application Limit</Label>
                          <RadioGroup
                            value={profile.dailyLimit}
                            onValueChange={(value) => setProfile(prev => ({ ...prev, dailyLimit: value }))}
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="10" id="limit-10" />
                              <Label htmlFor="limit-10">10 applications/day</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="25" id="limit-25" />
                              <Label htmlFor="limit-25">25 applications/day</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="50" id="limit-50" />
                              <Label htmlFor="limit-50">50 applications/day</Label>
                            </div>
                          </RadioGroup>
                        </div>

                        <div className="space-y-2">
                          <Label>Billing Cycle</Label>
                          <RadioGroup
                            value={profile.billingPlan}
                            onValueChange={(value) => setProfile(prev => ({ ...prev, billingPlan: value }))}
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="weekly" id="billing-weekly" />
                              <Label htmlFor="billing-weekly">
                                Weekly - AED {pricingMap[profile.dailyLimit]?.weekly}
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="monthly" id="billing-monthly" />
                              <Label htmlFor="billing-monthly">
                                Monthly - AED {pricingMap[profile.dailyLimit]?.monthly}
                              </Label>
                            </div>
                          </RadioGroup>
                        </div>
                      </>
                    )}

                    {/* Show read-only package info for existing paid users (who already have a subscription) */}
                    {originalMode === "Paid" && (
                      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg space-y-3">
                        <div className="flex items-center gap-2">
                          <Package className="w-5 h-5 text-blue-600" />
                          <p className="text-lg font-semibold text-blue-800 dark:text-blue-200">
                            Current Active Subscription
                          </p>
                        </div>
                        <div className="bg-white dark:bg-blue-900/40 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
                          <div className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
                            <div className="flex justify-between">
                              <span>Daily Applications:</span>
                              <span className="font-semibold">{profile.dailyLimit} applications/day</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Billing Cycle:</span>
                              <span className="font-semibold capitalize">{profile.billingPlan}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Amount:</span>
                              <span className="font-semibold">AED {pricingMap[profile.dailyLimit]?.[profile.billingPlan as 'weekly' | 'monthly']}</span>
                            </div>
                          </div>
                          <div className="mt-3 pt-3 border-t border-blue-200 dark:border-blue-700 text-xs text-blue-600 dark:text-blue-400 space-y-2">
                            <p>
                              Auto-apply is currently active for your account. You can change your plan, download your payment receipt, or downgrade to Free mode using the options below.
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  toast({
                                    title: "Plan change via support",
                                    description:
                                      "To change your current subscription plan, please contact support@applydailyjobs.com.",
                                  })
                                }
                                disabled={isLoading}
                              >
                                Change Plan
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={generateReceipt}
                                disabled={isLoading}
                              >
                                Download Receipt
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={handleDowngradeToFree}
                                disabled={isLoading}
                              >
                                Downgrade to Free (alerts only)
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Inline Payment Gateway Section - only show for Free to Paid upgrade */}
            {profile.mode === "Paid" && originalMode === "Free" && !paymentCompleted && (
              <div className="border-2 border-primary/20 rounded-lg p-6 bg-gradient-to-br from-primary/5 to-secondary/5">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-primary" />
                  Complete Payment to Activate Paid Subscription
                </h2>
                <div className="bg-background rounded-lg p-1">
                  <PaymentGateway
                    amount={pricingMap[profile.dailyLimit]?.[profile.billingPlan as 'weekly' | 'monthly'] || 20}
                    currency="AED"
                    description={`SmartJobPortal ${profile.billingPlan} subscription - ${profile.dailyLimit} applications per day`}
                    subscription={`${profile.billingPlan}-${profile.dailyLimit}`}
                    userEmail={profile.email}
                    userName={profile.fullName}
                    onSuccess={handlePaymentSuccess}
                    onError={handlePaymentError}
                  />
                </div>
              </div>
            )}

            {/* Personal Information */}
            <div>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                Personal Information
              </h2>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    name="fullName"
                    value={profile.fullName}
                    onChange={handleChange}
                    required
                    placeholder="John Doe"
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={profile.email}
                      onChange={handleChange}
                      required
                      disabled
                      className="bg-muted"
                    />
                    <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="whatsappNo">WhatsApp Number *</Label>
                    <Input
                      id="whatsappNo"
                      name="whatsappNo"
                      type="tel"
                      value={profile.whatsappNo}
                      onChange={handleChange}
                      required
                      placeholder="+971 50 123 4567"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Location Information */}
            <div>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                Location Information
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="currentLocation">Current Location *</Label>
                  <Input
                    id="currentLocation"
                    name="currentLocation"
                    value={profile.currentLocation}
                    onChange={handleChange}
                    required
                    placeholder="Dubai Marina"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="preferredLocation">Preferred Job Location (Emirate) *</Label>
                  <Select
                    value={profile.preferredLocation}
                    onValueChange={(value) => setProfile(prev => ({ ...prev, preferredLocation: value }))}
                  >
                    <SelectTrigger>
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
              </div>
            </div>

            {/* Professional Information */}
            <div>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-primary" />
                Professional Information
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                <DesignationSelector
                  label="Preferred Designation"
                  value={profile.designation}
                  onChange={(value) => setProfile(prev => ({ ...prev, designation: value }))}
                  placeholder="e.g., Web Developer, Marketing Manager"
                  required
                />
                {profile.mode === "Paid" && (
                  <div className="space-y-2">
                    <Label htmlFor="expectedSalary">Expected Salary (AED) *</Label>
                    <Input
                      id="expectedSalary"
                      name="expectedSalary"
                      type="number"
                      value={profile.expectedSalary}
                      onChange={handleChange}
                      required
                      placeholder="8000"
                    />
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-2">
                <Label className="text-sm font-medium">Job Type Preference</Label>
                <RadioGroup
                  value={profile.jobType}
                  onValueChange={(value) => setProfile(prev => ({ ...prev, jobType: value }))}
                  className="flex flex-wrap gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Full Time" id="job-full-time" />
                    <Label htmlFor="job-full-time" className="text-sm">Full Time</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Part Time" id="job-part-time" />
                    <Label htmlFor="job-part-time" className="text-sm">Part Time</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Both" id="job-both" />
                    <Label htmlFor="job-both" className="text-sm">Both</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>

            {/* Resume Upload - only for Paid mode */}
            {profile.mode === "Paid" && (
              <div>
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Upload className="w-5 h-5 text-primary" />
                  Resume
                </h2>
                <div className="space-y-3">
                  <Label htmlFor="resume" className="text-base font-semibold">Upload New Resume (PDF/DOCX, max 10MB)</Label>
                  <div className="relative group">
                    <div className="border-2 border-dashed border-primary/40 hover:border-primary group-hover:border-primary transition-all duration-300 rounded-xl p-4 bg-gradient-to-br from-primary/8 via-primary/5 to-secondary/8 hover:from-primary/12 hover:via-primary/8 hover:to-secondary/12 cursor-pointer shadow-sm hover:shadow-md">
                      <div className="flex items-center gap-4">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/80 group-hover:from-primary group-hover:to-secondary transition-all duration-300 flex items-center justify-center shadow-md group-hover:shadow-lg">
                            <Upload className="w-6 h-6 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors mb-1">Upload New Resume</h3>
                          <p className="text-sm text-muted-foreground">Drag and drop or <span className="text-primary font-semibold">browse</span> files</p>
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
                        accept=".pdf,.docx"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>
                    {profile.resumeFileName && (
                      <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-l-4 border-blue-500 rounded-lg shadow-sm">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 dark:bg-blue-800 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-blue-800 dark:text-blue-200">Current resume file</p>
                            <p className="text-xs text-blue-600 dark:text-blue-400 truncate">{profile.resumeFileName}</p>
                          </div>
                          <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-white text-xs">📄</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Gmail connection helper for Paid mode (especially Free -> Paid upgrade) */}
            {profile.mode === "Paid" && (
              <div className="mt-6 p-4 rounded-lg border bg-muted/30 space-y-3">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Gmail Connection</span>
                </div>
                {isCheckingGmail ? (
                  <p className="text-xs text-muted-foreground">Checking Gmail connection status...</p>
                ) : isGmailConnected ? (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <p className="text-xs text-green-600">
                      Gmail is connected. We will use it to send your auto-apply emails.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => navigate("/gmail-connected")}
                    >
                      Manage Gmail
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">
                      {requiresUpgradeGmail && !paymentCompleted
                        ? "Step 2: After Step 1 (payment) is completed, connect Gmail from here. Uske baad system turant 2 paid auto-apply jobs run karega."
                        : "Connect your Gmail so we can send job applications directly from your email account."}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleConnectGmail}
                      disabled={
                        isConnectingGmail || (requiresUpgradeGmail && !paymentCompleted)
                      }
                    >
                      {isConnectingGmail
                        ? "Connecting..."
                        : requiresUpgradeGmail && !paymentCompleted
                        ? "Complete payment to continue"
                        : "Connect Gmail"}
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Submit Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-4 border-t">
              <Button
                type="submit"
                size="lg"
                className="w-full sm:flex-1 md:flex-none md:min-w-[200px]"
                disabled={
                  isLoading ||
                  !isProfileDirty ||
                  (requiresUpgradeGmail && (!paymentCompleted || !isGmailConnected))
                }
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (profile.mode === "Paid" && originalMode === "Free" && !paymentCompleted) ? (
                  <>
                    <CreditCard className="w-4 h-4 mr-2" />
                    Complete Payment First
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => navigate("/dashboard")}
                disabled={isLoading}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default EditProfile;
