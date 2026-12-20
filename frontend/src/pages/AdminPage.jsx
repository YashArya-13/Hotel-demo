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
  Receipt,
  Eye,
  Trash2,
  Settings,
  Lock,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../services/supabase";
import {
  INACTIVITY_LOCK_MS,
  readSessionNumber,
  readSessionBool,
  hasInactivityExpired,
  isRecentAuthValid,
  markStaffVerified,
  touchStaffActivity,
  lockStaffSessionStorage,
  clearStaffSecurityMarkers,
  STAFF_ACTIVITY_KEY,
  STAFF_LOCKED_KEY,
  STAFF_VERIFIED_KEY,
} from "../utils/adminSessionSecurity";
import { ROOM_TYPES_FALLBACK } from "../services/adminHelpers";
import {
  SERVICE_CATALOG,
  dispatchInvoicePdf,
  prepareWhatsappInvoiceShare,
  canSharePdfFile,
  sendFeedbackInvitationEmail,
  convertEnquiryToBooking,
} from "../services/hotelService";
import { generateInvoicePdf } from "../utils/invoicePdf";
import { calculateInvoiceSummary } from "../utils/billingCalculator";
import InvoicePreviewModal from "../components/InvoicePreviewModal";
import UnifiedBillingModal from "../components/UnifiedBillingModal";
import AdminGuestReviewsPanel from "../components/AdminGuestReviewsPanel";
import AdminEnquiriesPanel from "../components/AdminEnquiriesPanel";
import { useCurrency } from "../context/CurrencyContext";
import PageHeader from "../components/PageHeader";

