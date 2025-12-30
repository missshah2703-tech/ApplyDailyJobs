import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { API_BASE_URL } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Mail,
  MapPin,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  User,
  Zap,
} from "lucide-react";

interface JobApplication {
  "Time For Send"?: string;
  "Email Id"?: string;
  Designation?: string;
  Company_Name?: string;
  Company_Location?: string;
  Apply_Link?: string;
  Company_Mail?: string;
  Company_Description?: string;
  Job_Description?: string;
  Status?: string;
  mode?: string;
}

interface UserProfile {
  signupDate: string;
  firstName: string;
  lastName: string;
  email: string;
  currentMode: string;
  whatsappNo: string;
  currentLocation: string;
  preferredLocation: string;
  designation: string;
  expectedSalary: string;
  jobType: string;
  resumeUrl: string;
  jobCount: string;
   automationPaused?: boolean;
}

interface ApplicationStats {
  totalApplications: number;
  freeApplications: number;
  paidApplications: number;
  currentMode: string;
  hasUsedBothModes: boolean;
  freeDaysUsed?: number;
  freeMaxDays?: number;
  freeDaysRemaining?: number | null;
}

interface ActiveSubscription {
  name: string;
  jobsPerDay?: number | null;
  startDate?: string;
  endDate: string;
  todayUsed?: number;
  todayRemaining?: number;
  durationDays?: number | null;
  daysRemaining?: number | null;
  totalSent?: number | null;
}

