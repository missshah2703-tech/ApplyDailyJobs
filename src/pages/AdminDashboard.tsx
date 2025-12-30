import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from "recharts";
import { useToast } from "@/hooks/use-toast";
import { API_BASE_URL } from "@/lib/utils";

interface AdminUserRow {
  id: number;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  status: string;
  package_type: string | null;
  current_location: string | null;
  preferred_location: string | null;
  designation: string | null;
  total_applications: number;
  free_applications: number;
  paid_applications: number;
  automation_paused?: boolean;
  active_plan_name?: string | null;
  active_plan_start_date?: string | null;
  active_plan_end_date?: string | null;
  active_plan_jobs_per_day?: number | null;
  today_paid_used?: number | null;
}

interface AdminPackageRow {
  id: number;
  name: string;
  description: string | null;
  jobs_per_day: number;
  duration_days: number;
  mode: string;
  price_cents: number;
  currency: string;
}

interface AdminStatsToday {
  totalApplications?: number;
  freeWhatsapp?: number;
  paidEmail?: number;
}

interface AdminStats {
  today?: AdminStatsToday;
  totals?: AdminStatsToday;
  users?: {
    total?: number;
    newToday?: number;
    paidMode?: number;
    everPaid?: number;
  };
  payments?: {
    count?: number;
    totalAmount?: number;
  };
  plans?: {
    activeUsers?: number;
    activeAmount?: number;
    breakdown?: Array<{
      id: number;
      name: string;
      jobsPerDay: number;
      durationDays: number;
      price: number;
      currency: string;
      users: number;
    }>;
  };
}

interface AdminEvent {
  id: number;
  admin_id?: number;
  event_type: string;
  created_at?: string | null;
  details?: unknown;
}

interface AdminActivityDay {
  date: string;
  newUsers?: number;
  totalApps?: number;
  freeApps?: number;
  paidApps?: number;
  paymentsCount?: number;
  paymentsAmount?: number;
}

const extractEventUserId = (details: unknown): number | null => {
  if (!details) return null;

  if (typeof details === "string") {
    try {
      const parsed = JSON.parse(details);
      return extractEventUserId(parsed);
    } catch {
      return null;
    }
  }

  if (typeof details === "object" && details !== null) {
    const obj = details as Record<string, unknown>;
    const raw = obj.userId ?? obj.user_id;
    if (typeof raw === "number") return raw;
    if (typeof raw === "string" && raw.trim()) {
      const n = Number(raw.trim());
      return Number.isFinite(n) ? n : null;
    }
  }

  return null;
};

const formatEventDetails = (details: unknown): string | null => {
  if (!details) return null;

  if (typeof details === "string") {
    try {
      const parsed = JSON.parse(details);
      return formatEventDetails(parsed);
    } catch {
      const trimmed = details.trim();
      return trimmed.length ? trimmed : null;
    }
  }

  if (typeof details === "object" && details !== null) {
    const obj = details as Record<string, unknown>;
    const { userId, user_id, ...rest } = obj as Record<string, unknown>;

    if (typeof rest.email === "string") {
      return rest.email;
    }

    const keys = Object.keys(rest);
    if (!keys.length) return null;

    return JSON.stringify(rest);
  }

  return String(details);
};

const formatEventType = (type: string): string => {
  switch (type) {
    case "assign_plan":
      return "Plan assigned/changed";
    case "reset_quota":
      return "Today's quota reset";
    case "update_status":
      return "User status updated";
    case "update_automation":
      return "Automation turned on/off";
    case "user_downgraded_to_free":
      return "User downgraded to Free";
    case "user_deleted":
      return "User account deleted";
    default:
      return type.replace(/_/g, " ");
  }
};