const STATUS_BADGE = {
  "Pending Confirmation": "bg-warning-subtle text-warning-emphasis border-warning-subtle",
  Confirmed: "bg-success-subtle text-success-emphasis border-success-subtle",
  "Checked In": "bg-primary-subtle text-primary-emphasis border-primary-subtle",
  Completed: "bg-secondary-subtle text-secondary-emphasis border-secondary-subtle",
  Cancelled: "bg-danger-subtle text-danger border-danger-subtle",
};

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
  const [isLocked, setIsLocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [stepUpPrompt, setStepUpPrompt] = useState(null); // { label, onSuccess }
  const [stepUpPassword, setStepUpPassword] = useState("");
  const [stepUpError, setStepUpError] = useState("");
  const [stepUpVerifying, setStepUpVerifying] = useState(false);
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
  const [servicesCatalog, setServicesCatalog] = useState(SERVICE_CATALOG);
  const [invoices, setInvoices] = useState([]);
  const [billingSettings, setBillingSettings] = useState({
    is_gst_registered: false,
    gstin: "",
    default_supply_type: "intra_state",
  });
  const [billingModalBooking, setBillingModalBooking] = useState(null);
  const [billingBaselineJson, setBillingBaselineJson] = useState("");
  const [invoiceRevisions, setInvoiceRevisions] = useState([]);
  const [recordingPayment, setRecordingPayment] = useState(false);
  const [billingDraft, setBillingDraft] = useState({
    adults: 1,
    children: 0,
    billing_address: "",
    discount_amount: 0,
    supply_type: "intra_state",
    notes: "",
    adjustment_reason: "",
    extraItems: [],
  });
  const [customLineForm, setCustomLineForm] = useState({
    service_id: "",
    item_type: "service",
    description: "",
    quantity: 1,
    unit_rate_inclusive: "",
    gst_rate: 5,
    tax_treatment: "taxable",
  });
  const [generatingInvoice, setGeneratingInvoice] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [sendingInvoiceEmail, setSendingInvoiceEmail] = useState(false);
  const [sharingInvoiceWa, setSharingInvoiceWa] = useState(false);
  const [invoiceDeliveryFeedback, setInvoiceDeliveryFeedback] = useState(null);
  const [whatsappShareData, setWhatsappShareData] = useState(null);
  const [savingTaxSettings, setSavingTaxSettings] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [reviewModerationLogs, setReviewModerationLogs] = useState([]);
  const [feedbackInvitations, setFeedbackInvitations] = useState([]);
  const [reviewBusyId, setReviewBusyId] = useState(null);
  const [invitingBookingId, setInvitingBookingId] = useState(null);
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

  const clearSensitiveAdminState = useCallback(() => {
    setBookings([]);
    setEnquiries([]);
    setPhysicalRooms([]);
    setNotifications([]);
    setPayments([]);
    setInvoices([]);
    setReviews([]);
    setReviewModerationLogs([]);
    setFeedbackInvitations([]);
    setAuditLogs([]);
    setSubscribers([]);
    setAttractions([]);
    setRoomDrafts({});
    setBillingModalBooking(null);
    setBillingBaselineJson("");
    setPreviewInvoice(null);
    setInvoiceRevisions([]);
    setWhatsappShareData(null);
    setInvoiceDeliveryFeedback(null);
    setStepUpPrompt(null);
    setStepUpPassword("");
    setUnlockPassword("");
    setLoginForm((prev) => ({ ...prev, password: "" }));
    setProfile(null);
    setSession(null);
    setIsLocked(false);
    clearStaffSecurityMarkers();
  }, []);

  const verifyAndLoadProfile = useCallback(
    async (candidateSession) => {
      if (!supabase || !candidateSession) {
        clearSensitiveAdminState();
        return;
      }

      // Live verification against Supabase Auth server (do not trust cached storage alone)
      const { data: userData, error: userErr } = await supabase.auth.getUser();
      const verifiedUser = userData?.user;
      if (userErr || !verifiedUser) {
        await supabase.auth.signOut().catch(() => {});
        clearSensitiveAdminState();
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, role, is_active, created_at")
        .eq("id", verifiedUser.id)
        .maybeSingle();

      if (
        error ||
        !data ||
        !data.is_active ||
        !["admin", "receptionist"].includes(data.role)
      ) {
        setProfile(data || null);
        return;
      }

      setProfile(data);

      // Evaluate 10-minute inactivity lock on mount / restore (public navigation cannot refresh this timer)
      const lastAct = readSessionNumber(STAFF_ACTIVITY_KEY);
      const lockedFlag = readSessionBool(STAFF_LOCKED_KEY);
      const signInMs = verifiedUser.last_sign_in_at
        ? new Date(verifiedUser.last_sign_in_at).getTime()
        : 0;
      const effectiveActivityMs = lastAct || signInMs;

      if (lockedFlag || hasInactivityExpired(effectiveActivityMs)) {
        lockStaffSessionStorage();
        setIsLocked(true);
      } else {
        touchStaffActivity();
        setIsLocked(false);
      }
    },
    [clearSensitiveAdminState]
  );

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
      verifyAndLoadProfile(currentSession).finally(() => {
        if (mounted) setAuthLoading(false);
      });
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === "SIGNED_OUT" || !nextSession) {
        clearSensitiveAdminState();
        return;
      }
      setSession(nextSession);
      verifyAndLoadProfile(nextSession);
    });

    // Guard against browser Back/Forward Cache (BFCache) showing stale staff DOM after logout
    const handlePageShow = (e) => {
      if (e.persisted) {
        supabase.auth.getSession().then(({ data }) => {
          if (!data?.session) {
            clearSensitiveAdminState();
          } else {
            verifyAndLoadProfile(data.session);
          }
        });
      }
    };
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [verifyAndLoadProfile, clearSensitiveAdminState]);

  const fetchDashboardData = useCallback(async () => {
    if (!supabase || !isStaff) return;
    setLoadingData(true);
    try {
      const [
        bookingsRes,
        roomTypesRes,
        servicesRes,
        roomsRes,
        notificationsRes,
        paymentsRes,
        invoicesRes,
        billingSettingsRes,
        guestReviewsRes,
        moderationLogsRes,
        feedbackInvitesRes,
        revisionsRes,
        enquiriesRes,
      ] = await Promise.all([
        supabase
          .from("bookings")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("room_types")
          .select("id, name, price_per_night, max_guests, category, size, gst_rate, tax_treatment")
          .order("id", { ascending: true }),
        supabase
          .from("services")
          .select("id, name, detail, price, unit, per_person, gst_rate, tax_treatment")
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
        supabase
          .from("invoices")
          .select("*, items:invoice_items(*)")
          .order("issued_at", { ascending: false })
          .limit(150),
        supabase
          .from("billing_settings")
          .select("*")
          .eq("id", 1)
          .maybeSingle(),
        supabase
          .from("guest_reviews")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("review_moderation_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(300),
        supabase
          .from("feedback_invitations")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("invoice_revisions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(300),
        supabase
          .from("enquiries")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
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
      if (!servicesRes.error && Array.isArray(servicesRes.data) && servicesRes.data.length) {
        setServicesCatalog(servicesRes.data);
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
      if (!invoicesRes.error && Array.isArray(invoicesRes.data)) {
        setInvoices(invoicesRes.data.filter((inv) => !inv.is_superseded));
      }
      if (!billingSettingsRes.error && billingSettingsRes.data) {
        setBillingSettings(billingSettingsRes.data);
      }
      if (!guestReviewsRes.error && Array.isArray(guestReviewsRes.data)) {
        setReviews(guestReviewsRes.data);
      }
      if (!moderationLogsRes.error && Array.isArray(moderationLogsRes.data)) {
        setReviewModerationLogs(moderationLogsRes.data);
      }
      if (!feedbackInvitesRes.error && Array.isArray(feedbackInvitesRes.data)) {
        setFeedbackInvitations(feedbackInvitesRes.data);
      }
      if (!revisionsRes.error && Array.isArray(revisionsRes.data)) {
        setInvoiceRevisions(revisionsRes.data);
      }
      if (!enquiriesRes.error && Array.isArray(enquiriesRes.data)) {
        setEnquiries(enquiriesRes.data);
      }

      if (isAdmin) {
        const [logsRes, subsRes, attractionsRes] = await Promise.all([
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
    if (!isStaff || isLocked || !supabase) return;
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
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "guest_reviews" },
        () => fetchDashboardData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "invoices" },
        () => fetchDashboardData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "payments" },
        () => fetchDashboardData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "invoice_revisions" },
        () => fetchDashboardData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "enquiries" },
        () => fetchDashboardData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isStaff, isLocked, fetchDashboardData]);

  // Isolated 10-minute inactivity lock active ONLY while staff portal is mounted & unlocked
  useEffect(() => {
    if (!session || !isStaff || isLocked) return;

    const triggerLock = () => {
      lockStaffSessionStorage();
      setBillingModalBooking(null);
      setPreviewInvoice(null);
      setStepUpPrompt(null);
      setIsLocked(true);
    };

    const recordStaffInteraction = () => {
      if (document.visibilityState === "visible") {
        touchStaffActivity();
      }
    };

    const verifyNotExpired = () => {
      const lastAct = readSessionNumber(STAFF_ACTIVITY_KEY);
      if (readSessionBool(STAFF_LOCKED_KEY) || hasInactivityExpired(lastAct)) {
        triggerLock();
      }
    };

    const events = ["pointerdown", "keydown", "scroll", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, recordStaffInteraction, { passive: true }));
    window.addEventListener("focus", verifyNotExpired);
    document.addEventListener("visibilitychange", verifyNotExpired);

    const timer = window.setInterval(verifyNotExpired, 5000);
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, recordStaffInteraction));
      window.removeEventListener("focus", verifyNotExpired);
      document.removeEventListener("visibilitychange", verifyNotExpired);
      window.clearInterval(timer);
    };
  }, [session, isStaff, isLocked]);

  async function handleSignIn(e) {
    e.preventDefault();
    if (!supabase || signingIn) return;
    setLoginError("");
    setSigningIn(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginForm.email.trim(),
        password: loginForm.password,
      });
      if (error) throw error;
      markStaffVerified();
      setIsLocked(false);
      setLoginForm((prev) => ({ ...prev, password: "" }));
      if (data?.session) {
        setSession(data.session);
        await verifyAndLoadProfile(data.session);
      }
    } catch (err) {
      setLoginError(err.message || "Invalid staff credentials.");
    } finally {
      setSigningIn(false);
    }
  }

  async function handleUnlockPortal(e) {
    e.preventDefault();
    if (!supabase || !session?.user?.email || unlocking) return;
    setUnlockError("");
    setUnlocking(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password: unlockPassword,
      });
      if (error) throw error;
      markStaffVerified();
      setUnlockPassword("");
      setIsLocked(false);
      await fetchDashboardData();
    } catch (err) {
      setUnlockError(err?.message || "Incorrect password. Reauthentication failed.");
    } finally {
      setUnlocking(false);
    }
  }

  function requireRecentAuth(actionLabel, callback) {
    if (isRecentAuthValid(readSessionNumber(STAFF_VERIFIED_KEY))) {
      callback();
      return;
    }
    setStepUpError("");
    setStepUpPassword("");
    setStepUpPrompt({ label: actionLabel, onSuccess: callback });
  }

  async function handleConfirmStepUp(e) {
    e.preventDefault();
    if (!supabase || !session?.user?.email || stepUpVerifying || !stepUpPrompt) return;
    setStepUpError("");
    setStepUpVerifying(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password: stepUpPassword,
      });
      if (error) throw error;
      markStaffVerified();
      const pendingFn = stepUpPrompt.onSuccess;
      setStepUpPrompt(null);
      setStepUpPassword("");
      if (pendingFn) await pendingFn();
    } catch (err) {
      setStepUpError(err?.message || "Password verification failed.");
    } finally {
      setStepUpVerifying(false);
    }
  }

  async function handleSignOut() {
    clearSensitiveAdminState();
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/admin");
    }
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
    if (!supabase || !isStaff) return;

    const executeTransition = async () => {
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
    };

    if (nextStatus === "Cancelled") {
      requireRecentAuth(`Cancel booking ${booking.reference}`, executeTransition);
      return;
    }

    await executeTransition();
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

  async function handleRecordUnifiedPayment({
    bookingId,
    amount,
    payment_method,
    payment_type,
    transaction_reference,
  }) {
    if (!supabase || !isStaff || recordingPayment) return false;
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      showToast("error", "Enter a valid positive payment amount.");
      return false;
    }

    setRecordingPayment(true);
    setInvoiceDeliveryFeedback(null);
    try {
      const idempKey = `pay-${bookingId}-${Math.floor(Date.now() / 15000)}-${numericAmount}-${payment_method}`;
      const { data, error } = await supabase.rpc("record_booking_payment", {
        p_booking_id: bookingId,
        p_amount: numericAmount,
        p_payment_method: payment_method,
        p_payment_type: payment_type || "Final",
        p_transaction_reference: transaction_reference || "",
        p_idempotency_key: idempKey,
      });

      if (error && String(error.message || "").includes("Could not find the function")) {
        // Fallback if supabase_unified_billing_upgrade.sql hasn't been executed yet
        const insertPayload = {
          booking_id: bookingId,
          amount: numericAmount,
          payment_method,
          payment_type: payment_type || "Final",
          transaction_reference: transaction_reference || null,
          status: "Paid",
        };
        const retry = await supabase.from("payments").insert(insertPayload);
        if (retry.error) throw retry.error;
      } else if (error) {
        throw error;
      }

      const msg = `Payment of ${formatPrice(numericAmount)} (${payment_method}) recorded and invoice balance synced.`;
      setInvoiceDeliveryFeedback({ type: "success", message: msg });
      showToast("success", msg);
      await fetchDashboardData();
      if (data?.invoice) {
        const linkedBk = bookings.find((bk) => Number(bk.id) === Number(bookingId));
        setPreviewInvoice(null);
        setBillingModalBooking((prev) => prev || linkedBk || null);
      }
      return true;
    } catch (err) {
      const errMsg = err?.message || "Could not record payment.";
      setInvoiceDeliveryFeedback({ type: "error", message: "Payment blocked.", detail: errMsg });
      showToast("error", errMsg);
      return false;
    } finally {
      setRecordingPayment(false);
    }
  }

  function makeBillingSnapshotKey(draftObj) {
    return JSON.stringify({
      adults: Number(draftObj.adults) || 1,
      children: Number(draftObj.children) || 0,
      billing_address: String(draftObj.billing_address || "").trim(),
      discount_amount: Number(draftObj.discount_amount) || 0,
      supply_type: draftObj.supply_type || "intra_state",
      notes: String(draftObj.notes || "").trim(),
      extraItems: (draftObj.extraItems || []).map((ex) => ({
        service_id: ex.service_id || "",
        item_type: ex.item_type || "service",
        description: ex.description || "",
        quantity: Number(ex.quantity) || 1,
        unit_rate_inclusive: Number(ex.unit_rate_inclusive) || 0,
      })),
    });
  }

  function openBillingModalForBooking(booking) {
    const existingInv = invoices.find(
      (i) => Number(i.booking_id) === Number(booking.id) && !i.is_superseded
    );

    let initialExtras = [];
    if (existingInv && Array.isArray(existingInv.items)) {
      initialExtras = existingInv.items
        .filter((it) => it.item_type !== "accommodation")
        .map((it) => ({
          uid: `db-${it.id || Math.random().toString(36).slice(2, 7)}`,
          service_id: "",
          item_type: it.item_type || "service",
          description: it.description,
          quantity: Number(it.quantity) || 1,
          unit_rate_inclusive: Number(it.unit_rate_inclusive) || 0,
          gst_rate: Number(it.gst_rate ?? 5),
          tax_treatment: it.tax_treatment || "taxable",
        }));
    } else if (Array.isArray(booking.extras)) {
      for (const extraLabel of booking.extras) {
        const matched = servicesCatalog.find(
          (s) => s.name === extraLabel || String(extraLabel).startsWith(s.name)
        );
        if (matched) {
          const isPerPerson = Boolean(matched.per_person ?? matched.perPerson);
          initialExtras.push({
            uid: `${matched.id}-${Math.random().toString(36).slice(2, 6)}`,
            service_id: matched.id,
            item_type: "service",
            description: matched.name,
            quantity: isPerPerson ? Number(booking.guests) || 1 : 1,
            unit_rate_inclusive: Number(matched.price),
            gst_rate: Number(matched.gst_rate ?? 18),
            tax_treatment: matched.tax_treatment || "taxable",
          });
        }
      }
    }

    const nextDraft = {
      adults: Number(existingInv?.adults ?? booking.adults) || Number(booking.guests) || 1,
      children: Number(existingInv?.children ?? booking.children) || 0,
      billing_address: existingInv?.billing_address ?? booking.billing_address ?? "",
      discount_amount: Number(existingInv?.discount_amount ?? booking.discount_amount) || 0,
      supply_type: existingInv?.supply_type || billingSettings.default_supply_type || "intra_state",
      notes: existingInv?.notes || "",
      adjustment_reason: "",
      extraItems: initialExtras,
    };

    setBillingModalBooking(booking);
    setBillingDraft(nextDraft);
    setBillingBaselineJson(existingInv ? makeBillingSnapshotKey(nextDraft) : "");
    setInvoiceDeliveryFeedback(null);
    setWhatsappShareData(null);
    setCustomLineForm({
      service_id: "",
      item_type: "service",
      description: "",
      quantity: 1,
      unit_rate_inclusive: "",
      gst_rate: 5,
      tax_treatment: "taxable",
    });
  }

  function handleAddBillingLineItem() {
    const desc = customLineForm.description.trim();
    const rate = Number(customLineForm.unit_rate_inclusive);
    const qty = Math.max(1, Number(customLineForm.quantity) || 1);
    if (!desc || isNaN(rate) || rate < 0) {
      showToast("error", "Enter a valid service description and GST-inclusive rate.");
      return;
    }

    setBillingDraft((prev) => ({
      ...prev,
      extraItems: [
        ...prev.extraItems,
        {
          uid: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          service_id: customLineForm.service_id || "",
          item_type: customLineForm.item_type,
          description: desc,
          quantity: qty,
          unit_rate_inclusive: rate,
          gst_rate: Number(customLineForm.gst_rate) || 0,
          tax_treatment: customLineForm.tax_treatment,
        },
      ],
    }));

    setCustomLineForm({
      service_id: "",
      item_type: "service",
      description: "",
      quantity: 1,
      unit_rate_inclusive: "",
      gst_rate: 5,
      tax_treatment: "taxable",
    });
  }

  function buildDraftSummaryForBooking(booking) {
    if (!booking) return null;
    const roomType = roomTypes.find((r) => Number(r.id) === Number(booking.room_type_id));
    const items = [];
    if (booking.room_type_id && Number(booking.room_total) > 0) {
      items.push({
        itemType: "accommodation",
        description: `${booking.room_type_name} (${booking.nights} ${
          Number(booking.nights) === 1 ? "Night" : "Nights"
        })`,
        quantity: Number(booking.nights) || 1,
        unitRateInclusive: Number(booking.price_per_night) || 0,
        gstRate: Number(roomType?.gst_rate ?? 5),
        taxTreatment: roomType?.tax_treatment || "taxable",
      });
    }
    for (const ex of billingDraft.extraItems) {
      items.push({
        itemType: ex.item_type,
        description: ex.description,
        quantity: Number(ex.quantity) || 1,
        unitRateInclusive: Number(ex.unit_rate_inclusive) || 0,
        gstRate: Number(ex.gst_rate) || 0,
        taxTreatment: ex.tax_treatment || "taxable",
      });
    }
    const bookingPayments = payments.filter((p) => Number(p.booking_id) === Number(booking.id));
    return calculateInvoiceSummary({
      items,
      invoiceDiscount: Number(billingDraft.discount_amount) || 0,
      isGstRegistered: Boolean(billingSettings.is_gst_registered),
      gstin: billingSettings.gstin || "",
      supplyType: billingDraft.supply_type,
      payments: bookingPayments,
    });
  }

  async function handleGenerateInvoice() {
    if (!billingModalBooking) return;
    const booking = billingModalBooking;
    const previewSummary = buildDraftSummaryForBooking(booking);
    if (!previewSummary || previewSummary.items.length === 0) {
      showToast("error", "Add at least one accommodation or service line item to generate an invoice.");
      return;
    }

    setGeneratingInvoice(true);
    try {
      const assignedRoom = physicalRooms.find((r) => Number(r.id) === Number(booking.room_id));
      let finalizedInvoice = null;

      if (supabase) {
        const rpcExtra = billingDraft.extraItems.map((ex) => ({
          item_type: ex.item_type,
          service_id: ex.service_id || "",
          description: ex.description,
          quantity: Number(ex.quantity) || 1,
          unit_rate_inclusive: Number(ex.unit_rate_inclusive) || 0,
          gst_rate: Number(ex.gst_rate) || 0,
          tax_treatment: ex.tax_treatment || "taxable",
        }));

        let { data, error } = await supabase.rpc("generate_booking_invoice", {
          p_booking_id: booking.id,
          p_extra_items: rpcExtra,
          p_discount_amount: Number(billingDraft.discount_amount) || 0,
          p_supply_type: billingDraft.supply_type || "intra_state",
          p_billing_address: billingDraft.billing_address.trim(),
          p_adults: Number(billingDraft.adults) || 1,
          p_children: Number(billingDraft.children) || 0,
          p_notes: billingDraft.notes.trim(),
          p_adjustment_reason: String(billingDraft.adjustment_reason || "").trim(),
        });

        // Graceful compatibility if 8-arg legacy RPC signature is still deployed
        if (error && String(error.message || "").includes("p_adjustment_reason")) {
          const retry = await supabase.rpc("generate_booking_invoice", {
            p_booking_id: booking.id,
            p_extra_items: rpcExtra,
            p_discount_amount: Number(billingDraft.discount_amount) || 0,
            p_supply_type: billingDraft.supply_type || "intra_state",
            p_billing_address: billingDraft.billing_address.trim(),
            p_adults: Number(billingDraft.adults) || 1,
            p_children: Number(billingDraft.children) || 0,
            p_notes: billingDraft.notes.trim(),
          });
          data = retry.data;
          error = retry.error;
        }

        if (!error && data) {
          finalizedInvoice = {
            ...data,
            booking_reference: booking.reference,
          };
          setBillingBaselineJson(makeBillingSnapshotKey(billingDraft));
          const msg = `Authoritative invoice ${data.invoice_number} (Rev ${data.revision_number || 1}) saved.`;
          setInvoiceDeliveryFeedback({ type: "success", message: msg });
          showToast("success", msg);
          await fetchDashboardData();
        } else if (error && !String(error.message || "").includes("Could not find the function")) {
          throw error;
        }
      }

      if (!finalizedInvoice) {
        showToast(
          "error",
          "Run supabase_unified_billing_upgrade.sql in Supabase SQL Editor to persist authoritative invoices."
        );
        return;
      }
    } catch (err) {
      setInvoiceDeliveryFeedback({
        type: "error",
        message: "Could not finalize invoice.",
        detail: err.message,
      });
      showToast("error", err.message || "Failed to generate invoice.");
    } finally {
      setGeneratingInvoice(false);
    }
  }

  async function handleEmailInvoice(inv) {
    if (sendingInvoiceEmail || sharingInvoiceWa) return;
    setSendingInvoiceEmail(true);
    setInvoiceDeliveryFeedback(null);

    try {
      const pdf = generateInvoicePdf(inv);
      const idempotencyKey = `email-${inv.id || inv.invoice_number}-${Math.floor(Date.now() / 5000)}`;
      const res = await dispatchInvoicePdf({
        invoice: inv,
        invoiceId: inv.id,
        pdfBase64: pdf.base64,
        idempotencyKey,
      });

      if (res.sent) {
        const msg = `Invoice submitted via ${res.provider || "SMTP"} for ${res.recipient || inv.guest_email} (accepted by SMTP relay).`;
        const detail = [
          res.accepted?.length ? `Accepted: ${res.accepted.join(", ")}` : null,
          res.messageId ? `SMTP Message ID: ${res.messageId}` : null,
          `Attachment: ${res.filename || pdf.filename}`,
          "Note: SMTP relay accepted the message; inbox vs. spam placement depends on recipient filtering.",
        ]
          .filter(Boolean)
          .join(" · ");
        setInvoiceDeliveryFeedback({ type: "success", message: msg, detail });
        showToast("success", msg);
        await fetchDashboardData();
      } else {
        const errMsg = res.error || "Email delivery failed on the server.";
        setInvoiceDeliveryFeedback({
          type: "error",
          message: `Email delivery failed for ${inv.invoice_number}.`,
          detail: errMsg,
        });
        showToast("error", `Email failed: ${errMsg}`);
      }
    } catch (err) {
      const errMsg = err?.message || "Unexpected error emailing invoice.";
      setInvoiceDeliveryFeedback({
        type: "error",
        message: "Email delivery failed.",
        detail: errMsg,
      });
      showToast("error", errMsg);
    } finally {
      setSendingInvoiceEmail(false);
    }
  }

  async function handleShareInvoiceWhatsapp(inv) {
    if (sharingInvoiceWa || sendingInvoiceEmail) return;
    setSharingInvoiceWa(true);
    setInvoiceDeliveryFeedback(null);
    setWhatsappShareData(null);

    try {
      if (!previewInvoice || Number(previewInvoice.id) !== Number(inv.id)) {
        setPreviewInvoice(inv);
      }

      const pdf = generateInvoicePdf(inv);
      const nativeFileSupported = canSharePdfFile(pdf.file);
      const idempotencyKey = `wa-${inv.id || inv.invoice_number}-${Math.floor(Date.now() / 5000)}`;

      const res = await prepareWhatsappInvoiceShare({
        invoice: inv,
        invoiceId: inv.id,
        pdfBase64: pdf.base64,
        idempotencyKey,
        useWhatsappCloud: true,
      });

      if (!res?.ok) {
        const errMsg = res?.error || "Could not prepare secure WhatsApp invoice share.";
        setInvoiceDeliveryFeedback({
          type: "error",
          message: "WhatsApp share preparation failed.",
          detail: errMsg,
        });
        showToast("error", errMsg);
        return;
      }

      const sharePayload = {
        ...res,
        canNativeShare: nativeFileSupported,
      };
      setWhatsappShareData(sharePayload);

      if (res.cloudDelivery?.sent) {
        const msg = `PDF invoice sent automatically via WhatsApp Business API to +${res.normalizedPhone}.`;
        setInvoiceDeliveryFeedback({
          type: "success",
          message: msg,
          detail: res.cloudDelivery.messageId ? `WhatsApp Message ID: ${res.cloudDelivery.messageId}` : "",
        });
        showToast("success", msg);
        await fetchDashboardData();
        return;
      }

      let sharedNatively = false;
      if (nativeFileSupported) {
        try {
          await navigator.share({
            title: `Mulberry Homestays Invoice ${res.invoiceNumber}`,
            text: res.whatsappMessage,
            files: [pdf.file],
          });
          sharedNatively = true;
          const msg = `Opened native share menu with ${pdf.filename} for +${res.normalizedPhone}.`;
          setInvoiceDeliveryFeedback({ type: "success", message: msg });
          showToast("success", msg);
        } catch (shareErr) {
          if (shareErr?.name === "AbortError") {
            setInvoiceDeliveryFeedback({
              type: "info",
              message: "Native share sheet closed. Use the options below to share PDF or open WhatsApp link.",
            });
          }
        }
      }

      if (!sharedNatively) {
        const msg = `Secure 15-minute PDF link prepared for guest +${res.normalizedPhone}.`;
        setInvoiceDeliveryFeedback({
          type: "success",
          message: msg,
          detail: nativeFileSupported
            ? "Tap 'Share Actual PDF (Choose WhatsApp)' below to send the PDF file directly."
            : "Choose 'Open WhatsApp with Secure PDF Link' or 'Download PDF' to attach in WhatsApp Desktop.",
        });
        showToast("success", msg);
      }

      await fetchDashboardData();
    } catch (err) {
      const errMsg = err?.message || "Unexpected error preparing WhatsApp invoice share.";
      setInvoiceDeliveryFeedback({
        type: "error",
        message: "WhatsApp share failed.",
        detail: errMsg,
      });
      showToast("error", errMsg);
    } finally {
      setSharingInvoiceWa(false);
    }
  }

  async function handleSaveTaxSettings(e) {
    e.preventDefault();
    if (!supabase || !isAdmin) return;
    const cleanGstin = String(billingSettings.gstin || "").trim().toUpperCase();
    if (billingSettings.is_gst_registered && !cleanGstin) {
      showToast("error", "Enter your verified GSTIN before enabling GST-registered invoices.");
      return;
    }
    requireRecentAuth("Update Business GST Registration & Tax Settings", async () => {
      setSavingTaxSettings(true);
      try {
        const { error } = await supabase
          .from("billing_settings")
          .update({
            is_gst_registered: Boolean(billingSettings.is_gst_registered),
            gstin: cleanGstin,
            default_supply_type: billingSettings.default_supply_type || "intra_state",
            updated_at: new Date().toISOString(),
          })
          .eq("id", 1);
        if (error) throw error;
        showToast("success", "Billing & GST registration settings updated.");
        await fetchDashboardData();
      } catch (err) {
        showToast("error", err.message || "Could not update billing settings.");
      } finally {
        setSavingTaxSettings(false);
      }
    });
  }

  async function handleUpdateItemTaxRate(table, id, gstRate, taxTreatment) {
    if (!supabase || !isAdmin) return;
    requireRecentAuth("Update Item GST Tax Rate", async () => {
      const { error } = await supabase
        .from(table)
        .update({
          gst_rate: Number(gstRate) || 0,
          tax_treatment: taxTreatment || "taxable",
        })
        .eq("id", id);
      if (error) {
        showToast("error", error.message);
      } else {
        showToast("success", "Updated configurable GST rate.");
        fetchDashboardData();
      }
    });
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

  async function logReviewModerationAction({
    reviewId,
    action,
    previousStatus,
    newStatus,
    reason = "",
    managementResponse = "",
  }) {
    if (!supabase || !reviewId) return;
    await supabase.from("review_moderation_logs").insert({
      review_id: reviewId,
      action,
      previous_status: previousStatus || "",
      new_status: newStatus || "",
      reason,
      management_response: managementResponse,
      acted_by: session?.user?.id || null,
      actor_email: session?.user?.email || "",
    });
  }

  async function handleApproveGuestReview(rev) {
    if (!supabase || !isStaff) return;
    if (!rev.publication_consent) {
      showToast("error", "Cannot publish feedback without explicit guest publication consent.");
      return;
    }
    setReviewBusyId(rev.id);
    try {
      const { error } = await supabase
        .from("guest_reviews")
        .update({ status: "approved", moderation_reason: "" })
        .eq("id", rev.id);
      if (error) throw error;
      await logReviewModerationAction({
        reviewId: rev.id,
        action: "approved",
        previousStatus: rev.status,
        newStatus: "approved",
      });
      showToast("success", `Approved and published review by ${rev.display_name}.`);
      await fetchDashboardData();
    } catch (err) {
      showToast("error", err.message || "Could not approve review.");
    } finally {
      setReviewBusyId(null);
    }
  }

  async function handleRejectGuestReview(rev, reason) {
    if (!supabase || !isStaff) return;
    setReviewBusyId(rev.id);
    try {
      const { error } = await supabase
        .from("guest_reviews")
        .update({ status: "rejected", is_featured: false, moderation_reason: reason })
        .eq("id", rev.id);
      if (error) throw error;
      await logReviewModerationAction({
        reviewId: rev.id,
        action: "rejected",
        previousStatus: rev.status,
        newStatus: "rejected",
        reason,
      });
      showToast("success", `Review by ${rev.guest_name} marked rejected.`);
      await fetchDashboardData();
    } catch (err) {
      showToast("error", err.message || "Could not reject review.");
    } finally {
      setReviewBusyId(null);
    }
  }

  async function handleHideGuestReview(rev, reason = "") {
    if (!supabase || !isStaff) return;
    setReviewBusyId(rev.id);
    try {
      const { error } = await supabase
        .from("guest_reviews")
        .update({ status: "hidden", is_featured: false, moderation_reason: reason })
        .eq("id", rev.id);
      if (error) throw error;
      await logReviewModerationAction({
        reviewId: rev.id,
        action: "hidden",
        previousStatus: rev.status,
        newStatus: "hidden",
        reason,
      });
      showToast("success", `Hidden review by ${rev.display_name} from public view.`);
      await fetchDashboardData();
    } catch (err) {
      showToast("error", err.message || "Could not hide review.");
    } finally {
      setReviewBusyId(null);
    }
  }

  async function handleRestoreGuestReview(rev) {
    if (!supabase || !isStaff) return;
    const nextStatus = rev.publication_consent ? "approved" : "pending";
    setReviewBusyId(rev.id);
    try {
      const { error } = await supabase
        .from("guest_reviews")
        .update({ status: nextStatus, moderation_reason: "" })
        .eq("id", rev.id);
      if (error) throw error;
      await logReviewModerationAction({
        reviewId: rev.id,
        action: "restored",
        previousStatus: rev.status,
        newStatus: nextStatus,
      });
      showToast("success", `Restored review by ${rev.display_name} to ${nextStatus}.`);
      await fetchDashboardData();
    } catch (err) {
      showToast("error", err.message || "Could not restore review.");
    } finally {
      setReviewBusyId(null);
    }
  }

  async function handleToggleFeatureGuestReview(rev) {
    if (!supabase || !isStaff || rev.status !== "approved") return;
    const nextFeatured = !rev.is_featured;
    setReviewBusyId(rev.id);
    try {
      const { error } = await supabase
        .from("guest_reviews")
        .update({ is_featured: nextFeatured })
        .eq("id", rev.id);
      if (error) throw error;
      await logReviewModerationAction({
        reviewId: rev.id,
        action: nextFeatured ? "featured" : "unfeatured",
        previousStatus: rev.status,
        newStatus: rev.status,
      });
      showToast("success", nextFeatured ? "Featured on homepage." : "Removed from featured.");
      await fetchDashboardData();
    } catch (err) {
      showToast("error", err.message || "Could not toggle featured flag.");
    } finally {
      setReviewBusyId(null);
    }
  }

  async function handleSaveReviewResponse(rev, responseText) {
    if (!supabase || !isStaff) return;
    setReviewBusyId(rev.id);
    try {
      const { error } = await supabase
        .from("guest_reviews")
        .update({ management_response: responseText })
        .eq("id", rev.id);
      if (error) throw error;
      await logReviewModerationAction({
        reviewId: rev.id,
        action: "responded",
        previousStatus: rev.status,
        newStatus: rev.status,
        managementResponse: responseText,
      });
      showToast("success", `Management response saved for ${rev.display_name}.`);
      await fetchDashboardData();
    } catch (err) {
      showToast("error", err.message || "Could not save response.");
    } finally {
      setReviewBusyId(null);
    }
  }

  async function handleDeleteGuestReviewPermanent(rev) {
    if (!supabase || !isAdmin) return;
    requireRecentAuth(`Permanently delete review by ${rev.guest_name}`, async () => {
      setReviewBusyId(rev.id);
      try {
        const { error } = await supabase
          .from("guest_reviews")
          .delete()
          .eq("id", rev.id);
        if (error) throw error;
        showToast("success", `Permanently deleted review from ${rev.guest_name}.`);
        await fetchDashboardData();
      } catch (err) {
        showToast("error", err.message || "Only administrators can permanently delete reviews.");
      } finally {
        setReviewBusyId(null);
      }
    });
  }

  async function handleSendFeedbackInvitation(booking) {
    if (invitingBookingId || booking.status !== "Completed") return;
    setInvitingBookingId(booking.id);
    try {
      const res = await sendFeedbackInvitationEmail(booking.id);
      if (res.sent) {
        showToast(
          "success",
          `Feedback invitation submitted via ${res.provider} for ${res.recipient} (Message ID: ${res.messageId || "OK"}).`
        );
        await fetchDashboardData();
      } else {
        showToast("error", res.error || "Could not send feedback invitation.");
      }
    } finally {
      setInvitingBookingId(null);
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
                    placeholder="mulberryhomestay33@gmail.com"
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
            <h3 className="font-serif text-ink mb-2">Access Denied — Unauthorized Account</h3>
            <p className="small text-secondary-stone mb-4">
              Signed in as <strong>{session.user.email}</strong>, but no active{" "}
              <code>admin</code> or <code>receptionist</code> role is authorized for this account.
            </p>
            <button type="button" onClick={handleSignOut} className="btn-stone-outline">
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (isLocked) {
    return (
      <div>
        <PageHeader
          eyebrow="Session Security Lock"
          title="Staff Portal"
          highlight="Locked."
          subtitle={`Automatically locked after ${Math.round(INACTIVITY_LOCK_MS / 60000)} minutes of inactivity to protect guest records.`}
        />
        <section className="section-pad bg-linen">
          <div className="container" style={{ maxWidth: "460px" }}>
            <div className="p-4 p-md-5 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <div className="d-flex align-items-center gap-2 mb-3 text-accent">
                <Lock size={19} />
                <span className="x-small fw-semibold text-uppercase tracking-wide">
                  Reauthentication Required
                </span>
              </div>
              <p className="small text-secondary-stone mb-3">
                Confirm your password for <strong>{session.user.email}</strong> to resume operations.
              </p>
              <form onSubmit={handleUnlockPortal} className="d-flex flex-column gap-3">
                <div>
                  <label htmlFor="admin-unlock-password" className="clean-label">Password</label>
                  <input
                    id="admin-unlock-password"
                    type="password"
                    required
                    autoFocus
                    disabled={unlocking}
                    className="clean-input"
                    placeholder="Enter staff password"
                    value={unlockPassword}
                    onChange={(e) => setUnlockPassword(e.target.value)}
                  />
                </div>
                {unlockError && (
                  <div className="p-2 rounded bg-danger-subtle text-danger x-small">{unlockError}</div>
                )}
                <div className="d-flex flex-wrap gap-2">
                  <button type="submit" disabled={unlocking} className="btn-espresso flex-grow-1 justify-content-center">
                    {unlocking ? "Verifying..." : "Unlock Staff Portal"}
                  </button>
                  <button type="button" onClick={handleSignOut} className="btn-stone-outline">
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow={`${profile.role === "admin" ? "Owner / Admin" : "Receptionist"} Portal`}
        title="Mulberry Operations"
        highlight="Console."
        subtitle={`Signed in as ${profile.full_name} (${session.user.email}) · Live Realtime sync · Auto-locks after 10 min idle.`}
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
                className={`pill-tab ${activeTab === "enquiries" ? "active" : ""}`}
                onClick={() => setActiveTab("enquiries")}
              >
                <Mail size={13} className="me-1" /> Enquiries{" "}
                {enquiries.filter((e) => e.status === "Pending").length > 0 && (
                  <span className="badge bg-warning text-dark ms-1">
                    {enquiries.filter((e) => e.status === "Pending").length}
                  </span>
                )}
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
              <button
                type="button"
                className={`pill-tab ${activeTab === "invoices" ? "active" : ""}`}
                onClick={() => setActiveTab("invoices")}
              >
                <Receipt size={13} className="me-1" /> Invoices ({invoices.length})
              </button>
              <button
                type="button"
                className={`pill-tab ${activeTab === "reviews" ? "active" : ""}`}
                onClick={() => setActiveTab("reviews")}
              >
                <Star size={13} className="me-1" /> Guest Reviews ({reviews.length})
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
                    className={`pill-tab ${activeTab === "audit" ? "active" : ""}`}
                    onClick={() => setActiveTab("audit")}
                  >
                    <History size={13} className="me-1" /> Audit &amp; Newsletter
                  </button>
                </>
              )}
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                onClick={fetchDashboardData}
                disabled={loadingData}
                className="btn-stone-outline py-2 px-3"
              >
                <RefreshCw size={14} /> Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  lockStaffSessionStorage();
                  setBillingModalBooking(null);
                  setPreviewInvoice(null);
                  setStepUpPrompt(null);
                  setIsLocked(true);
                }}
                className="btn-stone-outline py-2 px-3"
                title="Lock staff portal immediately"
              >
                <Lock size={14} /> Lock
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
                                {b.status === "Completed" && (() => {
                                  const existingInv = feedbackInvitations.find(
                                    (fi) => Number(fi.booking_id) === Number(b.id)
                                  );
                                  const alreadySent = existingInv && existingInv.status !== "failed";
                                  return (
                                    <button
                                      type="button"
                                      disabled={alreadySent || invitingBookingId === b.id}
                                      className={`btn btn-sm ${alreadySent ? "btn-outline-success" : "btn-outline-primary"}`}
                                      title={
                                        alreadySent
                                          ? `Feedback invitation ${existingInv.status}`
                                          : "Send checkout feedback invitation email"
                                      }
                                      onClick={() => handleSendFeedbackInvitation(b)}
                                    >
                                      <Star size={12} />{" "}
                                      {invitingBookingId === b.id
                                        ? "Sending..."
                                        : alreadySent
                                        ? "Invited ✓"
                                        : "Send Review Invite"}
                                    </button>
                                  );
                                })()}
                                <button
                                  type="button"
                                  className="btn btn-sm btn-dark d-inline-flex align-items-center gap-1"
                                  title="Open unified billing, payments & invoice delivery"
                                  onClick={() => openBillingModalForBooking(b)}
                                >
                                  <Receipt size={13} /> Manage Bill
                                </button>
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
                          No payments recorded yet. Click <strong>Manage Bill</strong> on any booking row to record a payment.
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

          {/* GUEST REVIEWS MODERATION TAB (ADMIN & RECEPTIONIST) */}
          {activeTab === "reviews" && (
            <AdminGuestReviewsPanel
              reviews={reviews}
              moderationLogs={reviewModerationLogs}
              bookings={bookings}
              isAdmin={isAdmin}
              onApprove={handleApproveGuestReview}
              onReject={handleRejectGuestReview}
              onHide={handleHideGuestReview}
              onRestore={handleRestoreGuestReview}
              onToggleFeature={handleToggleFeatureGuestReview}
              onSaveResponse={handleSaveReviewResponse}
              onDeletePermanent={handleDeleteGuestReviewPermanent}
              busyId={reviewBusyId}
            />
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

          {/* INVOICES & TAX SETTINGS TAB */}
          {activeTab === "invoices" && (
            <div className="d-flex flex-column gap-4">
              <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
                <h4 className="font-serif text-ink mb-3">Issued Invoices &amp; Billing Receipts</h4>
                <div className="table-responsive">
                  <table className="table align-middle mb-0 small">
                    <thead>
                      <tr className="x-small text-uppercase tracking-wide text-muted-stone">
                        <th>Invoice No.</th>
                        <th>Guest &amp; Stay</th>
                        <th>Type</th>
                        <th>Grand Total</th>
                        <th>Received / Balance</th>
                        <th>Status</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="text-center py-4 text-muted-stone">
                            No finalized invoices stored yet. Click <strong>Manage Bill</strong> on any booking row to issue an authoritative A4 invoice.
                          </td>
                        </tr>
                      ) : (
                        invoices.map((inv) => {
                          const linkedBooking = bookings.find((bk) => Number(bk.id) === Number(inv.booking_id));
                          const enriched = {
                            ...inv,
                            booking_reference: linkedBooking?.reference || `#${inv.booking_id}`,
                          };
                          return (
                            <tr key={inv.id}>
                              <td className="fw-semibold text-ink">{inv.invoice_number}</td>
                              <td>
                                <div>{inv.guest_name}</div>
                                <div className="x-small text-muted-stone">
                                  {inv.room_type_name} · {inv.check_in}
                                </div>
                              </td>
                              <td>
                                <span className="badge bg-light text-dark border fw-normal">
                                  {inv.document_type === "TAX_INVOICE" ? "Tax Invoice" : "Billing Receipt"}
                                </span>
                              </td>
                              <td className="fw-semibold">{formatPrice(inv.grand_total)}</td>
                              <td>
                                <div className="x-small text-success-emphasis">
                                  Paid: {formatPrice(inv.amount_received)}
                                </div>
                                <div className="x-small text-danger">
                                  Due: {formatPrice(inv.outstanding_balance)}
                                </div>
                              </td>
                              <td>
                                <div>{inv.payment_status}</div>
                                {inv.last_email_status === "sent" && (
                                  <div className="x-small text-success-emphasis" title={inv.last_email_message_id || ""}>
                                    Emailed ✓
                                  </div>
                                )}
                                {inv.last_email_status === "failed" && (
                                  <div className="x-small text-danger" title={inv.last_email_error || ""}>
                                    Email Failed
                                  </div>
                                )}
                                {inv.last_whatsapp_status === "sent" && (
                                  <div className="x-small text-success-emphasis">WhatsApp API ✓</div>
                                )}
                              </td>
                              <td className="text-end">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-dark d-inline-flex align-items-center gap-1"
                                  onClick={() => {
                                    if (linkedBooking) {
                                      openBillingModalForBooking(linkedBooking);
                                    } else {
                                      setInvoiceDeliveryFeedback(null);
                                      setWhatsappShareData(null);
                                      setPreviewInvoice(enriched);
                                    }
                                  }}
                                >
                                  <Receipt size={13} />
                                  {linkedBooking ? "Manage Bill" : "Preview"}
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {isAdmin && (
                <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
                  <h5 className="font-serif text-ink mb-2 d-flex align-items-center gap-2">
                    <Settings size={16} /> Business GST Registration &amp; Configurable Tax Rates (Admin)
                  </h5>
                  <p className="x-small text-muted-stone mb-3">
                    By default, Mulberry Homestays issues clean non-GST Billing Receipts without displaying or collecting GST. Enable GST only with your verified GSTIN.
                  </p>
                  <form onSubmit={handleSaveTaxSettings} className="row g-3 align-items-end mb-4 pb-3 border-bottom" style={{ borderColor: "var(--line)" }}>
                    <div className="col-md-3">
                      <label htmlFor="admin-gst-registered" className="d-inline-flex align-items-center gap-2 small">
                        <input
                          id="admin-gst-registered"
                          type="checkbox"
                          checked={Boolean(billingSettings.is_gst_registered)}
                          onChange={(e) =>
                            setBillingSettings((p) => ({ ...p, is_gst_registered: e.target.checked }))
                          }
                        />
                        GST Registered Property
                      </label>
                    </div>
                    <div className="col-md-4">
                      <label htmlFor="admin-gstin" className="clean-label">Verified GSTIN (Optional)</label>
                      <input
                        id="admin-gstin"
                        type="text"
                        maxLength={15}
                        className="clean-input"
                        placeholder="Leave blank if non-GST"
                        value={billingSettings.gstin || ""}
                        onChange={(e) =>
                          setBillingSettings((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))
                        }
                      />
                    </div>
                    <div className="col-md-3">
                      <label htmlFor="admin-supply-type" className="clean-label">Default Supply</label>
                      <select
                        id="admin-supply-type"
                        className="clean-select"
                        value={billingSettings.default_supply_type || "intra_state"}
                        onChange={(e) =>
                          setBillingSettings((p) => ({ ...p, default_supply_type: e.target.value }))
                        }
                      >
                        <option value="intra_state">Intra-State (CGST + SGST)</option>
                        <option value="inter_state">Inter-State (IGST)</option>
                      </select>
                    </div>
                    <div className="col-md-2">
                      <button type="submit" disabled={savingTaxSettings} className="btn-espresso w-100">
                        {savingTaxSettings ? "Saving..." : "Save"}
                      </button>
                    </div>
                  </form>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <div className="x-small fw-semibold text-uppercase tracking-wide text-muted-stone mb-2">
                        Room Tariffs GST Rates (Inclusive)
                      </div>
                      {roomTypes.map((rt) => (
                        <div key={rt.id} className="d-flex justify-content-between align-items-center py-1 border-bottom x-small" style={{ borderColor: "var(--line)" }}>
                          <span>{rt.name}</span>
                          <div className="d-flex gap-1">
                            <select
                              aria-label={`Tax treatment for ${rt.name}`}
                              className="clean-select py-0 px-1 x-small"
                              value={rt.tax_treatment || "taxable"}
                              onChange={(e) =>
                                handleUpdateItemTaxRate("room_types", rt.id, rt.gst_rate ?? 5, e.target.value)
                              }
                            >
                              <option value="taxable">Taxable</option>
                              <option value="exempt">Exempt</option>
                              <option value="non_taxable">Non-Taxable</option>
                            </select>
                            <select
                              aria-label={`GST rate for ${rt.name}`}
                              className="clean-select py-0 px-1 x-small"
                              value={Number(rt.gst_rate ?? 5)}
                              onChange={(e) =>
                                handleUpdateItemTaxRate("room_types", rt.id, e.target.value, rt.tax_treatment || "taxable")
                              }
                            >
                              <option value={0}>0%</option>
                              <option value={5}>5%</option>
                              <option value={12}>12%</option>
                              <option value={18}>18%</option>
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="col-md-6">
                      <div className="x-small fw-semibold text-uppercase tracking-wide text-muted-stone mb-2">
                        Services GST Rates (Inclusive)
                      </div>
                      {servicesCatalog.map((sv) => (
                        <div key={sv.id} className="d-flex justify-content-between align-items-center py-1 border-bottom x-small" style={{ borderColor: "var(--line)" }}>
                          <span>{sv.name}</span>
                          <div className="d-flex gap-1">
                            <select
                              aria-label={`Tax treatment for ${sv.name}`}
                              className="clean-select py-0 px-1 x-small"
                              value={sv.tax_treatment || "taxable"}
                              onChange={(e) =>
                                handleUpdateItemTaxRate("services", sv.id, sv.gst_rate ?? 18, e.target.value)
                              }
                            >
                              <option value="taxable">Taxable</option>
                              <option value="exempt">Exempt</option>
                              <option value="non_taxable">Non-Taxable</option>
                            </select>
                            <select
                              aria-label={`GST rate for ${sv.name}`}
                              className="clean-select py-0 px-1 x-small"
                              value={Number(sv.gst_rate ?? 18)}
                              onChange={(e) =>
                                handleUpdateItemTaxRate("services", sv.id, e.target.value, sv.tax_treatment || "taxable")
                              }
                            >
                              <option value={0}>0%</option>
                              <option value={5}>5%</option>
                              <option value={12}>12%</option>
                              <option value={18}>18%</option>
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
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

          {/* ENQUIRIES TAB */}
          {activeTab === "enquiries" && (
            <AdminEnquiriesPanel
              enquiries={enquiries}
              roomTypes={roomTypes}
              physicalRooms={physicalRooms}
              servicesCatalog={servicesCatalog}
              bookings={bookings}
              onUpdateStatus={async (enqId, nextStatus) => {
                if (!supabase || !isStaff) return;
                const { error } = await supabase
                  .from("enquiries")
                  .update({ status: nextStatus, handled_by: session?.user?.id || null })
                  .eq("id", enqId);
                if (error) {
                  showToast("error", error.message || "Unable to update enquiry status.");
                  return;
                }
                showToast("success", `Enquiry marked as ${nextStatus}.`);
                fetchDashboardData();
              }}
              onConvertEnquiry={async (params) => {
                const convertedBooking = await convertEnquiryToBooking(params);
                showToast(
                  "success",
                  `Converted enquiry into Reservation ${convertedBooking.reference}. Click Manage Bill anytime to issue invoice.`
                );
                await fetchDashboardData();
                setActiveTab("bookings");
              }}
              onOpenManageBill={(bk) => openBillingModalForBooking(bk)}
            />
          )}
        </div>
      </section>

      {/* UNIFIED BILLING, PAYMENTS & INVOICE DELIVERY MODAL */}
      {billingModalBooking && (() => {
        const currentInv = invoices.find(
          (i) => Number(i.booking_id) === Number(billingModalBooking.id) && !i.is_superseded
        );
        const enrichedInv = currentInv
          ? { ...currentInv, booking_reference: billingModalBooking.reference }
          : null;
        const assignedRoom = physicalRooms.find(
          (r) => Number(r.id) === Number(billingModalBooking.room_id)
        );
        const isDirty =
          !enrichedInv || billingBaselineJson !== makeBillingSnapshotKey(billingDraft);

        return (
          <UnifiedBillingModal
            booking={billingModalBooking}
            activeInvoice={enrichedInv}
            draftSummary={buildDraftSummaryForBooking(billingModalBooking)}
            billingDraft={billingDraft}
            setBillingDraft={setBillingDraft}
            customLineForm={customLineForm}
            setCustomLineForm={setCustomLineForm}
            servicesCatalog={servicesCatalog}
            bookingPayments={payments.filter(
              (p) => Number(p.booking_id) === Number(billingModalBooking.id)
            )}
            bookingRevisions={invoiceRevisions.filter(
              (r) => Number(r.booking_id) === Number(billingModalBooking.id)
            )}
            assignedRoomNumber={assignedRoom?.room_number || ""}
            isAdmin={isAdmin}
            isDirty={isDirty}
            savingInvoice={generatingInvoice}
            recordingPayment={recordingPayment}
            sendingEmail={sendingInvoiceEmail}
            sharingWhatsapp={sharingInvoiceWa}
            deliveryFeedback={invoiceDeliveryFeedback}
            whatsappShare={whatsappShareData}
            onClearDeliveryFeedback={() => setInvoiceDeliveryFeedback(null)}
            onAddLineItem={handleAddBillingLineItem}
            onSaveInvoice={handleGenerateInvoice}
            onRecordPayment={handleRecordUnifiedPayment}
            onSendEmail={handleEmailInvoice}
            onShareWhatsapp={handleShareInvoiceWhatsapp}
            onClose={() => {
              setBillingModalBooking(null);
              setInvoiceDeliveryFeedback(null);
              setWhatsappShareData(null);
            }}
          />
        );
      })()}

      {/* INVOICE PREVIEW & DELIVERY MODAL */}
      <InvoicePreviewModal
        invoice={previewInvoice}
        onClose={() => {
          setPreviewInvoice(null);
          setInvoiceDeliveryFeedback(null);
          setWhatsappShareData(null);
        }}
        onSendEmail={handleEmailInvoice}
        onShareWhatsapp={handleShareInvoiceWhatsapp}
        sendingEmail={sendingInvoiceEmail}
        sharingWhatsapp={sharingInvoiceWa}
        deliveryFeedback={invoiceDeliveryFeedback}
        whatsappShare={whatsappShareData}
        onClearDeliveryFeedback={() => setInvoiceDeliveryFeedback(null)}
      />

      {/* STEP-UP REAUTHENTICATION MODAL FOR SENSITIVE OPERATIONS */}
      {stepUpPrompt && (
        <div className="modal-overlay" onClick={() => setStepUpPrompt(null)}>
          <div
            className="modal-surface p-4"
            style={{ maxWidth: "440px" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="stepup-auth-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center gap-2 text-accent mb-2">
              <Lock size={18} />
              <span className="x-small fw-semibold text-uppercase tracking-wide">
                Recent Authentication Required
              </span>
            </div>
            <h5 id="stepup-auth-title" className="font-serif text-ink mb-2">
              Confirm Password to Proceed
            </h5>
            <p className="small text-secondary-stone mb-3">
              Sensitive action: <strong>{stepUpPrompt.label}</strong>. Enter your password for{" "}
              <strong>{session?.user?.email}</strong> to authorize.
            </p>
            <form onSubmit={handleConfirmStepUp} className="d-flex flex-column gap-3">
              <div>
                <label htmlFor="stepup-password-input" className="clean-label">Password</label>
                <input
                  id="stepup-password-input"
                  type="password"
                  required
                  autoFocus
                  disabled={stepUpVerifying}
                  className="clean-input"
                  placeholder="Enter staff password"
                  value={stepUpPassword}
                  onChange={(e) => setStepUpPassword(e.target.value)}
                />
              </div>
              {stepUpError && (
                <div className="p-2 rounded bg-danger-subtle text-danger x-small">{stepUpError}</div>
              )}
              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  disabled={stepUpVerifying}
                  className="btn-stone-outline py-1 px-3"
                  onClick={() => setStepUpPrompt(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={stepUpVerifying}
                  className="btn-espresso py-1 px-4"
                >
                  {stepUpVerifying ? "Verifying..." : "Verify & Continue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