interface DashboardData {
  success: boolean;
  applications: JobApplication[];
  profile: UserProfile;
  stats?: ApplicationStats;
  mode: string;
  count: number;
  message?: string;
  subscription?: ActiveSubscription | null;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token } = useAuth();
  const { toast } = useToast();

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isSendingFreeTest, setIsSendingFreeTest] = useState<boolean>(false);
  const [isGmailConnected, setIsGmailConnected] = useState<boolean | null>(null);

  const [dateFilter, setDateFilter] = useState<string>("all");
  const [customDateFrom, setCustomDateFrom] = useState<string>("");
  const [customDateTo, setCustomDateTo] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [modeFilter, setModeFilter] = useState<string>("all");
  const [showAllApplications, setShowAllApplications] = useState<boolean>(false);

  const [selectedJob, setSelectedJob] = useState<JobApplication | null>(null);
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [isJobDescriptionExpanded, setIsJobDescriptionExpanded] = useState(false);

  const [quickHrEmail, setQuickHrEmail] = useState("");
  const [quickJobTitle, setQuickJobTitle] = useState("");
  const [quickJobLink, setQuickJobLink] = useState("");
  const [isSendingQuick, setIsSendingQuick] = useState(false);
  const [isSendingPaidTest, setIsSendingPaidTest] = useState(false);
  const [hasRunPaidInstant, setHasRunPaidInstant] = useState(false);
  const [isTogglingDaily, setIsTogglingDaily] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    if (!user?.email || !token) return;

    try {
      setIsLoading(true);

      const response = await fetch(`${API_BASE_URL}/api/dashboard`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const raw = await response.text();
      let data: unknown;
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch (err) {
        console.error("Failed to parse dashboard JSON:", raw);
        throw err;
      }

      if (!response.ok) {
        const message = (data as { message?: string })?.message;
        throw new Error(message || "Failed to load dashboard");
      }

      const profile = (data as { profile?: Record<string, unknown> }).profile || {};
      const profileRow = profile as {
        package_type?: string;
        created_at?: string;
        first_name?: string;
        last_name?: string;
        whatsapp_no?: string;
        current_location?: string;
        preferred_location?: string;
        designation?: string;
        expected_salary?: string;
        job_type?: string;
        resume_url?: string;
        automation_paused?: boolean;
      };
      const stats = (data as { stats?: Record<string, unknown> }).stats || {};
      const subscription: ActiveSubscription | null =
        (data as { subscription?: ActiveSubscription | null }).subscription || null;

      const apiApplications = (data as { applications?: unknown[] }).applications;
      const applications: JobApplication[] = Array.isArray(apiApplications)
        ? apiApplications.map((app) => {
            const a = app as {
              sent_at?: string;
              job_title?: string;
              company_name?: string;
              location?: string;
              job_url?: string;
              hr_email?: string;
              cover_letter?: string;
              status?: string;
              mode?: string;
            };

            const sentAt = a.sent_at ? new Date(a.sent_at) : null;
            const timeForSend = sentAt
              ? `${sentAt.toLocaleDateString("en-GB")} | ${sentAt.toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                  hour12: true,
                })}`
              : undefined;

            return {
              "Time For Send": timeForSend,
              "Email Id": user.email,
              "Designation": a.job_title || "",
              "Company_Name": a.company_name || "",
              "Company_Location": a.location || "",
              "Apply_Link": a.job_url || "",
              "Company_Mail": a.hr_email || "",
              "Company_Description": "",
              "Job_Description": a.cover_letter || "",
              "Status": a.status || "sent",
              mode: a.mode || undefined,
            };
          })
        : [];

      const currentMode = (profileRow.package_type || "").toLowerCase() === "paid"
        ? "Paid"
        : (profileRow.package_type || "").toLowerCase() === "free"
        ? "Free"
        : "not selected";

      const totalApplications = Number(
        stats.totalApplications || stats.total_applications || 0,
      );
      const freeApplications = Number(
        stats.freeApplications || stats.free_applications || 0,
      );
      const paidApplications = Number(
        stats.paidApplications || stats.paid_applications || 0,
      );
      const freeDaysUsed = Number(stats.freeDaysUsed || stats.free_days_used || 0);
      const freeMaxDays = Number(stats.freeMaxDays || stats.free_max_days || 0);
      const freeDaysRemaining =
        typeof stats.freeDaysRemaining === "number"
          ? Number(stats.freeDaysRemaining)
          : freeMaxDays > 0
          ? Math.max(0, freeMaxDays - freeDaysUsed)
          : null;

      const mapped: DashboardData = {
        success: true,
        applications,
        profile: {
          signupDate: profileRow.created_at || "",
          firstName: profileRow.first_name || user.firstName || "",
          lastName: profileRow.last_name || user.lastName || "",
          email: user.email,
          currentMode,
          whatsappNo: profileRow.whatsapp_no || "",
          currentLocation: profileRow.current_location || "",
          preferredLocation: profileRow.preferred_location || "",
          designation: profileRow.designation || "",
          expectedSalary: profileRow.expected_salary || "",
          jobType: profileRow.job_type || "",
          resumeUrl: profileRow.resume_url || "",
          automationPaused: !!profileRow.automation_paused,
          jobCount: String(totalApplications || 0),
        },
        stats: {
          totalApplications,
          freeApplications,
          paidApplications,
          currentMode,
          hasUsedBothModes: freeApplications > 0 && paidApplications > 0,
          freeDaysUsed,
          freeMaxDays,
          freeDaysRemaining,
        },
        mode: currentMode,
        count: totalApplications,
        message: "Data loaded from Supabase",
        subscription,
      };

      setDashboardData(mapped);

      try {
        const statusRes = await fetch(`${API_BASE_URL}/api/gmail/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          setIsGmailConnected(!!statusData.connected);
        } else {
          setIsGmailConnected(null);
        }
      } catch {
        setIsGmailConnected(null);
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      setDashboardData({
        success: false,
        applications: [],
        profile: {
          signupDate: "",
          firstName: user?.firstName || "",
          lastName: user?.lastName || "",
          email: user?.email || "",
          currentMode: "not selected",
          whatsappNo: "",
          currentLocation: "",
          preferredLocation: "",
          designation: "",
          expectedSalary: "",
          jobType: "",
          resumeUrl: "",
          jobCount: "0",
          automationPaused: false,
        },
        stats: {
          totalApplications: 0,
          freeApplications: 0,
          paidApplications: 0,
          currentMode: "not selected",
          hasUsedBothModes: false,
        },
        mode: "not selected",
        count: 0,
        message: "Error loading data. Please check your connection.",
      });
    } finally {
      setIsLoading(false);
    }
  }, [user?.email, user?.firstName, user?.lastName, token]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // After Gmail connect in paid mode, auto-run instant-two once and then
  // clean the gmailConnected flag from the URL so it doesn't repeat.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const gmailJustConnected = params.get("gmailConnected") === "1";

    // Extra guard against double-calls (for example, React StrictMode
    // running effects twice in development). We persist a small flag in
    // sessionStorage so the instant-two endpoint is only called once per
    // browser session after Gmail connect.
    const instantKey = user?.email
      ? `paidInstantRan:${user.email}`
      : "paidInstantRan:anonymous";

    if (gmailJustConnected && sessionStorage.getItem(instantKey) === "1") {
      return;
    }

    const shouldRunInstant =
      gmailJustConnected &&
      !hasRunPaidInstant &&
      (dashboardData?.stats?.currentMode || dashboardData?.mode || "").toLowerCase() === "paid" &&
      isGmailConnected;

    if (!shouldRunInstant || !token) return;

    const runInstant = async () => {
      // Mark as run before calling the backend to avoid duplicate
      // requests when effects fire more than once in development.
      try {
        sessionStorage.setItem(instantKey, "1");
      } catch {
        // ignore storage errors and still attempt the call
      }

      try {
        const res = await fetch(`${API_BASE_URL}/api/paid/instant-two`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          console.error("Paid instant-two failed", data);
        } else {
          toast({
            title: "First applications sent!",
            description:
              "We have started applying to a couple of jobs from your Gmail. Status updates will come on WhatsApp.",
          });

          // Refresh dashboard to show new applications
          await fetchDashboardData();
        }
      } catch (err) {
        console.error("Error calling paid instant-two:", err);
      } finally {
        setHasRunPaidInstant(true);

        // Remove gmailConnected flag from URL
        const cleanParams = new URLSearchParams(location.search);
        cleanParams.delete("gmailConnected");
        const basePath = location.pathname + (cleanParams.toString() ? `?${cleanParams.toString()}` : "");
        navigate(basePath, { replace: true });
      }
    };

    runInstant();
  }, [
    location.search,
    location.pathname,
    hasRunPaidInstant,
    dashboardData,
    isGmailConnected,
    token,
    navigate,
    toast,
    fetchDashboardData,
    user?.email,
  ]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchDashboardData();
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const handleSendFreeTest = async () => {
    if (!token || !user?.email) {
      toast({
        title: "Not logged in",
        description: "Please login again before sending a test job.",
        variant: "destructive",
      });
      return;
    }

    setIsSendingFreeTest(true);
    try {
      console.log("[Dashboard] Calling free test endpoint:", `${API_BASE_URL}/api/free/test-send`);
      const res = await fetch(`${API_BASE_URL}/api/free/test-send`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const raw = await res.text();
      let data: unknown = {};
      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          // ignore parse error, use empty object
        }
      }

      if (!res.ok) {
        const message = (data as { message?: string })?.message;
        toast({
          title: "Failed to send test job",
          description:
            message ||
            "Please check your profile details (WhatsApp, designation, location) and try again.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Test job sent",
        description: "Check your WhatsApp for a sample job match.",
      });

      // refresh dashboard to show the new free application entry
      await fetchDashboardData();
    } catch (err) {
      toast({
        title: "Failed to send test job",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSendingFreeTest(false);
    }
  };

  const applications = useMemo(
    () => dashboardData?.applications || [],
    [dashboardData?.applications]
  );
  const currentModeLabel = dashboardData?.stats?.currentMode || dashboardData?.mode || 'Free';
  const deliveryChannel = currentModeLabel.toLowerCase() === 'paid'
    ? 'auto-apply delivery'
    : 'WhatsApp delivery';

  const handleToggleDailyJobs = async () => {
    if (!token || !dashboardData) {
      toast({
        title: 'Not logged in',
        description: 'Please login again before changing daily jobs setting.',
        variant: 'destructive',
      });
      return;
    }

    const currentlyPaused = !!dashboardData.profile.automationPaused;

    setIsTogglingDaily(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/users/me/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ automationPaused: !currentlyPaused }),
      });

      const raw = await res.text();
      let data: unknown = {};
      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          // ignore parse error
        }
      }

      if (!res.ok) {
        const message = (data as { message?: string }).message || 'Failed to update daily jobs setting';
        throw new Error(message);
      }

      setDashboardData((prev) =>
        prev
          ? {
              ...prev,
              profile: {
                ...prev.profile,
                automationPaused: !currentlyPaused,
              },
            }
          : prev,
      );

      toast({
        title: !currentlyPaused ? 'Daily 9 PM jobs paused' : 'Daily 9 PM jobs resumed',
        description: !currentlyPaused
          ? 'You will no longer receive daily WhatsApp job alerts. You can turn them back on anytime.'
          : 'Daily WhatsApp job alerts are turned on for your profile.',
      });
    } catch (err) {
      console.error('Toggle daily jobs error:', err);
      toast({
        title: 'Failed to update setting',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsTogglingDaily(false);
    }
  };

  const getDateFromJobData = (job: JobApplication): Date => {
    if (job['Time For Send']) {
      const timeForSend = job['Time For Send'];
      try {
        const datePart = timeForSend.split('|')[0].trim();
        const timePart = timeForSend.split('|')[1]?.trim();
        
        if (datePart && timePart) {
          const [day, month, year] = datePart.split('/');
          const [time, period] = timePart.split(' ');
          const [hours, minutes] = time.split(':');
          const yearNum = parseInt(year, 10);
          const fullYear = year.length === 2 ? 2000 + yearNum : yearNum;
          
          let hour24 = parseInt(hours);
          if (period?.toUpperCase() === 'PM' && hour24 !== 12) {
            hour24 += 12;
          } else if (period?.toUpperCase() === 'AM' && hour24 === 12) {
            hour24 = 0;
          }
          
          const parsedDate = new Date(
            fullYear,
            parseInt(month) - 1,
            parseInt(day),
            hour24,
            parseInt(minutes)
          );
          
          if (!isNaN(parsedDate.getTime())) {
            return parsedDate;
          }
        }
      } catch (error) {
        console.warn('Error parsing date:', timeForSend, error);
      }
    }
    
    return new Date();
  };

  const isDateInRange = (date: Date, filter: string, fromDate?: string, toDate?: string): boolean => {
    const today = new Date();
    const jobDate = new Date(date);
    
    switch (filter) {
      case 'today':
        return jobDate.toDateString() === today.toDateString();
      case 'yesterday':
        {
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);
          return jobDate.toDateString() === yesterday.toDateString();
        }
      case 'last7days':
        {
          const week = new Date(today);
          week.setDate(week.getDate() - 7);
          return jobDate >= week && jobDate <= today;
        }
      case 'last30days':
        {
          const month = new Date(today);
          month.setDate(month.getDate() - 30);
          return jobDate >= month && jobDate <= today;
        }
      case 'custom':
        {
          if (!fromDate || !toDate) return true;
          const from = new Date(fromDate);
          const to = new Date(toDate);
          return jobDate >= from && jobDate <= to;
        }
      default:
        return true;
    }
  };

  const filteredApplications = useMemo(() => {
    const filtered = applications.filter((job) => {
      const jobDate = getDateFromJobData(job);
      const matchesDate = isDateInRange(jobDate, dateFilter, customDateFrom, customDateTo);
      const matchesStatus =
        statusFilter === 'all' || job.Status?.toLowerCase() === statusFilter.toLowerCase();
      const matchesMode =
        modeFilter === 'all' || job.mode?.toLowerCase() === modeFilter.toLowerCase();

      return matchesDate && matchesStatus && matchesMode;
    });

    return filtered;
  }, [applications, dateFilter, customDateFrom, customDateTo, statusFilter, modeFilter]);

  const displayedApplications = showAllApplications
    ? filteredApplications
    : filteredApplications.slice(0, 8);

  const recentApplications = displayedApplications.map((app, index) => ({
    id: index + 1,
    company: app.Company_Name || 'Unknown Company',
    position: app.Designation || 'Position',
    status: app.Status?.toLowerCase() || 'unknown',
    location: app.Company_Location || 'Location not specified',
    applyLink: app.Apply_Link || app.Company_Mail || '',
    email: app.Company_Mail || '',
    timeForSend: app['Time For Send'] || '',
    appliedDate: getDateFromJobData(app),
    mode: app.mode || 'Unknown',
  }));

  const todayStats = useMemo(() => {
    const today = new Date();
    let total = 0;
    let free = 0;
    let paid = 0;

    for (const job of applications) {
      const jobDate = getDateFromJobData(job);
      if (jobDate.toDateString() === today.toDateString()) {
        total += 1;
        if (job.mode?.toLowerCase() === 'free') free += 1;
        if (job.mode?.toLowerCase() === 'paid') paid += 1;
      }
    }

    return { total, free, paid };
  }, [applications]);

  const freeTrialEnded = useMemo(() => {
    const stats = dashboardData?.stats;
    if (!stats) return false;
    const used = typeof stats.freeDaysUsed === 'number' ? stats.freeDaysUsed : 0;
    const max = typeof stats.freeMaxDays === 'number' ? stats.freeMaxDays : 0;
    return max > 0 && used >= max;
  }, [dashboardData]);

  const downgradedToFree = useMemo(() => {
    const stats = dashboardData?.stats;
    const subscription = dashboardData?.subscription;
    if (!stats) return false;
    const currentMode = (stats.currentMode || '').toLowerCase();
    const paidCount = typeof stats.paidApplications === 'number'
      ? stats.paidApplications
      : typeof (stats as ApplicationStats & { paid_applications?: number }).paid_applications === 'number'
      ? (stats as ApplicationStats & { paid_applications?: number }).paid_applications!
      : 0;
    const hasActiveSubscription = !!subscription;
    return currentMode === 'free' && paidCount > 0 && !hasActiveSubscription;
  }, [dashboardData]);

  const missingProfileFields = useMemo(() => {
    const missing: string[] = [];
    const profile = dashboardData?.profile;
    const stats = dashboardData?.stats;
    const currentMode = (stats?.currentMode || dashboardData?.mode || '').toLowerCase();
    const hasActivePaid = currentMode === 'paid' || !!dashboardData?.subscription;
    if (!profile) return missing;
    if (!profile.whatsappNo) missing.push('WhatsApp number');
    if (!profile.currentLocation) missing.push('current location');
    if (!profile.preferredLocation) missing.push('preferred job location');
    if (!profile.designation) missing.push('preferred designation');
    // Only require resume for paid users / active subscriptions
    if (hasActivePaid && !profile.resumeUrl) missing.push('resume');
    return missing;
  }, [dashboardData]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'interview':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'pending':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'send':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'applied':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'rejected':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      default:
        return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  const getStatusLabel = (status: string, mode?: string) => {
    if (!status) return 'unknown';
    const normalized = status.toLowerCase();
    const normalizedMode = mode?.toLowerCase();

    // For paid jobs, treat send/sent as Applied
    if (normalizedMode === 'paid' && (normalized === 'send' || normalized === 'sent')) {
      return 'applied';
    }

    // For free or other modes, keep the original label
    return status;
  };

  const getModeColor = (mode: string) => {
    switch (mode.toLowerCase()) {
      case 'free':
        return 'bg-blue-500/10 text-blue-500';
      case 'paid':
        return 'bg-purple-500/10 text-purple-500';
      default:
        return 'bg-gray-500/10 text-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
      case 'send':
      case 'applied':
        return <Mail className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const handleQuickAutoApply = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token || !user?.email) {
      toast({
        title: 'Not logged in',
        description: 'Please login again before sending applications.',
        variant: 'destructive',
      });
      return;
    }

    if (!isGmailConnected) {
      toast({
        title: 'Connect Gmail required',
        description: 'Please connect your Gmail account before using auto-apply.',
        variant: 'destructive',
      });
      return;
    }

    if (!quickHrEmail.trim() || !quickJobTitle.trim()) {
      toast({
        title: 'Missing details',
        description: 'Please enter HR email and job title.',
        variant: 'destructive',
      });
      return;
    }

    setIsSendingQuick(true);
    try {
      const bodyHtml = `
        <p>Dear Hiring Team,</p>
        <p>I would like to apply for the position of <strong>${quickJobTitle}</strong>.</p>
        ${quickJobLink ? `<p>Job Link: <a href="${quickJobLink}">${quickJobLink}</a></p>` : ''}
        <p>Please find my resume attached for your review.</p>
        <p>Regards,<br/>${user.firstName || ''} ${user.lastName || ''}</p>
      `;

      const res = await fetch(`${API_BASE_URL}/api/gmail/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: quickHrEmail.trim(),
          subject: quickJobTitle.trim(),
          body: bodyHtml,
        }),
      });

      const data: unknown = await res.json().catch(() => ({}));
      if (!res.ok) {
        const code = (data as { code?: string })?.code;

        if (code === 'NO_ACTIVE_SUBSCRIPTION') {
          toast({
            title: 'Plan required',
            description:
              'You have used your first 10 free auto-applies. Please choose a paid plan on the Pricing page to continue.',
            variant: 'destructive',
          });
        } else if (code === 'DAILY_LIMIT_REACHED') {
          toast({
            title: 'Daily limit reached',
            description:
              "You've reached today's auto-apply limit for your current plan. Please try again tomorrow.",
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Failed to send application',
            description: (data as { message?: string })?.message || 'Please try again.',
            variant: 'destructive',
          });
        }
        return;
      }

      toast({
        title: 'Application sent',
        description: `We have sent your application to ${quickHrEmail.trim()}.`,
      });

      setQuickHrEmail('');
      setQuickJobTitle('');
      setQuickJobLink('');

      // Refresh dashboard to include the new logged application
      await fetchDashboardData();
    } catch (err) {
      toast({
        title: 'Failed to send application',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSendingQuick(false);
    }
  };

  const handlePaidTestAutoApply = async () => {
    if (!token || !user?.email) {
      toast({
        title: "Not logged in",
        description: "Please login again before running paid test auto-apply.",
        variant: "destructive",
      });
      return;
    }

    if (!isGmailConnected) {
      toast({
        title: "Connect Gmail required",
        description: "Please connect your Gmail account before using auto-apply.",
        variant: "destructive",
      });
      return;
    }

    setIsSendingPaidTest(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/paid/test-auto-apply`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const raw = await res.text();
      let data: unknown = {};
      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          // ignore
        }
      }

      if (!res.ok) {
        const reason = (data as { error?: string; message?: string })?.error ||
          (data as { error?: string; message?: string })?.message;
        toast({
          title: "Paid test auto-apply failed",
          description:
            reason ||
            "Please check your profile (paid mode, designation, location, Gmail connection) and try again.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Paid TEST email sent",
        description:
          "We sent a TEST auto-apply email to your own Gmail only (DemoCompany – democompany.com). No real company was contacted.",
      });

      await fetchDashboardData();
    } catch (err) {
      toast({
        title: "Paid test auto-apply failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSendingPaidTest(false);
    }
  };

  return (
    <div className="min-h-screen pt-4 md:pt-20 pb-16 px-4 bg-gradient-to-b from-background to-card/30">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          {dashboardData && currentModeLabel.toLowerCase() === 'free' && (
            <div className="mb-4">
              {freeTrialEnded ? (
                <Card className="p-3 border-amber-400/60 bg-amber-50 dark:bg-amber-900/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-100 font-medium">
                      Your free WhatsApp trial has ended. Choose a paid plan to keep receiving daily job alerts.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/pricing')}
                    className="whitespace-nowrap"
                  >
                    View Plans
                  </Button>
                </Card>
              ) : (typeof dashboardData.stats.freeDaysUsed === 'number' && typeof dashboardData.stats.freeMaxDays === 'number') ? (
                <>
                  <Card className="p-3 border-primary/30 bg-primary/5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-2">
                    <div className="text-xs sm:text-sm text-primary-900 dark:text-primary-100">
                      Free trial: <span className="font-semibold">{dashboardData.stats.freeDaysUsed}</span> of <span className="font-semibold">{dashboardData.stats.freeMaxDays}</span> days used
                      {typeof dashboardData.stats.freeDaysRemaining === 'number' && dashboardData.stats.freeDaysRemaining > 0 && (
                        <span> • {dashboardData.stats.freeDaysRemaining} day(s) left</span>
                      )}
                    </div>
                    {dashboardData && (
                      <button
                        type="button"
                        onClick={handleToggleDailyJobs}
                        disabled={isTogglingDaily}
                        className={`relative inline-flex items-center px-1 py-0.5 rounded-full border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 w-[140px] sm:w-[150px]
                          ${dashboardData.profile.automationPaused
                            ? 'bg-red-500/80 border-red-500 justify-start'
                            : 'bg-emerald-500/80 border-emerald-500 justify-end'
                          }
                          ${isTogglingDaily ? 'opacity-70 cursor-wait' : 'cursor-pointer'}`}
                      >
                        <span
                          className={`flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white shadow-md text-xs sm:text-sm font-bold mr-1
                            ${dashboardData.profile.automationPaused ? 'text-red-600' : 'text-emerald-600'}`}
                        >
                          {dashboardData.profile.automationPaused ? '✕' : '✓'}
                        </span>
                        <span className="flex-1 text-[10px] sm:text-[11px] font-semibold text-white text-center select-none whitespace-nowrap">
                          {dashboardData.profile.automationPaused ? 'Daily 9 PM OFF' : 'Daily 9 PM ON'}
                        </span>
                      </button>
                    )}
                  </Card>
                  {downgradedToFree && (
                    <Card className="p-3 border-blue-300/60 bg-blue-50 dark:bg-blue-900/20 text-[11px] sm:text-xs text-blue-900 dark:text-blue-100">
                      You previously had a Paid auto-apply plan. Auto-apply from Gmail is now off and you are in alerts-only Free mode.
                    </Card>
                  )}
                </>
              ) : downgradedToFree ? (
                <Card className="p-3 border-blue-300/60 bg-blue-50 dark:bg-blue-900/20 text-[11px] sm:text-xs text-blue-900 dark:text-blue-100">
                  You previously had a Paid auto-apply plan. Auto-apply from Gmail is now off and you are in alerts-only Free mode.
                </Card>
              ) : null}
            </div>
          )}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2">
                Welcome back, <span className="text-gradient bg-gradient-to-r from-primary to-secondary bg-clip-text">
                  {dashboardData && 'profile' in dashboardData ? dashboardData.profile?.firstName : user?.firstName}
                </span>! 👋
              </h1>
              <div className="flex flex-col md:flex-row items-start md:items-center gap-2 md:gap-4">
                <p className="text-muted-foreground">Your complete job search journey</p>
                {dashboardData && 'stats' in dashboardData && dashboardData.stats ? (
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getModeColor(dashboardData.stats.currentMode)}`}>
                      Current: {dashboardData.stats.currentMode}
                    </span>
                  </div>
                ) : dashboardData ? (
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getModeColor(dashboardData.mode || 'Free')}`}>
                      Current: {dashboardData.mode || 'Free'}
                    </span>
                  </div>
                ) : null}

                {currentModeLabel.toLowerCase() === 'paid' && isGmailConnected !== null && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant={isGmailConnected ? "default" : "outline"}
                      className={`text-xs flex items-center gap-1 ${
                        isGmailConnected ? 'bg-green-500 text-white cursor-pointer' : ''
                      }`}
                      onClick={isGmailConnected ? () => navigate('/gmail-connected') : undefined}
                    >
                      <Mail className="w-3 h-3" />
                      Gmail {isGmailConnected ? 'Connected' : 'Not Connected'}
                    </Badge>

                    {!isGmailConnected && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => navigate('/form-auto-apply')}
                      >
                        Connect Gmail
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-3 w-full md:w-auto justify-start md:justify-end">
              {currentModeLabel.toLowerCase() === 'free' && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => navigate('/pricing')}
                  className="group w-full md:w-auto text-xs sm:text-sm md:text-base"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Upgrade to Auto-Apply
                  <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-0.5 transition-transform" />
                </Button>
              )}
              {currentModeLabel.toLowerCase() === 'paid' && (
                <>
                  <Button
                    variant="outline"
                    onClick={handlePaidTestAutoApply}
                    disabled={isSendingPaidTest}
                    size="sm"
                    className="w-full md:w-auto text-xs sm:text-sm md:text-base"
                  >
                    <Zap className={`w-4 h-4 mr-2 ${isSendingPaidTest ? 'animate-spin' : ''}`} />
                    {isSendingPaidTest ? 'Running Paid Test...' : 'Run Paid Test'}
                  </Button>
                  {dashboardData && (
                    <button
                      type="button"
                      onClick={handleToggleDailyJobs}
                      disabled={isTogglingDaily}
                      className={`relative inline-flex items-center px-1 py-1 rounded-full border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 w-[170px]
                        ${dashboardData.profile.automationPaused
                          ? 'bg-red-500/80 border-red-500 justify-start'
                          : 'bg-emerald-500/80 border-emerald-500 justify-end'
                        }
                        ${isTogglingDaily ? 'opacity-70 cursor-wait' : 'cursor-pointer'}`}
                    >
                      <span
                        className={`flex items-center justify-center w-8 h-8 rounded-full bg-white shadow-md text-sm font-bold mr-1
                          ${dashboardData.profile.automationPaused ? 'text-red-600' : 'text-emerald-600'}`}
                      >
                        {dashboardData.profile.automationPaused ? '✕' : '✓'}
                      </span>
                      <span className="flex-1 text-[11px] font-semibold text-white text-center select-none">
                        {dashboardData.profile.automationPaused ? 'Daily 9 PM OFF' : 'Daily 9 PM Auto-Apply ON'}
                      </span>
                    </button>
                  )}
                </>
              )}
              {currentModeLabel.toLowerCase() === 'free' && !freeTrialEnded && (
                <Button
                  variant="outline"
                  onClick={handleSendFreeTest}
                  disabled={isSendingFreeTest}
                  size="sm"
                  className="w-full md:w-auto text-xs sm:text-sm md:text-base"
                >
                  <Zap className={`w-4 h-4 mr-2 ${isSendingFreeTest ? 'animate-spin' : ''}`} />
                  {isSendingFreeTest ? 'Sending...' : 'Send Test Job'}
                </Button>
              )}
              {currentModeLabel.toLowerCase() === 'free' && freeTrialEnded && (
                <Button
                  variant="outline"
                  onClick={() => navigate('/pricing')}
                  size="sm"
                  className="w-full md:w-auto text-xs sm:text-sm md:text-base"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Free Trial Ended – Choose Plan
                </Button>
              )}
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={isRefreshing}
                size="sm"
                className="w-full md:w-auto text-xs sm:text-sm md:text-base"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                onClick={() => navigate("/edit-profile")}
                size="sm"
                className="group w-full md:w-auto text-xs sm:text-sm md:text-base"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit Profile
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          </div>
          {dashboardData && missingProfileFields.length > 0 && (
            <div className="mt-4">
              <Card className="p-3 border-red-300/60 bg-red-50 dark:bg-red-900/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-xs sm:text-sm text-red-900 dark:text-red-100">
                  Your profile is missing: {missingProfileFields.join(", ")}. Some jobs or auto-applies may be skipped until these are filled.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/edit-profile')}
                  className="whitespace-nowrap"
                >
                  Complete Profile
                </Button>
              </Card>
            </div>
          )}
          {currentModeLabel.toLowerCase() === 'paid' && dashboardData?.subscription && (
            <div className="mt-4">
              {(() => {
                const sub = dashboardData.subscription!;
                const jobsPerDay = typeof sub.jobsPerDay === 'number' ? sub.jobsPerDay : null;
                const todayUsed = typeof sub.todayUsed === 'number' ? sub.todayUsed : null;
                const todayRemaining = typeof sub.todayRemaining === 'number' ? sub.todayRemaining : null;
                const daysRemaining = typeof sub.daysRemaining === 'number'
                  ? sub.daysRemaining
                  : null;
                const totalSent = typeof sub.totalSent === 'number' ? sub.totalSent : null;

                const endDateLabel = sub.endDate
                  ? new Date(sub.endDate).toLocaleDateString('en-GB')
                  : '';

                let warningText: string | null = null;
                if (daysRemaining !== null) {
                  if (daysRemaining <= 0) {
                    warningText = 'Your paid plan has ended. Renew to keep auto-apply running.';
                  } else if (daysRemaining <= 2) {
                    warningText = `Your paid plan is ending soon (${daysRemaining} day${daysRemaining === 1 ? '' : 's'} left).`;
                  }
                }

                return (
                  <Card className="p-4 border-emerald-400/60 bg-gradient-to-r from-emerald-50 to-emerald-100 dark:from-emerald-900/40 dark:to-emerald-800/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-[11px] sm:text-xs text-emerald-950 dark:text-emerald-50">
                    <div className="space-y-1">
                      <p className="font-semibold text-xs sm:text-sm">
                        Current Plan: <span className="font-bold">{sub.name}</span>
                        {jobsPerDay ? ` • ${jobsPerDay} auto-applies / day` : ''}
                      </p>
                      <p>
                        <span className="font-semibold">Today:</span>{' '}
                        {todayUsed ?? 0}
                        {jobsPerDay ? ` / ${jobsPerDay}` : ''}
                        {todayRemaining !== null && jobsPerDay ? ` • ${todayRemaining} left today` : ''}
                      </p>
                      <p>
                        <span className="font-semibold">Plan ends:</span>{' '}
                        {endDateLabel}
                        {daysRemaining !== null ? ` • ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining` : ''}
                      </p>
                      {totalSent !== null && (
                        <p>
                          <span className="font-semibold">This plan so far:</span>{' '}
                          {totalSent} auto-applies sent
                        </p>
                      )}
                    </div>
                    {warningText && (
                      <div className="text-amber-800 dark:text-amber-200 font-semibold text-xs sm:text-sm max-w-xs">
                        {warningText}
                      </div>
                    )}
                  </Card>
                );
              })()}
            </div>
          )}
        </div>

        {/* Instant delivery highlights + Quick Auto-Apply section removed as per requirements */}

        {/* Enhanced Stats Cards */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="p-4 sm:p-6 animate-pulse">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gray-300 dark:bg-gray-700"></div>
                  <div className="text-right">
                    <div className="w-12 h-8 bg-gray-300 dark:bg-gray-700 rounded"></div>
                  </div>
                </div>
                <div className="w-24 h-4 bg-gray-300 dark:bg-gray-700 rounded mb-2"></div>
                <div className="w-16 h-3 bg-gray-300 dark:bg-gray-700 rounded"></div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-8">
            {/* Total Applications */}
            <Card className="p-4 sm:p-6 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-2 border-blue-500/20 hover:border-blue-500/40 transition-all hover:shadow-xl">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                  <Briefcase className="w-6 h-6 text-white" />
                </div>
                <div className="text-right">
                  <p className="text-2xl md:text-3xl font-bold">
                    {dashboardData?.stats?.totalApplications ?? dashboardData?.count ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Total</p>
                </div>
              </div>
              <p className="font-semibold mb-1">All Applications</p>
              <p className="text-xs text-muted-foreground">Complete journey</p>
            </Card>

            {/* Free Mode Applications */}
            <Card className="p-4 sm:p-6 bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border-2 border-emerald-500/20 hover:border-emerald-500/40 transition-all hover:shadow-xl">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <div className="text-right">
                  <p className="text-2xl md:text-3xl font-bold">
                    {dashboardData?.stats?.freeApplications ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">WhatsApp</p>
                </div>
              </div>
              <p className="font-semibold mb-1">Free Mode</p>
              <p className="text-xs text-muted-foreground">Manual applications</p>
            </Card>

            {/* Paid Mode Applications */}
            <Card className="p-4 sm:p-6 bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-2 border-purple-500/20 hover:border-purple-500/40 transition-all hover:shadow-xl">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div className="text-right">
                  <p className="text-2xl md:text-3xl font-bold">
                    {dashboardData?.stats?.paidApplications ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Auto</p>
                </div>
              </div>
              <p className="font-semibold mb-1">Paid Mode</p>
              <p className="text-xs text-muted-foreground">Auto applications</p>
            </Card>

            {/* Current Status */}
            <Card className="p-4 sm:p-6 bg-gradient-to-br from-orange-500/10 to-red-500/10 border-2 border-orange-500/20 hover:border-orange-500/40 transition-all hover:shadow-xl">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">
                    {dashboardData?.stats?.currentMode || dashboardData?.mode || 'Not Selected'}
                  </p>
                  <p className="text-xs text-muted-foreground">Active</p>
                </div>
              </div>
              <p className="font-semibold mb-1">Current Mode</p>
              <p className="text-xs text-muted-foreground">
                {dashboardData?.stats?.hasUsedBothModes ? 'Upgraded user' : 'Single mode'}
              </p>
            </Card>
          </div>
        )}

        {/* Applications Section */}
        <div className="space-y-6">
          <Card className="p-6 border-2">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 sm:gap-4 mb-6">
              <div className="flex items-start md:items-center gap-2 sm:gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold">Complete Application History</h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">All your applications from both Free and Paid modes</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAllApplications(!showAllApplications)}
                className="flex items-center gap-1 h-7 px-2 text-[10px] sm:text-xs lg:text-sm ml-auto"
              >
                <Eye className="w-3 h-3" />
                {showAllApplications ? "Show Less" : "View All"}
                {showAllApplications ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </Button>
            </div>

            {/* Quick tabs for Free vs Paid history + compact filters */}
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div className="inline-flex rounded-md border bg-muted p-1 text-xs">
                <Button
                  type="button"
                  variant={modeFilter === 'all' ? 'default' : 'ghost'}
                  size="sm"
                  className="h-7 px-3 text-xs rounded-sm"
                  onClick={() => setModeFilter('all')}
                >
                  All
                </Button>
                <Button
                  type="button"
                  variant={modeFilter === 'free' ? 'default' : 'ghost'}
                  size="sm"
                  className="h-7 px-3 text-xs rounded-sm"
                  onClick={() => setModeFilter('free')}
                >
                  Free Jobs
                </Button>
                <Button
                  type="button"
                  variant={modeFilter === 'paid' ? 'default' : 'ghost'}
                  size="sm"
                  className="h-7 px-3 text-xs rounded-sm"
                  onClick={() => setModeFilter('paid')}
                >
                  Paid Applications
                </Button>
              </div>
              <div className="flex flex-nowrap items-end gap-1 text-[10px] sm:text-[11px] lg:text-xs">
                {/* Date Filter */}
                <div className="space-y-1 flex-1 min-w-0">
                  <Label className="flex items-center gap-1 text-[10px] sm:text-[11px] lg:text-xs">
                    <Calendar className="w-3 h-3" />
                    Date
                  </Label>
                  <Select value={dateFilter} onValueChange={setDateFilter}>
                    <SelectTrigger className="h-8 lg:h-9 w-full text-[10px] sm:text-[11px] lg:text-xs">
                      <SelectValue placeholder="All time" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Time</SelectItem>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="yesterday">Yesterday</SelectItem>
                      <SelectItem value="last7days">Last 7 Days</SelectItem>
                      <SelectItem value="last30days">Last 30 Days</SelectItem>
                      <SelectItem value="custom">Custom Range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Status Filter */}
                <div className="space-y-1 flex-1 min-w-0">
                  <Label className="text-[10px] sm:text-[11px] lg:text-xs">Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-8 lg:h-9 w-full text-[10px] sm:text-[11px] lg:text-xs">
                      <SelectValue placeholder="All" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="applied">Applied</SelectItem>
                      <SelectItem value="interview">Interview</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                      <SelectItem value="send">Sent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Clear Filters */}
                <div className="flex items-end h-full flex-shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 lg:h-9 px-2 lg:px-3 text-[10px] sm:text-[11px] lg:text-xs whitespace-nowrap"
                    onClick={() => {
                      setDateFilter('all');
                      setStatusFilter('all');
                      setModeFilter('all');
                      setCustomDateFrom('');
                      setCustomDateTo('');
                    }}
                  >
                    Clear
                  </Button>
                </div>
              </div>
            </div>

            {/* Custom Date Range (shown only when needed) */}
            {dateFilter === 'custom' && (
              <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">From</Label>
                  <Input
                    type="date"
                    value={customDateFrom}
                    onChange={(e) => setCustomDateFrom(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">To</Label>
                  <Input
                    type="date"
                    value={customDateTo}
                    onChange={(e) => setCustomDateTo(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            )}

            <div className="space-y-4">
              {!dashboardData || filteredApplications.length === 0 ? (
                <div className="text-center py-8">
                  <Briefcase className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <div className="space-y-2 text-sm text-muted-foreground mb-4">
                    <p>
                      {applications.length === 0 
                        ? (dashboardData?.message || 'No job applications found')
                        : 'No applications match your current filters'
                      }
                    </p>
                    {applications.length === 0 && (
                      <p className="text-xs sm:text-sm font-medium text-primary">
                        Our team is reviewing your profile now. Check back shortly and refresh this dashboard to view the first batch of matches.
                      </p>
                    )}
                  </div>
                  {applications.length > 0 && filteredApplications.length === 0 && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => {
                        setDateFilter('all');
                        setStatusFilter('all');
                        setModeFilter('all');
                      }}
                      className="mt-2"
                    >
                      Clear Filters
                    </Button>
                  )}
                  {applications.length === 0 && (
                    <Button 
                      variant="outline"
                      size="sm"
                      onClick={handleRefresh}
                      className="mt-2"
                    >
                      Refresh Dashboard
                    </Button>
                  )}
                  {dashboardData && 'stats' in dashboardData && dashboardData.stats?.currentMode === 'not selected' && (
                    <div className="mt-4">
                      <Button 
                        onClick={() => navigate('/edit-profile')} 
                        size="sm"
                      >
                        Select Mode First
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {recentApplications.map((app) => (
                    <div
                      key={app.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-lg bg-card/50 border border-border hover:border-primary/40 transition-all cursor-pointer group"
                    >
                      <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <Building2 className="w-6 h-6 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <h3 className="font-semibold text-sm sm:text-base break-words min-w-0">
                              {app.position}
                            </h3>
                            <Badge
                              variant="outline"
                              className={`text-[10px] sm:text-xs whitespace-nowrap ${getModeColor(app.mode)}`}
                            >
                              {app.mode}
                            </Badge>
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs sm:text-sm text-muted-foreground break-words">
                            {app.company}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground mt-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <MapPin className="w-3 h-3" />
                            <span className="break-words sm:truncate">{app.location}</span>
                          </div>
                          {app.timeForSend && (
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{app.timeForSend}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-start sm:items-end gap-2 w-full sm:w-auto text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Status:</span>
                          <span
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(app.status)} capitalize`}
                          >
                            {getStatusIcon(app.status)}
                            {getStatusLabel(app.status, app.mode)}
                          </span>
                        </div>
                        {app.applyLink && (
                          <>
                            {app.mode?.toLowerCase() === 'paid' ? (
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                onClick={() => {
                                  setSelectedJob({
                                    ...displayedApplications.find(job => 
                                      job.Company_Name === app.company && 
                                      job.Designation === app.position
                                    ) || {} as JobApplication
                                  });
                                  setIsJobModalOpen(true);
                                }}
                                className="text-xs w-full sm:w-auto justify-center"
                              >
                                <Eye className="w-3 h-3 mr-1" />
                                View Email Details
                              </Button>
                            ) : (
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                onClick={() => window.open(app.applyLink, '_blank')}
                                className="text-xs w-full sm:w-auto justify-center"
                              >
                                <ExternalLink className="w-3 h-3 mr-1" />
                                Open Job Link
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {/* Pagination */}
                  {!showAllApplications && filteredApplications.length > 8 && (
                    <div className="text-center pt-4 border-t">
                      <p className="text-sm text-muted-foreground mb-2">
                        Showing 8 of {filteredApplications.length} applications
                      </p>
                      <Button 
                        variant="outline" 
                        onClick={() => setShowAllApplications(true)}
                      >
                        View All {filteredApplications.length} Applications
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </Card>
        </div>

        {/* Job Details Modal for Paid Mode */}
        <Dialog
          open={isJobModalOpen}
          onOpenChange={(open) => {
            setIsJobModalOpen(open);
            if (!open) {
              setIsJobDescriptionExpanded(false);
            }
          }}
        >
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">
                {selectedJob?.Designation || 'Job Details'}
              </DialogTitle>
            </DialogHeader>
            
            {selectedJob && (
              <div className="space-y-6">
                {/* Company Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-semibold text-primary mb-2 flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        Company Information
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <Label className="text-sm font-medium">Company Name</Label>
                          <p className="text-sm text-muted-foreground">
                            {selectedJob.Company_Name || 'Not provided'}
                          </p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium">Location</Label>
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {selectedJob.Company_Location || 'Not provided'}
                          </p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium">Contact Email</Label>
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {selectedJob.Company_Mail ? (
                              <a 
                                href={`mailto:${selectedJob.Company_Mail}`}
                                className="text-primary hover:underline"
                              >
                                {selectedJob.Company_Mail}
                              </a>
                            ) : (
                              'Not provided'
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-semibold text-primary mb-2 flex items-center gap-2">
                        <Briefcase className="w-4 h-4" />
                        Job Information
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <Label className="text-sm font-medium">Position</Label>
                          <p className="text-sm text-muted-foreground">
                            {selectedJob.Designation || 'Not provided'}
                          </p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium">Status</Label>
                          <Badge className={`text-xs ${getStatusColor(selectedJob.Status?.toLowerCase() || 'unknown')}`}>
                            {getStatusLabel(selectedJob.Status || 'Unknown', selectedJob.mode as string | undefined)}
                          </Badge>
                        </div>
                        {selectedJob['Time For Send'] && (
                          <div>
                            <Label className="text-sm font-medium">Applied Date</Label>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {selectedJob['Time For Send']}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Company Description */}
                {selectedJob.Company_Description && (
                  <div>
                    <h3 className="font-semibold text-primary mb-2">Company Description</h3>
                    <div
                      className="text-sm text-muted-foreground leading-relaxed space-y-2"
                      dangerouslySetInnerHTML={{ __html: selectedJob.Company_Description }}
                    />
                  </div>
                )}
                
                {/* Job Description */}
                {selectedJob.Job_Description && (
                  <div>
                    <h3 className="font-semibold text-primary mb-2">Job Description</h3>
                    <div className="relative">
                      <div
                        className={`text-sm text-muted-foreground leading-relaxed space-y-2 transition-all ${
                          isJobDescriptionExpanded ? "max-h-none" : "max-h-20 overflow-hidden"
                        }`}
                        dangerouslySetInnerHTML={{ __html: selectedJob.Job_Description }}
                      />
                      {!isJobDescriptionExpanded && (
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-background to-transparent" />
                      )}
                    </div>
                    <button
                      type="button"
                      className="mt-2 text-xs font-medium text-primary hover:underline"
                      onClick={() => setIsJobDescriptionExpanded((prev) => !prev)}
                    >
                      {isJobDescriptionExpanded ? "View less" : "View more"}
                    </button>
                  </div>
                )}
                
                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t">
                  {selectedJob.Company_Mail && (
                    <Button 
                      onClick={() => window.location.href = `mailto:${selectedJob.Company_Mail}`}
                      className="flex-1"
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Contact Company
                    </Button>
                  )}
                  <Button 
                    variant="outline" 
                    onClick={() => setIsJobModalOpen(false)}
                    className="flex-1"
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default Dashboard;