const getEventUserLabel = (details: unknown, users: AdminUserRow[]): string | null => {
  const userId = extractEventUserId(details);
  if (userId == null) return null;

  const u = users.find((user) => user.id === userId);
  if (!u) return `User #${userId}`;

  const name = `${u.first_name || ""} ${u.last_name || ""}`.trim();
  const parts: string[] = [`User #${userId}`];
  if (name) parts.push(name);
  if (u.email) parts.push(u.email);

  return parts.join(" • ");
};

const AdminDashboard = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [packages, setPackages] = useState<AdminPackageRow[]>([]);
  const [activity, setActivity] = useState<AdminActivityDay[]>([]);
  const [activityRange, setActivityRange] = useState<string>("30");
  const [selectedPackageId, setSelectedPackageId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [modeFilter, setModeFilter] = useState<string>("all");
  const [eventFilter, setEventFilter] = useState<string>("all");
  const [upgradeOnly, setUpgradeOnly] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<"overview" | "users" | "finance" | "events" | "trash">("overview");

  useEffect(() => {
    if (!user || user.role !== "admin") {
      navigate("/");
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [usersRes, statsRes, packagesRes, eventsRes, activityRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/admin/users`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(`${API_BASE_URL}/api/admin/stats`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(`${API_BASE_URL}/api/admin/packages`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(`${API_BASE_URL}/api/admin/events?limit=50`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(`${API_BASE_URL}/api/admin/activity?days=30`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
        ]);

        if (!usersRes.ok) {
          throw new Error("Failed to load users");
        }
        const usersData: { users?: AdminUserRow[] } = await usersRes.json();
        setUsers(usersData.users || []);

        if (!statsRes.ok) {
          throw new Error("Failed to load stats");
        }
        const statsData: AdminStats = await statsRes.json();
        setStats(statsData);

        if (!packagesRes.ok) {
          throw new Error("Failed to load packages");
        }
        const packagesData: { packages?: AdminPackageRow[] } = await packagesRes.json();
        setPackages(packagesData.packages || []);

        if (!eventsRes.ok) {
          throw new Error("Failed to load events");
        }
        const eventsData: { events?: AdminEvent[] } = await eventsRes.json();
        setEvents(eventsData.events || []);

        if (activityRes.ok) {
          const activityData: { days?: AdminActivityDay[] } = await activityRes.json();
          setActivity(activityData.days || []);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load users");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, token, navigate]);

  useEffect(() => {
    if (!token) return;
    // Reload activity data whenever the selected range changes
    loadActivity(activityRange);
  }, [activityRange, token]);

  const loadActivity = async (days: string) => {
    if (!token) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/admin/activity?days=${encodeURIComponent(days)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (!res.ok) throw new Error("Failed to load activity");
      const data: { days?: AdminActivityDay[] } = await res.json();
      setActivity(data.days || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadEvents = async (filter: string) => {
    if (!token) return;
    try {
      const query = filter === "all" ? "" : `&eventType=${encodeURIComponent(filter)}`;
      const res = await fetch(`${API_BASE_URL}/api/admin/events?limit=50${query}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to load events");
      const data: { events?: AdminEvent[] } = await res.json();
      setEvents(data.events || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (id: number, status: "active" | "blocked") => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/users/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status } : u)));
      toast({
        title: "Status updated",
        description: `User #${id} is now ${status}.`,
      });
    } catch (err) {
      console.error(err);
      toast({
        title: "Failed to update status",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleResetQuota = async (id: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/users/${id}/reset-quota`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ scope: "all" }),
      });
      if (!res.ok) throw new Error("Failed to reset quota");
      const data = await res.json();
      toast({
        title: "Today's quota reset",
        description: `Removed ${data.deletedFree} free and ${data.deletedPaid} paid applications for today for user #${id}.`,
      });
    } catch (err) {
      console.error(err);
      toast({
        title: "Failed to reset quota",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleAutomationToggle = async (id: number, paused: boolean) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/users/${id}/automation`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ paused }),
      });
      if (!res.ok) throw new Error("Failed to update automation");
      const data = await res.json();
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, automation_paused: data.automation_paused } : u)));
      toast({
        title: paused ? "Automation paused" : "Automation resumed",
        description: `User #${id} automation is now ${paused ? "paused" : "active"}.`,
      });
    } catch (err) {
      console.error(err);
      toast({
        title: "Failed to update automation",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteUser = async (id: number) => {
    const confirmed = window.confirm(
      `Delete user #${id}? This will move the user to Trash and they will not be able to log in again.`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/users/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to delete user");
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: "deleted" } : u)));
      toast({
        title: "User moved to Trash",
        description: `User #${id} has been soft-deleted. You can see it in the Trash section.`,
      });
    } catch (err) {
      console.error(err);
      toast({
        title: "Failed to delete user",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleChangePlan = async (id: number) => {
    if (!selectedPackageId) {
      toast({
        title: "Select a plan first",
        description: "Choose a plan from the dropdown before assigning.",
        variant: "destructive",
      });
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/users/${id}/plan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ packageId: Number(selectedPackageId) }),
      });
      if (!res.ok) throw new Error("Failed to update plan");
      const data = await res.json();

      const sub = data.subscription;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === id
            ? {
                ...u,
                package_type: sub.mode,
                active_plan_name: sub.name,
                active_plan_start_date: sub.startDate,
                active_plan_end_date: sub.endDate,
                active_plan_jobs_per_day: sub.jobsPerDay,
                today_paid_used: 0,
              }
            : u
        )
      );

      toast({
        title: "Plan updated",
        description: `Assigned plan "${sub.name}" to user #${id}.`,
      });
    } catch (err) {
      console.error(err);
      toast({
        title: "Failed to update plan",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // Never show deleted users in the main Users section; they belong only in Trash
      if (u.status === "deleted") return false;

      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        u.email.toLowerCase().includes(q) ||
        (u.first_name || "").toLowerCase().includes(q) ||
        (u.last_name || "").toLowerCase().includes(q) ||
        (u.designation || "").toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "all" || u.status.toLowerCase() === statusFilter.toLowerCase();

      const pkg = (u.package_type || "none").toLowerCase();

      let derivedMode: string = pkg;
      const hasActivePlan = !!u.active_plan_name && !!u.active_plan_end_date;
      if (pkg === "paid" && !hasActivePlan) {
        derivedMode = "expired";
      } else if (pkg === "none") {
        derivedMode = "none";
      }

      const matchesMode =
        modeFilter === "all" || derivedMode === modeFilter.toLowerCase();

      const isUpgradeCandidate = !u.active_plan_name && u.paid_applications >= 10;
      const matchesUpgrade = !upgradeOnly || isUpgradeCandidate;

      return matchesSearch && matchesStatus && matchesMode && matchesUpgrade;
    });
  }, [users, search, statusFilter, modeFilter, upgradeOnly]);

  const summary = useMemo(() => {
    const totalUsers = users.length;
    let active = 0;
    let blocked = 0;
    let free = 0;
    let paid = 0;
    let none = 0;
    let totalApps = 0;
    let freeApps = 0;
    let paidApps = 0;

    for (const u of users) {
      if (u.status === "active") active += 1;
      if (u.status === "blocked") blocked += 1;
      const pkg = (u.package_type || "none").toLowerCase();
      if (pkg === "free") free += 1;
      else if (pkg === "paid") paid += 1;
      else none += 1;
      totalApps += Number(u.total_applications || 0);
      freeApps += Number(u.free_applications || 0);
      paidApps += Number(u.paid_applications || 0);
    }

    return { totalUsers, active, blocked, free, paid, none, totalApps, freeApps, paidApps };
  }, [users]);

  const renderUserSection = (section: "users" | "trash") => {
    const list = section === "trash" ? users.filter((u) => u.status === "deleted") : filteredUsers;
    const emptyText = section === "trash" ? "Trash is empty." : "No users found yet.";

    return (
      <div className="space-y-4 mt-4">
        {list.map((u) => {
          const modeLabel =
            u.package_type === "paid" && !u.active_plan_name
              ? "Paid (plan expired)"
              : (u.package_type || "none").toUpperCase();

          const todayUsageLabel =
            u.active_plan_jobs_per_day != null
              ? `${u.today_paid_used ?? 0} of ${u.active_plan_jobs_per_day} used today`
              : u.package_type === "free"
              ? `${Math.max(0, 100 - Math.min(100, u.free_applications))} free alerts left`
              : "No active plan";

          const isDeleted = u.status === "deleted";
          const showActions = section === "users" && !isDeleted;

          return (
            <Card
              key={u.id}
              className="p-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">
                    {u.first_name || ""} {u.last_name || ""}
                  </span>
                  <span className="text-xs text-muted-foreground">#{u.id}</span>
                  <Badge variant={u.status === "active" ? "default" : "destructive"}>{u.status}</Badge>
                  {(() => {
                    const pkgMode = (u.package_type || "none").toLowerCase();
                    const classes =
                      pkgMode === "paid"
                        ? "bg-emerald-500 text-emerald-950 hover:bg-emerald-500"
                        : pkgMode === "free"
                        ? ""
                        : "bg-slate-500 text-slate-50 hover:bg-slate-500";
                    const variant = pkgMode === "free" ? "outline" : "default";
                    return (
                      <Badge variant={variant as any} className={classes}>
                        {modeLabel}
                      </Badge>
                    );
                  })()}
                  {u.automation_paused && <Badge variant="destructive">Automation paused</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">{u.email}</p>
                <p className="text-xs text-muted-foreground">
                  {u.designation && <span>{u.designation}</span>}
                  {u.designation && (u.preferred_location || u.current_location) && <span> • </span>}
                  {u.preferred_location && <span>Pref: {u.preferred_location}</span>}
                  {u.preferred_location && u.current_location && <span> • </span>}
                  {u.current_location && <span>Current: {u.current_location}</span>}
                </p>
              </div>

              <div className="flex flex-col gap-3 items-start md:items-end text-xs w-full md:w-auto">
                <div className="flex flex-wrap gap-3 w-full md:justify-end">
                  <div className="min-w-[150px] rounded-md bg-muted px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Today's quota</div>
                    <div className="text-sm font-medium mt-0.5">{todayUsageLabel}</div>
                  </div>
                  <div className="min-w-[170px] rounded-md bg-muted px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Total auto-applies</div>
                    <div className="text-sm font-medium mt-0.5">
                      {u.total_applications} (Free {u.free_applications}, Paid {u.paid_applications})
                    </div>
                  </div>
                  {u.active_plan_name && u.active_plan_end_date && (
                    <div className="min-w-[190px] rounded-md bg-muted px-3 py-2">
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Plan</div>
                      <div className="text-sm font-medium mt-0.5">
                        {u.active_plan_name} • ends {new Date(u.active_plan_end_date).toLocaleDateString()}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 justify-start md:justify-end pt-2 border-t border-border w-full">
                  {showActions ? (
                    <>
                      <Button
                        size="sm"
                        className="text-xs md:text-sm"
                        variant={u.status === "active" ? "outline" : "default"}
                        onClick={() => handleStatusChange(u.id, "active")}
                      >
                        Activate
                      </Button>
                      <Button
                        size="sm"
                        className="text-xs md:text-sm"
                        variant={u.status === "blocked" ? "default" : "outline"}
                        onClick={() => handleStatusChange(u.id, "blocked")}
                      >
                        Block
                      </Button>
                      <Button
                        size="sm"
                        className="text-xs md:text-sm"
                        variant={u.automation_paused ? "default" : "outline"}
                        onClick={() => handleAutomationToggle(u.id, !u.automation_paused)}
                      >
                        {u.automation_paused ? "Resume automation" : "Pause automation"}
                      </Button>
                      <Button
                        size="sm"
                        className="text-xs md:text-sm"
                        variant="outline"
                        onClick={() => handleResetQuota(u.id)}
                      >
                        Reset today's quota
                      </Button>
                      <Button
                        size="sm"
                        className="text-xs md:text-sm"
                        variant="outline"
                        onClick={() => handleChangePlan(u.id)}
                        disabled={!packages.length}
                      >
                        Assign plan
                      </Button>
                      <Button
                        size="sm"
                        className="text-xs md:text-sm"
                        variant="destructive"
                        onClick={() => handleDeleteUser(u.id)}
                      >
                        Delete user
                      </Button>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      This user is deleted and stored in Trash. No further actions available.
                    </p>
                  )}
                </div>
              </div>
            </Card>
          );
        })}

        {!loading && list.length === 0 && (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        )}
      </div>
    );
  };

  if (!user || user.role !== "admin") {
    return null;
  }

  return (
    <div className="container mx-auto px-3 py-6 lg:py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Quick overview of all users, their mode (Free/Paid), plans, and application stats.
        </p>
      </div>
      {/* Layout: sidebar sections + main content */}
      <div className="grid grid-cols-1 lg:grid-cols-[220px,1fr] gap-6">
        <Card className="p-4 h-fit flex flex-col gap-2">
          {/* Mobile: dropdown selector */}
          <div className="block sm:hidden">
            <p className="text-xs font-semibold text-muted-foreground mb-1">Admin Sections</p>
            <Select
              value={activeSection}
              onValueChange={(value) =>
                setActiveSection(value as "overview" | "users" | "finance" | "events" | "trash")
              }
            >
              <SelectTrigger className="h-9 text-xs w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="overview">Overview</SelectItem>
                <SelectItem value="users">Users</SelectItem>
                <SelectItem value="finance">Finance</SelectItem>
                <SelectItem value="events">Events</SelectItem>
                <SelectItem value="trash">Trash</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tablet/Desktop: vertical button list */}
          <div className="hidden sm:flex flex-col gap-2">
            <p className="text-xs font-semibold text-muted-foreground mb-1">Admin Sections</p>
            {["overview", "users", "finance", "events", "trash"].map((section) => {
              const label =
                section === "overview"
                  ? "Overview"
                  : section === "users"
                  ? "Users"
                  : section === "finance"
                  ? "Finance"
                  : section === "events"
                  ? "Events"
                  : "Trash";
              return (
                <Button
                  key={section}
                  variant={activeSection === section ? "default" : "outline"}
                  size="sm"
                  className="justify-start text-xs"
                  onClick={() => setActiveSection(section as typeof activeSection)}
                >
                  {label}
                </Button>
              );
            })}
          </div>
        </Card>

        <div className="space-y-6">
          {activeSection === "overview" && (
            <>
              {/* Summary cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="p-4">
                  <p className="text-xs text-muted-foreground">Users</p>
                  <p className="text-2xl font-bold">
                    {(stats?.users?.total ?? summary.totalUsers).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    New today {(stats?.users?.newToday ?? 0).toLocaleString()} • Paid mode {(stats?.users?.paidMode ?? 0).toLocaleString()}
                  </p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-muted-foreground">Applications (all time)</p>
                  <p className="text-2xl font-bold">{(stats?.totals?.totalApplications ?? summary.totalApps).toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Free {(stats?.totals?.freeWhatsapp ?? summary.freeApps).toLocaleString()} • Paid {(stats?.totals?.paidEmail ?? summary.paidApps).toLocaleString()}
                  </p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-muted-foreground">Today (platform)</p>
                  <p className="text-2xl font-bold">{(stats?.today?.totalApplications ?? 0).toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Free WA {(stats?.today?.freeWhatsapp ?? 0).toLocaleString()} • Paid Email {(stats?.today?.paidEmail ?? 0).toLocaleString()}
                  </p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-muted-foreground">Revenue (all time)</p>
                  <p className="text-2xl font-bold">
                    AED {(stats?.payments?.totalAmount ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Payments {(stats?.payments?.count ?? 0).toLocaleString()}
                  </p>
                </Card>
              </div>

              {/* Activity chart */}
              {activity.length > 0 && (
                <Card className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-semibold">Platform activity</p>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="text-muted-foreground">Range:</span>
                      <Select value={activityRange} onValueChange={setActivityRange}>
                        <SelectTrigger className="h-7 px-2 text-[11px] w-[130px]">
                          <SelectValue placeholder="Select range" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="10">Last 10 days</SelectItem>
                          <SelectItem value="30">Last 1 month</SelectItem>
                          <SelectItem value="180">Last 6 months</SelectItem>
                          <SelectItem value="365">Last 1 year</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    New users, applications, and revenue trend for the selected range.
                  </p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={activity} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(value) => {
                            const d = new Date(value);
                            return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
                          }}
                          tick={{ fontSize: 10 }}
                        />
                        <YAxis yAxisId="left" tick={{ fontSize: 10 }} />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          tickFormatter={(v) => `${v}`}
                          tick={{ fontSize: 10 }}
                        />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="newUsers"
                          name="New users"
                          stroke="#22c55e"
                          strokeWidth={2}
                          dot={false}
                        />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="totalApps"
                          name="Applications"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          dot={false}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="paymentsAmount"
                          name="Revenue (AED)"
                          stroke="#eab308"
                          strokeWidth={2}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}
            </>
          )}

          {activeSection === "users" && (
            <>
              {/* Filters */}
              <Card className="p-4 flex flex-col gap-3 border border-border/60 bg-background/60 backdrop-blur-sm">
                <p className="text-xs font-medium text-muted-foreground">User filters</p>
                <Input
                  placeholder="Search by name, email, designation..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-9 text-xs min-w-[120px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="blocked">Blocked</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={modeFilter} onValueChange={setModeFilter}>
                    <SelectTrigger className="h-9 text-xs min-w-[120px]">
                      <SelectValue placeholder="Mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Modes</SelectItem>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                      <SelectItem value="none">None</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant={upgradeOnly ? "default" : "outline"}
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => setUpgradeOnly((prev) => !prev)}
                  >
                    {upgradeOnly ? "Showing upgrade candidates" : "Show upgrade candidates only"}
                  </Button>
                  {packages.length > 0 && (
                    <div className="flex flex-col gap-1">
                      <p className="text-xs text-muted-foreground">Plan to assign</p>
                      <Select value={selectedPackageId} onValueChange={setSelectedPackageId}>
                        <SelectTrigger className="h-8 text-xs min-w-[160px]">
                          <SelectValue placeholder="Select plan" />
                        </SelectTrigger>
                        <SelectContent>
                          {packages.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.name} ({p.jobs_per_day}/day, {p.duration_days}d)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </Card>

              {renderUserSection("users")}
            </>
          )}

          {activeSection === "finance" && stats && (
            <Card className="p-4 space-y-2">
              <p className="text-sm font-semibold">Finance overview</p>
              <p className="text-xs text-muted-foreground">
                High-level view of revenue, paying users, and active plans.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2 text-xs">
                <div>
                  <p className="text-muted-foreground">Total revenue</p>
                  <p className="text-lg font-semibold">
                    AED {(stats.payments?.totalAmount ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">All-time payments received</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Total payments</p>
                  <p className="text-lg font-semibold">{(stats.payments?.count ?? 0).toLocaleString()}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">Includes upgrades / renewals</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Paid mode users / Ever paid</p>
                  <p className="text-lg font-semibold">
                    {(stats.users?.paidMode ?? 0).toLocaleString()} / {(stats.users?.everPaid ?? 0).toLocaleString()}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">Current profile mode vs anyone who ever paid</p>
                </div>
              </div>
              {stats.plans && (
                <div className="mt-3 border border-border/60 rounded-md p-3 text-xs space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-medium">Active paid plans right now</p>
                    <p className="text-muted-foreground">
                      Users: <span className="font-semibold">{(stats.plans.activeUsers ?? 0).toLocaleString()}</span> •{' '}
                      Value: <span className="font-semibold">AED {(stats.plans.activeAmount ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                    </p>
                  </div>
                  {!!stats.plans.breakdown?.length && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {stats.plans.breakdown.map((p) => (
                        <div
                          key={p.id}
                          className="rounded-md bg-muted/60 px-3 py-2 flex flex-col gap-0.5"
                        >
                          <p className="text-xs font-semibold">{p.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {p.jobsPerDay}/day • {p.durationDays} days • AED {p.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </p>
                          <p className="text-[11px]">
                            Users on this plan: <span className="font-semibold">{p.users.toLocaleString()}</span>
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {activity.length > 0 && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground">Revenue trend for selected range</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Range:</span>
                      <Select value={activityRange} onValueChange={setActivityRange}>
                        <SelectTrigger className="h-7 px-2 text-[11px] w-[130px]">
                          <SelectValue placeholder="Select range" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="10">Last 10 days</SelectItem>
                          <SelectItem value="30">Last 1 month</SelectItem>
                          <SelectItem value="180">Last 6 months</SelectItem>
                          <SelectItem value="365">Last 1 year</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={activity} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(value) => {
                            const d = new Date(value);
                            return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1)
                              .toString()
                              .padStart(2, "0")}`;
                          }}
                          tick={{ fontSize: 10 }}
                        />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Bar dataKey="paymentsAmount" name="Revenue (AED)" fill="#22c55e" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </Card>
          )}

          {activeSection === "events" && (
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">Recent Admin Actions</p>
                  <p className="text-xs text-muted-foreground">
                    Last {events.length} changes you did from this admin panel (status, plan, automation, quota).
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="text-muted-foreground">Filter:</span>
                  <Select
                    value={eventFilter}
                    onValueChange={(value) => {
                      setEventFilter(value);
                      loadEvents(value);
                    }}
                  >
                    <SelectTrigger className="h-7 px-2 text-[11px] w-[170px]">
                      <SelectValue placeholder="All events" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All events</SelectItem>
                      <SelectItem value="assign_plan">Plan changes</SelectItem>
                      <SelectItem value="update_status">Status updates</SelectItem>
                      <SelectItem value="update_automation">Automation on/off</SelectItem>
                      <SelectItem value="reset_quota">Quota resets</SelectItem>
                      <SelectItem value="user_downgraded_to_free">Downgraded to Free</SelectItem>
                      <SelectItem value="user_deleted">User deleted</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                {events.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No admin actions recorded yet.</p>
                ) : (
                  events.map((event) => {
                    const detailsText = formatEventDetails(event.details ?? null);
                    const userLabel = getEventUserLabel(event.details ?? null, users);
                    const typeLabel = formatEventType(event.event_type);
                    const dateLabel = event.created_at
                      ? new Date(event.created_at).toLocaleString()
                      : "";

                    return (
                      <div
                        key={event.id}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-t border-border pt-2 first:border-t-0 first:pt-0"
                      >
                        <div className="flex flex-col text-xs">
                          <span className="font-medium">{typeLabel}</span>
                          {userLabel && (
                            <span className="text-muted-foreground">{userLabel}</span>
                          )}
                          {detailsText && (
                            <span className="text-muted-foreground">{detailsText}</span>
                          )}
                        </div>
                        {dateLabel && (
                          <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                            {dateLabel}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          )}

          {activeSection === "trash" && (
            <Card className="p-4">
              <p className="text-sm font-semibold">Trash</p>
              <p className="text-xs text-muted-foreground mb-2">
                Users deleted by admin. Data is read-only for audit.
              </p>
              {renderUserSection("trash")}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
