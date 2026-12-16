import React, { useEffect, useState, useCallback } from "react";
import {
  ShieldCheck,
  LogOut,
  Bell,
  Calendar,
  BedDouble,
  CreditCard,
  Star,
  History,
  Mail,
  FileDown,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Compass,
  Pencil,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../services/supabase";
import {
  ROOM_TYPES_FALLBACK,
  buildCustomerWhatsappUrl,
} from "../services/adminHelpers";
import { generateBookingPdf } from "../utils/bookingPdf";
import { useCurrency } from "../context/CurrencyContext";
import PageHeader from "../components/PageHeader";

const STATUS_BADGE = {
  "Pending Confirmation": "bg-warning-subtle text-warning-emphasis border-warning-subtle",
  Confirmed: "bg-success-subtle text-success-emphasis border-success-subtle",
  "Checked In": "bg-primary-subtle text-primary-emphasis border-primary-subtle",
  Completed: "bg-secondary-subtle text-secondary-emphasis border-secondary-subtle",
  Cancelled: "bg-danger-subtle text-danger border-danger-subtle",
};

const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank Transfer", "Online"];
const PAYMENT_STATUSES = ["Paid", "Pending", "Failed", "Refunded"];

const DEFAULT_HOMESTAY_ROOMS = [
  { room_type_id: 1, room_number: "101", operational_status: "active" },
  { room_type_id: 1, room_number: "102", operational_status: "active" },
  { room_type_id: 2, room_number: "103", operational_status: "active" },
  { room_type_id: 3, room_number: "104", operational_status: "active" },
  { room_type_id: 3, room_number: "105", operational_status: "active" },
  { room_type_id: 4, room_number: "106", operational_status: "active" },
  { room_type_id: 4, room_number: "107", operational_status: "active" },
  { room_type_id: 5, room_number: "108", operational_status: "active" },
  { room_type_id: 5, room_number: "109", operational_status: "active" },
  { room_type_id: 6, room_number: "110", operational_status: "active" },
];

export default function AdminPage() {
  const { formatPrice } = useCurrency();

  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState("bookings");
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [loadingData, setLoadingData] = useState(false);

  const [bookings, setBookings] = useState([]);
  const [roomTypes, setRoomTypes] = useState(ROOM_TYPES_FALLBACK);
  const [physicalRooms, setPhysicalRooms] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [payments, setPayments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [attractions, setAttractions] = useState([]);
  const [editingAttractionId, setEditingAttractionId] = useState(null);
  const [attractionForm, setAttractionForm] = useState({
    name: "",
    category: "Spiritual & Heritage",
    distance_km: "",
    duration_minutes: "",
    destination_address: "",
    google_place_id: "",
    image_url: "",
    display_order: "7",
    description: "",
    is_active: true,
  });

  // Per-booking selected room assignment draft
  const [roomDrafts, setRoomDrafts] = useState({});

  // Payment modal state
  const [paymentModalBooking, setPaymentModalBooking] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    payment_method: "UPI",
    transaction_reference: "",
    status: "Paid",
  });

  // Add physical room state (Admin)
  const [newRoomForm, setNewRoomForm] = useState({
    room_number: "",
    room_type_id: "1",
    operational_status: "active",
  });

  const isAdmin = profile?.role === "admin";
  const isStaff = Boolean(
    profile && profile.is_active && (profile.role === "admin" || profile.role === "receptionist")
  );

  const showToast = (type, message) => {
    setFeedback({ type, message });
  };

  const loadProfile = useCallback(async (user) => {
    if (!supabase || !user) {
      setProfile(null);
      return;
    }
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, role, is_active, created_at")
      .eq("id", user.id)
      .maybeSingle();

    if (error || !data) {
      setProfile(null);
      return;
    }
    setProfile(data);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const currentSession = data?.session || null;
      setSession(currentSession);
      loadProfile(currentSession?.user).finally(() => {
        if (mounted) setAuthLoading(false);
      });
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      loadProfile(nextSession?.user);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadProfile]);

  const fetchDashboardData = useCallback(async () => {
    if (!supabase || !isStaff) return;
    setLoadingData(true);
    try {
      const [
        bookingsRes,
        roomTypesRes,
        roomsRes,
        notificationsRes,
        paymentsRes,
      ] = await Promise.all([
        supabase
          .from("bookings")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("room_types")
          .select("id, name, price_per_night, max_guests, category, size")
          .order("id", { ascending: true }),
        supabase
          .from("rooms")
          .select("id, room_type_id, room_number, operational_status, created_at")
          .order("room_number", { ascending: true }),
        supabase
          .from("notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("payments")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
      ]);

      if (!bookingsRes.error && Array.isArray(bookingsRes.data)) {
        setBookings(bookingsRes.data);
        const drafts = {};
        bookingsRes.data.forEach((b) => {
          drafts[b.id] = b.room_id ? String(b.room_id) : "";
        });
        setRoomDrafts(drafts);
      }
      if (!roomTypesRes.error && Array.isArray(roomTypesRes.data) && roomTypesRes.data.length) {
        setRoomTypes(roomTypesRes.data);
      }
      if (!roomsRes.error && Array.isArray(roomsRes.data)) {
        setPhysicalRooms(roomsRes.data);
      }
      if (!notificationsRes.error && Array.isArray(notificationsRes.data)) {
        setNotifications(notificationsRes.data);
      }
      if (!paymentsRes.error && Array.isArray(paymentsRes.data)) {
        setPayments(paymentsRes.data);
      }

      if (isAdmin) {
        const [reviewsRes, logsRes, subsRes, attractionsRes] = await Promise.all([
          supabase
            .from("reviews")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
          supabase
            .from("audit_logs")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
          supabase
            .from("newsletter_subscribers")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(200),
          supabase
            .from("attractions")
            .select("*")
            .order("display_order", { ascending: true })
            .order("id", { ascending: true }),
        ]);
        if (!reviewsRes.error && Array.isArray(reviewsRes.data)) setReviews(reviewsRes.data);
        if (!logsRes.error && Array.isArray(logsRes.data)) setAuditLogs(logsRes.data);
        if (!subsRes.error && Array.isArray(subsRes.data)) setSubscribers(subsRes.data);
        if (!attractionsRes.error && Array.isArray(attractionsRes.data)) setAttractions(attractionsRes.data);
      }
    } catch (err) {
      showToast("error", err.message || "Failed to refresh hotel dashboard.");
    } finally {
      setLoadingData(false);
    }
  }, [isStaff, isAdmin]);

  useEffect(() => {
    if (!isStaff || !supabase) return;
    fetchDashboardData();

    const channel = supabase
      .channel("mulberry-staff-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings" },
        () => fetchDashboardData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => fetchDashboardData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isStaff, fetchDashboardData]);

  async function handleSignIn(e) {
    e.preventDefault();
    if (!supabase || signingIn) return;
    setLoginError("");
    setSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginForm.email.trim(),
        password: loginForm.password,
      });
      if (error) throw error;
    } catch (err) {
      setLoginError(err.message || "Invalid staff credentials.");
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
  }

  const findAvailableMatchingRoom = (booking) => {
    const matching = physicalRooms.filter(
      (r) =>
        Number(r.room_type_id) === Number(booking.room_type_id) &&
        r.operational_status === "active"
    );
    if (matching.length === 0) return { room: null, hasInventory: false };

    const freeRoom = matching.find((candidate) => {
      const hasOverlap = bookings.some(
        (other) =>
          other.id !== booking.id &&
          Number(other.room_id) === Number(candidate.id) &&
          (other.status === "Confirmed" || other.status === "Checked In") &&
          other.check_in < booking.check_out &&
          other.check_out > booking.check_in
      );
      return !hasOverlap;
    });

    return { room: freeRoom || null, hasInventory: true };
  };

  async function handleQuickSeedRooms() {
    if (!supabase || !isAdmin) return;
    try {
      if (physicalRooms.length >= 10) {
        showToast("success", "All 10 homestay rooms are already configured.");
        return;
      }
      const existingNumbers = new Set(
        physicalRooms.map((r) => String(r.room_number).toUpperCase())
      );
      const remainingSlots = Math.max(0, 10 - physicalRooms.length);
      const toInsert = DEFAULT_HOMESTAY_ROOMS.filter(
        (r) => !existingNumbers.has(r.room_number.toUpperCase())
      ).slice(0, remainingSlots);

      if (toInsert.length === 0) {
        showToast("success", "Default 10 homestay rooms are already configured.");
        return;
      }

      const { error } = await supabase.from("rooms").insert(toInsert);
      if (error) throw error;
      showToast(
        "success",
        `Added ${toInsert.length} active rooms (10-room property ready). You can now confirm bookings immediately.`
      );
      await fetchDashboardData();
    } catch (err) {
      showToast("error", err.message || "Could not add default rooms.");
    }
  }

  async function handleBookingTransition(booking, nextStatus) {
    if (!supabase) return;
    const isServicesOnly = !booking.room_type_id;
    let assignedRoomId = isServicesOnly
      ? null
      : roomDrafts[booking.id]
      ? Number(roomDrafts[booking.id])
      : null;

    if (!isServicesOnly && (nextStatus === "Confirmed" || nextStatus === "Checked In") && !assignedRoomId) {
      const { room: autoRoom, hasInventory } = findAvailableMatchingRoom(booking);
      if (autoRoom) {
        assignedRoomId = Number(autoRoom.id);
      } else if (hasInventory) {
        showToast(
          "error",
          `All active physical rooms for ${booking.room_type_name} are already occupied on ${booking.check_in}–${booking.check_out}.`
        );
        return;
      }
    }

    try {
      const { error } = await supabase
        .from("bookings")
        .update({
          status: nextStatus,
          room_id: assignedRoomId,
        })
        .eq("id", booking.id);

      if (error) throw error;
      showToast(
        "success",
        assignedRoomId
          ? `Booking ${booking.reference} updated to ${nextStatus} (Room assigned).`
          : `Booking ${booking.reference} updated to ${nextStatus}.`
      );
      await fetchDashboardData();
    } catch (err) {
      const msg = err?.message || "Booking status update rejected by database rules.";
      if (msg.toLowerCase().includes("assign a room before confirmation")) {
        showToast(
          "error",
          isAdmin
            ? "No room could be assigned yet. Click 'Quick-Add Default Rooms' above or assign a room in the Rooms tab."
            : "No active physical rooms exist for this room type yet. Ask Admin to click 'Quick-Add Default Rooms' in /admin."
        );
      } else {
        showToast("error", msg);
      }
    }
  }

  async function handleMarkNotificationRead(id) {
    if (!supabase) return;
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);
    if (!error) {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    }
  }

  async function handleSavePayment(e) {
    e.preventDefault();
    if (!supabase || !paymentModalBooking) return;
    const numericAmount = Number(paymentForm.amount);
    if (!numericAmount || numericAmount <= 0) {
      showToast("error", "Enter a valid positive payment amount.");
      return;
    }

    try {
      const { error } = await supabase.from("payments").insert({
        booking_id: paymentModalBooking.id,
        amount: numericAmount,
        payment_method: paymentForm.payment_method,
        transaction_reference: paymentForm.transaction_reference.trim() || null,
        status: paymentForm.status,
      });
      if (error) throw error;
      showToast(
        "success",
        `Payment of ${formatPrice(numericAmount)} logged for ${paymentModalBooking.reference}.`
      );
      setPaymentModalBooking(null);
      setPaymentForm({ amount: "", payment_method: "UPI", transaction_reference: "", status: "Paid" });
      await fetchDashboardData();
    } catch (err) {
      showToast("error", err.message || "Could not record payment.");
    }
  }

  async function handleAddPhysicalRoom(e) {
    e.preventDefault();
    if (!supabase || !isAdmin) return;
    const roomNo = newRoomForm.room_number.trim();
    if (!roomNo) return;

    try {
      const { error } = await supabase.from("rooms").insert({
        room_number: roomNo,
        room_type_id: Number(newRoomForm.room_type_id),
        operational_status: newRoomForm.operational_status,
      });
      if (error) throw error;
      showToast("success", `Room ${roomNo} added to inventory.`);
      setNewRoomForm({ room_number: "", room_type_id: "1", operational_status: "active" });
      await fetchDashboardData();
    } catch (err) {
      showToast("error", err.message || "Could not add physical room.");
    }
  }

  async function handleToggleRoomStatus(room, nextStatus) {
    if (!supabase || !isAdmin) return;
    const { error } = await supabase
      .from("rooms")
      .update({ operational_status: nextStatus })
      .eq("id", room.id);
    if (error) {
      showToast("error", error.message);
    } else {
      showToast("success", `Room ${room.room_number} marked ${nextStatus}.`);
      fetchDashboardData();
    }
  }

  async function handleToggleReviewApproval(rev) {
    if (!supabase || !isAdmin) return;
    const { error } = await supabase
      .from("reviews")
      .update({ is_approved: !rev.is_approved })
      .eq("id", rev.id);
    if (error) {
      showToast("error", error.message);
    } else {
      showToast("success", `Review by ${rev.guest_name} updated.`);
      fetchDashboardData();
    }
  }

  function resetAttractionForm() {
    setEditingAttractionId(null);
    setAttractionForm({
      name: "",
      category: "Spiritual & Heritage",
      distance_km: "",
      duration_minutes: "",
      destination_address: "",
      google_place_id: "",
      image_url: "",
      display_order: String(attractions.length + 1),
      description: "",
      is_active: true,
    });
  }

  function startEditAttraction(item) {
    setEditingAttractionId(item.id);
    setAttractionForm({
      name: item.name || "",
      category: item.category || "Spiritual & Heritage",
      distance_km: String(item.distance_km ?? ""),
      duration_minutes: String(item.duration_minutes ?? ""),
      destination_address: item.destination_address || "",
      google_place_id: item.google_place_id || "",
      image_url: item.image_url || "",
      display_order: String(item.display_order ?? 0),
      description: item.description || "",
      is_active: Boolean(item.is_active),
    });
  }

  async function handleSaveAttraction(e) {
    e.preventDefault();
    if (!supabase || !isAdmin) return;

    const payload = {
      name: attractionForm.name.trim(),
      category: attractionForm.category.trim(),
      distance_km: Number(attractionForm.distance_km),
      duration_minutes: Math.max(1, Math.round(Number(attractionForm.duration_minutes) || 1)),
      destination_address: attractionForm.destination_address.trim(),
      google_place_id: attractionForm.google_place_id.trim(),
      image_url: attractionForm.image_url.trim(),
      display_order: Math.round(Number(attractionForm.display_order) || 0),
      description: attractionForm.description.trim(),
      is_active: Boolean(attractionForm.is_active),
    };

    try {
      if (editingAttractionId) {
        const { error } = await supabase
          .from("attractions")
          .update(payload)
          .eq("id", editingAttractionId);
        if (error) throw error;
        showToast("success", `Updated attraction "${payload.name}".`);
      } else {
        const { error } = await supabase.from("attractions").insert(payload);
        if (error) throw error;
        showToast("success", `Added attraction "${payload.name}".`);
      }
      resetAttractionForm();
      await fetchDashboardData();
    } catch (err) {
      showToast("error", err.message || "Could not save attraction.");
    }
  }

  async function handleToggleAttractionActive(item) {
    if (!supabase || !isAdmin) return;
    const nextState = !item.is_active;
    const { error } = await supabase
      .from("attractions")
      .update({ is_active: nextState })
      .eq("id", item.id);
    if (error) {
      showToast("error", error.message);
    } else {
      showToast("success", `"${item.name}" is now ${nextState ? "Active" : "Inactive"}.`);
      fetchDashboardData();
    }
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = statusFilter === "All" || b.status === statusFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (b.reference || "").toLowerCase().includes(q) ||
      (b.guest_name || "").toLowerCase().includes(q) ||
      (b.phone || "").includes(q) ||
      (b.email || "").toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  if (!isSupabaseConfigured) {
    return (
      <div>
        <PageHeader
          eyebrow="Staff & Owner Portal"
          title="Supabase Setup"
          highlight="Required."
          subtitle="Connect VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your frontend .env to enable live bookings, room assignments, and owner notifications."
        />
        <section className="section-pad bg-linen">
          <div className="container" style={{ maxWidth: "720px" }}>
            <div className="p-4 p-md-5 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <h3 className="font-serif text-ink mb-2">Connect Your Supabase Project</h3>
              <p className="small text-secondary-stone mb-3">
                Add these keys inside <code>MULBERRY-HOTEL/frontend/.env</code> (or Vercel Project Environment Variables) and redeploy:
              </p>
              <pre className="p-3 rounded bg-dark text-white x-small mb-0">
{`VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`}
              </pre>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (authLoading) {
    return (
      <section className="section-pad bg-linen text-center">
        <div className="container py-5 small text-muted-stone">Checking staff session...</div>
      </section>
    );
  }

  if (!session) {
    return (
      <div>
        <PageHeader
          eyebrow="Staff & Owner Desk"
          title="Mulberry Operations"
          highlight="Sign In."
          subtitle="Authenticate with your Supabase Staff or Owner account to manage reservations, room assignments, payments, and alerts."
        />
        <section className="section-pad bg-linen">
          <div className="container" style={{ maxWidth: "480px" }}>
            <div className="p-4 p-md-5 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <div className="d-flex align-items-center gap-2 mb-3 text-accent">
                <ShieldCheck size={20} />
                <span className="x-small fw-semibold text-uppercase tracking-wide">
                  Protected Staff Portal
                </span>
              </div>
              <form onSubmit={handleSignIn} className="d-flex flex-column gap-3">
                <div>
                  <label htmlFor="admin-login-email" className="clean-label">Staff Email</label>
                  <input
                    id="admin-login-email"
                    type="email"
                    required
                    className="clean-input"
                    placeholder="owner@mulberryhotel.com"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="admin-login-password" className="clean-label">Password</label>
                  <input
                    id="admin-login-password"
                    type="password"
                    required
                    className="clean-input"
                    placeholder="••••••••"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                  />
                </div>
                {loginError && (
                  <div className="p-2 rounded bg-danger-subtle text-danger x-small">{loginError}</div>
                )}
                <button type="submit" disabled={signingIn} className="btn-espresso justify-content-center">
                  {signingIn ? "Signing In..." : "Access Operations Desk"}
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <section className="section-pad bg-linen">
        <div className="container" style={{ maxWidth: "600px" }}>
          <div className="p-4 p-md-5 rounded border bg-paper text-center" style={{ borderColor: "var(--line)" }}>
            <AlertCircle size={28} className="text-danger mb-2" />
            <h3 className="font-serif text-ink mb-2">Staff Profile Not Found or Inactive</h3>
            <p className="small text-secondary-stone mb-4">
              Signed in as <strong>{session.user.email}</strong>, but no active{" "}
              <code>admin</code> or <code>receptionist</code> row was found in{" "}
              <code>public.profiles</code> for user ID <code>{session.user.id}</code>.
            </p>
            <button type="button" onClick={handleSignOut} className="btn-stone-outline">
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow={`${profile.role === "admin" ? "Owner / Admin" : "Receptionist"} Portal`}
        title="Mulberry Operations"
        highlight="Console."
        subtitle={`Signed in as ${profile.full_name} (${session.user.email}) · Live Realtime sync enabled.`}
      />

      <section className="section-pad bg-linen">
        <div className="container">
          {/* Top Bar */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className={`pill-tab ${activeTab === "bookings" ? "active" : ""}`}
                onClick={() => setActiveTab("bookings")}
              >
                <Calendar size={13} className="me-1" /> Bookings ({bookings.length})
              </button>
              <button
                type="button"
                className={`pill-tab ${activeTab === "notifications" ? "active" : ""}`}
                onClick={() => setActiveTab("notifications")}
              >
                <Bell size={13} className="me-1" /> Alerts{" "}
                {unreadCount > 0 && <span className="badge bg-danger ms-1">{unreadCount}</span>}
              </button>
              <button
                type="button"
                className={`pill-tab ${activeTab === "payments" ? "active" : ""}`}
                onClick={() => setActiveTab("payments")}
              >
                <CreditCard size={13} className="me-1" /> Payments ({payments.length})
              </button>
              {isAdmin && (
                <>
                  <button
                    type="button"
                    className={`pill-tab ${activeTab === "rooms" ? "active" : ""}`}
                    onClick={() => setActiveTab("rooms")}
                  >
                    <BedDouble size={13} className="me-1" /> Rooms ({physicalRooms.length})
                  </button>
                  <button
                    type="button"
                    className={`pill-tab ${activeTab === "attractions" ? "active" : ""}`}
                    onClick={() => setActiveTab("attractions")}
                  >
                    <Compass size={13} className="me-1" /> Attractions ({attractions.length})
                  </button>
                  <button
                    type="button"
                    className={`pill-tab ${activeTab === "reviews" ? "active" : ""}`}
                    onClick={() => setActiveTab("reviews")}
                  >
                    <Star size={13} className="me-1" /> Reviews ({reviews.length})
                  </button>
                  <button
                    type="button"
                    className={`pill-tab ${activeTab === "audit" ? "active" : ""}`}
                    onClick={() => setActiveTab("audit")}
                  >
                    <History size={13} className="me-1" /> Audit &amp; Newsletter
                  </button>
                </>
              )}
            </div>

            <div className="d-flex gap-2">
              <button
                type="button"
                onClick={fetchDashboardData}
                disabled={loadingData}
                className="btn-stone-outline py-2 px-3"
              >
                <RefreshCw size={14} /> Refresh
              </button>
              <button type="button" onClick={handleSignOut} className="btn-stone-outline py-2 px-3">
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          </div>

          {feedback.message && (
            <div
              className={`mb-4 p-3 rounded border d-flex justify-content-between align-items-center small ${
                feedback.type === "error"
                  ? "bg-danger-subtle text-danger border-danger-subtle"
                  : "bg-success-subtle text-success-emphasis border-success-subtle"
              }`}
              role="status"
            >
              <span className="d-inline-flex align-items-center gap-2">
                {feedback.type === "error" ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
                {feedback.message}
              </span>
              <button
                type="button"
                className="btn-close btn-sm"
                aria-label="Close alert"
                onClick={() => setFeedback({ type: "", message: "" })}
              ></button>
            </div>
          )}

          {/* BOOKINGS TAB */}
          {activeTab === "bookings" && (
            <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <div className="row g-2 mb-4 align-items-center">
                <div className="col-md-5">
                  <label htmlFor="admin-booking-search" className="visually-hidden">
                    Search reservations
                  </label>
                  <input
                    id="admin-booking-search"
                    type="text"
                    className="clean-input"
                    placeholder="Search reference, guest name, phone, email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="col-md-7 d-flex flex-wrap gap-2 justify-content-md-end">
                  {["All", "Pending Confirmation", "Confirmed", "Checked In", "Completed", "Cancelled"].map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        className={`pill-tab ${statusFilter === st ? "active" : ""}`}
                        onClick={() => setStatusFilter(st)}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              {physicalRooms.filter((r) => r.operational_status === "active").length === 0 && (
                <div className="p-3 mb-3 rounded bg-warning-subtle text-warning-emphasis x-small d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <span>
                    No active physical rooms exist yet in <code>public.rooms</code>.{" "}
                    {isAdmin
                      ? "Click Quick-Add Default Rooms or add room numbers in the Rooms tab (otherwise Confirm requires supabase_rooms_and_confirm_fix.sql)."
                      : "Ask the hotel Admin to add rooms in /admin before assigning room numbers."}
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-sm btn-dark text-nowrap"
                      onClick={handleQuickSeedRooms}
                    >
                      <Plus size={13} /> Quick-Add 10 Property Rooms
                    </button>
                  )}
                </div>
              )}

              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr className="x-small text-uppercase tracking-wide text-muted-stone">
                      <th>Reference &amp; Guest</th>
                      <th>Dates &amp; Room Type</th>
                      <th>Physical Room</th>
                      <th>Total &amp; Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-4 small text-muted-stone">
                          No reservations match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => {
                        const matchingRooms = physicalRooms.filter(
                          (r) =>
                            Number(r.room_type_id) === Number(b.room_type_id) &&
                            r.operational_status === "active"
                        );
                        return (
                          <tr key={b.id} className="small">
                            <td>
                              <div className="fw-semibold text-ink">{b.reference}</div>
                              <div className="text-ink">{b.guest_name}</div>
                              <div className="x-small text-muted-stone">
                                {b.phone} · {b.email}
                              </div>
                              {b.notes && (
                                <div className="x-small text-accent mt-1">Note: {b.notes}</div>
                              )}
                            </td>
                            <td>
                              <div className="fw-medium text-ink">{b.room_type_name}</div>
                              <div className="x-small text-secondary-stone">
                                {b.check_in} → {b.check_out} ({b.nights}n · {b.guests}g)
                              </div>
                              {Array.isArray(b.extras) && b.extras.length > 0 && (
                                <div className="x-small text-muted-stone">
                                  Services: {b.extras.join(", ")}
                                </div>
                              )}
                            </td>
                            <td style={{ minWidth: "155px" }}>
                              {!b.room_type_id ? (
                                <span className="x-small text-muted-stone">Services Only (No Room)</span>
                              ) : (
                                <select
                                  aria-label={`Assign room for booking ${b.reference}`}
                                  className="clean-select py-1 px-2 x-small"
                                  value={roomDrafts[b.id] || ""}
                                  disabled={b.status === "Completed" || b.status === "Cancelled"}
                                  onChange={(e) =>
                                    setRoomDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                                  }
                                >
                                  <option value="">-- Assign Room --</option>
                                  {matchingRooms.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      Room {r.room_number}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </td>
                            <td>
                              <div className="fw-semibold text-ink mb-1">
                                {formatPrice(b.estimated_total)}
                              </div>
                              <span
                                className={`badge border fw-normal ${
                                  STATUS_BADGE[b.status] || "bg-light text-dark"
                                }`}
                              >
                                {b.status}
                              </span>
                            </td>
                            <td className="text-end">
                              <div className="d-flex flex-wrap gap-1 justify-content-end">
                                {b.status === "Pending Confirmation" && (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-success"
                                      onClick={() => handleBookingTransition(b, "Confirmed")}
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-danger"
                                      onClick={() => handleBookingTransition(b, "Cancelled")}
                                    >
                                      Cancel
                                    </button>
                                  </>
                                )}
                                {b.status === "Confirmed" && (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-primary"
                                      onClick={() => handleBookingTransition(b, "Checked In")}
                                    >
                                      Check In
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-danger"
                                      onClick={() => handleBookingTransition(b, "Cancelled")}
                                    >
                                      Cancel
                                    </button>
                                  </>
                                )}
                                {b.status === "Checked In" && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-dark"
                                    onClick={() => handleBookingTransition(b, "Completed")}
                                  >
                                    Complete
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-secondary"
                                  title="Log Payment"
                                  onClick={() => {
                                    setPaymentModalBooking(b);
                                    setPaymentForm({
                                      amount: String(b.estimated_total),
                                      payment_method: "UPI",
                                      transaction_reference: "",
                                      status: "Paid",
                                    });
                                  }}
                                >
                                  <CreditCard size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-secondary"
                                  title="Download Folio PDF"
                                  onClick={() => {
                                    const pdf = generateBookingPdf(
                                      b,
                                      formatPrice(b.estimated_total)
                                    );
                                    pdf.download();
                                  }}
                                >
                                  <FileDown size={13} />
                                </button>
                                <a
                                  href={buildCustomerWhatsappUrl(
                                    b,
                                    formatPrice(b.estimated_total)
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-sm btn-outline-success"
                                  title="Message Guest on WhatsApp"
                                >
                                  <MessageCircle size={13} />
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === "notifications" && (
            <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <h4 className="font-serif text-ink mb-3">Reservation Notifications</h4>
              {notifications.length === 0 ? (
                <p className="small text-muted-stone mb-0">No reservation alerts yet.</p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded border d-flex justify-content-between align-items-center gap-3 ${
                        n.is_read ? "bg-linen" : "bg-white border-success"
                      }`}
                    >
                      <div>
                        <div className="small fw-semibold text-ink">{n.title}</div>
                        <div className="x-small text-secondary-stone">{n.message}</div>
                      </div>
                      {!n.is_read ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-success text-nowrap"
                          onClick={() => handleMarkNotificationRead(n.id)}
                        >
                          Mark Read
                        </button>
                      ) : (
                        <span className="x-small text-muted-stone">Read</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PAYMENTS TAB */}
          {activeTab === "payments" && (
            <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <h4 className="font-serif text-ink mb-3">Payment Ledger</h4>
              <div className="table-responsive">
                <table className="table align-middle mb-0 small">
                  <thead>
                    <tr className="x-small text-uppercase tracking-wide text-muted-stone">
                      <th>Booking ID</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Reference</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-4 text-muted-stone">
                          No payments recorded yet. Use the card button on a booking row to record a payment.
                        </td>
                      </tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id}>
                          <td>#{p.booking_id}</td>
                          <td className="fw-semibold">{formatPrice(p.amount)}</td>
                          <td>{p.payment_method}</td>
                          <td>{p.transaction_reference || "—"}</td>
                          <td>{p.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ROOMS INVENTORY TAB (ADMIN) */}
          {activeTab === "rooms" && isAdmin && (
            <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <h4 className="font-serif text-ink mb-3">Physical Room &amp; Bed Inventory</h4>
              <form onSubmit={handleAddPhysicalRoom} className="row g-2 mb-4 align-items-end">
                <div className="col-md-4">
                  <label className="clean-label">Room Type</label>
                  <select
                    className="clean-select"
                    value={newRoomForm.room_type_id}
                    onChange={(e) =>
                      setNewRoomForm((p) => ({ ...p, room_type_id: e.target.value }))
                    }
                  >
                    {roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id}>
                        {rt.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="clean-label">Room / Bed No.</label>
                  <input
                    type="text"
                    required
                    className="clean-input"
                    placeholder="e.g. 101 or BHK-1"
                    value={newRoomForm.room_number}
                    onChange={(e) =>
                      setNewRoomForm((p) => ({ ...p, room_number: e.target.value }))
                    }
                  />
                </div>
                <div className="col-md-3">
                  <label className="clean-label">Status</label>
                  <select
                    className="clean-select"
                    value={newRoomForm.operational_status}
                    onChange={(e) =>
                      setNewRoomForm((p) => ({ ...p, operational_status: e.target.value }))
                    }
                  >
                    <option value="active">active</option>
                    <option value="maintenance">maintenance</option>
                    <option value="inactive">inactive</option>
                  </select>
                </div>
                <div className="col-md-2">
                  <button type="submit" className="btn-espresso w-100 justify-content-center">
                    <Plus size={14} /> Add
                  </button>
                </div>
              </form>

              <div className="table-responsive">
                <table className="table align-middle mb-0 small">
                  <thead>
                    <tr className="x-small text-uppercase tracking-wide text-muted-stone">
                      <th>Room / Bed Number</th>
                      <th>Category</th>
                      <th>Operational Status</th>
                      <th className="text-end">Change Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {physicalRooms.map((r) => {
                      const rt = roomTypes.find((t) => Number(t.id) === Number(r.room_type_id));
                      return (
                        <tr key={r.id}>
                          <td className="fw-semibold text-ink">{r.room_number}</td>
                          <td>{rt?.name || `Type #${r.room_type_id}`}</td>
                          <td>{r.operational_status}</td>
                          <td className="text-end">
                            <div className="btn-group btn-group-sm">
                              {["active", "maintenance", "inactive"].map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={r.operational_status === st}
                                  className="btn btn-outline-secondary"
                                  onClick={() => handleToggleRoomStatus(r, st)}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* REVIEWS MODERATION (ADMIN) */}
          {activeTab === "reviews" && isAdmin && (
            <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <h4 className="font-serif text-ink mb-3">Guest Review Moderation</h4>
              {reviews.length === 0 ? (
                <p className="small text-muted-stone mb-0">No submitted reviews yet.</p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3 rounded border d-flex justify-content-between align-items-start gap-3"
                    >
                      <div>
                        <div className="small fw-semibold text-ink">
                          {rev.guest_name} · {rev.rating} / 5 ★
                        </div>
                        <p className="small text-secondary-stone mb-0">&ldquo;{rev.comment}&rdquo;</p>
                      </div>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          rev.is_approved ? "btn-success" : "btn-outline-secondary"
                        }`}
                        onClick={() => handleToggleReviewApproval(rev)}
                      >
                        {rev.is_approved ? "Approved (Public)" : "Approve Review"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ATTRACTIONS MANAGEMENT (ADMIN) */}
          {activeTab === "attractions" && isAdmin && (
            <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h4 className="font-serif text-ink mb-0">
                    {editingAttractionId ? "Edit Nearby Attraction" : "Nearby Attractions Management"}
                  </h4>
                  <span className="x-small text-muted-stone">
                    Stored distances &amp; driving durations are treated as road estimates from Mulberry Homestay.
                  </span>
                </div>
                {editingAttractionId && (
                  <button
                    type="button"
                    className="btn-stone-outline py-1 px-3 x-small"
                    onClick={resetAttractionForm}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveAttraction} className="row g-3 mb-4 pb-4 border-bottom" style={{ borderColor: "var(--line)" }}>
                <div className="col-md-4">
                  <label className="clean-label">Destination Name</label>
                  <input
                    type="text"
                    required
                    className="clean-input"
                    placeholder="e.g. Kainchi Dham"
                    value={attractionForm.name}
                    onChange={(e) => setAttractionForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="col-md-4">
                  <label className="clean-label">Category</label>
                  <input
                    type="text"
                    required
                    list="attraction-categories"
                    className="clean-input"
                    value={attractionForm.category}
                    onChange={(e) => setAttractionForm((p) => ({ ...p, category: e.target.value }))}
                  />
                  <datalist id="attraction-categories">
                    <option value="Spiritual & Heritage" />
                    <option value="Wildlife & Safari" />
                    <option value="Hill Station & Lakes" />
                    <option value="Waterfalls & Nature" />
                    <option value="Museum & History" />
                  </datalist>
                </div>
                <div className="col-6 col-md-2">
                  <label className="clean-label">Est. Distance (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    className="clean-input"
                    value={attractionForm.distance_km}
                    onChange={(e) =>
                      setAttractionForm((p) => ({ ...p, distance_km: e.target.value }))
                    }
                  />
                </div>
                <div className="col-6 col-md-2">
                  <label className="clean-label">Est. Minutes</label>
                  <input
                    type="number"
                    min="1"
                    required
                    className="clean-input"
                    value={attractionForm.duration_minutes}
                    onChange={(e) =>
                      setAttractionForm((p) => ({ ...p, duration_minutes: e.target.value }))
                    }
                  />
                </div>
                <div className="col-md-5">
                  <label className="clean-label">Destination Address</label>
                  <input
                    type="text"
                    required
                    className="clean-input"
                    placeholder="Full Google Maps verified address"
                    value={attractionForm.destination_address}
                    onChange={(e) =>
                      setAttractionForm((p) => ({ ...p, destination_address: e.target.value }))
                    }
                  />
                </div>
                <div className="col-md-3">
                  <label className="clean-label">Google Place ID (Optional)</label>
                  <input
                    type="text"
                    className="clean-input"
                    placeholder="ChIJ..."
                    value={attractionForm.google_place_id}
                    onChange={(e) =>
                      setAttractionForm((p) => ({ ...p, google_place_id: e.target.value }))
                    }
                  />
                </div>
                <div className="col-md-3">
                  <label className="clean-label">Image URL</label>
                  <input
                    type="text"
                    required
                    className="clean-input"
                    placeholder="https://... or /images/..."
                    value={attractionForm.image_url}
                    onChange={(e) =>
                      setAttractionForm((p) => ({ ...p, image_url: e.target.value }))
                    }
                  />
                </div>
                <div className="col-md-1">
                  <label className="clean-label">Order</label>
                  <input
                    type="number"
                    className="clean-input"
                    value={attractionForm.display_order}
                    onChange={(e) =>
                      setAttractionForm((p) => ({ ...p, display_order: e.target.value }))
                    }
                  />
                </div>
                <div className="col-md-9">
                  <label className="clean-label">Short Description</label>
                  <input
                    type="text"
                    required
                    className="clean-input"
                    value={attractionForm.description}
                    onChange={(e) =>
                      setAttractionForm((p) => ({ ...p, description: e.target.value }))
                    }
                  />
                </div>
                <div className="col-md-3 d-flex align-items-end gap-2">
                  <label className="d-inline-flex align-items-center gap-2 small mb-2 me-2">
                    <input
                      type="checkbox"
                      checked={attractionForm.is_active}
                      onChange={(e) =>
                        setAttractionForm((p) => ({ ...p, is_active: e.target.checked }))
                      }
                    />
                    Active
                  </label>
                  <button type="submit" className="btn-espresso flex-grow-1 justify-content-center">
                    <Plus size={14} /> {editingAttractionId ? "Update" : "Add Attraction"}
                  </button>
                </div>
              </form>

              <div className="table-responsive">
                <table className="table align-middle mb-0 small">
                  <thead>
                    <tr className="x-small text-uppercase tracking-wide text-muted-stone">
                      <th>Order</th>
                      <th>Attraction</th>
                      <th>Category</th>
                      <th>Est. Distance / Drive</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attractions.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center py-4 text-muted-stone">
                          No attractions found in Supabase yet. Run the attractions SQL migration to seed the 6 curated destinations.
                        </td>
                      </tr>
                    ) : (
                      attractions.map((item) => (
                        <tr key={item.id}>
                          <td>{item.display_order}</td>
                          <td>
                            <div className="fw-semibold text-ink">{item.name}</div>
                            <div className="x-small text-muted-stone">{item.destination_address}</div>
                          </td>
                          <td>{item.category}</td>
                          <td>
                            Est. {Number(item.distance_km).toFixed(1)} km · ~{item.duration_minutes} mins
                          </td>
                          <td>
                            <span
                              className={`badge border fw-normal ${
                                item.is_active
                                  ? "bg-success-subtle text-success-emphasis border-success-subtle"
                                  : "bg-secondary-subtle text-secondary-emphasis border-secondary-subtle"
                              }`}
                            >
                              {item.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="text-end">
                            <div className="d-inline-flex gap-1">
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary"
                                onClick={() => startEditAttraction(item)}
                                title="Edit Attraction"
                              >
                                <Pencil size={13} /> Edit
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${
                                  item.is_active ? "btn-outline-danger" : "btn-outline-success"
                                }`}
                                onClick={() => handleToggleAttractionActive(item)}
                              >
                                {item.is_active ? "Deactivate" : "Activate"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* AUDIT LOGS & NEWSLETTER (ADMIN) */}
          {activeTab === "audit" && isAdmin && (
            <div className="row g-4">
              <div className="col-lg-7">
                <div className="p-4 rounded border bg-paper h-100" style={{ borderColor: "var(--line)" }}>
                  <h5 className="font-serif text-ink mb-3">Booking Audit Trail</h5>
                  <div className="table-responsive">
                    <table className="table align-middle mb-0 x-small">
                      <thead>
                        <tr className="text-uppercase tracking-wide text-muted-stone">
                          <th>Record</th>
                          <th>Old</th>
                          <th>New</th>
                          <th>Timestamp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td>Booking #{log.record_id}</td>
                            <td>{JSON.stringify(log.old_data)}</td>
                            <td>{JSON.stringify(log.new_data)}</td>
                            <td>{new Date(log.created_at).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              <div className="col-lg-5">
                <div className="p-4 rounded border bg-paper h-100" style={{ borderColor: "var(--line)" }}>
                  <h5 className="font-serif text-ink mb-3 d-flex align-items-center gap-2">
                    <Mail size={16} /> Newsletter Subscribers ({subscribers.length})
                  </h5>
                  <ul className="list-unstyled mb-0 small d-flex flex-column gap-2">
                    {subscribers.map((s) => (
                      <li key={s.id} className="pb-2 border-bottom" style={{ borderColor: "var(--line)" }}>
                        <span className="text-ink fw-medium">{s.email}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* PAYMENT RECORDING MODAL */}
      {paymentModalBooking && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ background: "rgba(18, 22, 18, 0.72)", zIndex: 1080 }}
          onClick={() => setPaymentModalBooking(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setPaymentModalBooking(null);
          }}
        >
          <div
            className="p-4 rounded bg-paper border w-100"
            style={{ maxWidth: "440px" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="payment-modal-title" className="font-serif text-ink mb-1">Record Payment</h3>
            <p className="x-small text-muted-stone mb-3">
              {paymentModalBooking.reference} · {paymentModalBooking.guest_name}
            </p>
            <form onSubmit={handleSavePayment} className="d-flex flex-column gap-3">
              <div>
                <label htmlFor="admin-pay-amount" className="clean-label">Amount (INR)</label>
                <input
                  id="admin-pay-amount"
                  type="number"
                  step="0.01"
                  required
                  autoFocus
                  className="clean-input"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm((p) => ({ ...p, amount: e.target.value }))}
                />
              </div>
              <div className="row g-2">
                <div className="col-6">
                  <label htmlFor="admin-pay-method" className="clean-label">Method</label>
                  <select
                    id="admin-pay-method"
                    className="clean-select"
                    value={paymentForm.payment_method}
                    onChange={(e) =>
                      setPaymentForm((p) => ({ ...p, payment_method: e.target.value }))
                    }
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-6">
                  <label htmlFor="admin-pay-status" className="clean-label">Status</label>
                  <select
                    id="admin-pay-status"
                    className="clean-select"
                    value={paymentForm.status}
                    onChange={(e) => setPaymentForm((p) => ({ ...p, status: e.target.value }))}
                  >
                    {PAYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="admin-pay-ref" className="clean-label">Transaction Reference (Optional)</label>
                <input
                  id="admin-pay-ref"
                  type="text"
                  className="clean-input"
                  placeholder="UPI / UTR / Receipt no."
                  value={paymentForm.transaction_reference}
                  onChange={(e) =>
                    setPaymentForm((p) => ({ ...p, transaction_reference: e.target.value }))
                  }
                />
              </div>
              <div className="d-flex justify-content-end gap-2 mt-2">
                <button
                  type="button"
                  className="btn-stone-outline py-2 px-3"
                  onClick={() => setPaymentModalBooking(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-espresso py-2 px-3">
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
