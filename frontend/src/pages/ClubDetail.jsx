import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { clubsAPI, eventsAPI, extractErrorMessage, noticesAPI } from "../services/api";
import Navbar from "../components/Navbar";
import LoadingState from "../components/LoadingState";
import PartnerClubsSection from "../components/PartnerClubsSection";
import ClubLogo from "../components/ClubLogo";
import InterestPicker from "../components/InterestPicker";
import ImageUploadField from "../components/ImageUploadField";
import ReportModal from "../components/ReportModal";
import ConfirmDialog from "../components/ConfirmDialog";
import Toast from "../components/Toast";
import { getClubTheme } from "../utils/clubCategory";
import { bannerStyle } from "../utils/banner";
import { interestIcon } from "../utils/interestIcons";
import HandIcon from "../components/HandIcon";
import { WHITE_TILE, textOnly } from "../utils/iconTile";

const LOGO_MAX_BYTES = 2 * 1024 * 1024;
const COVER_MAX_BYTES = 5 * 1024 * 1024;

// Editable profile fields; the logo has its own upload endpoint
function toEditForm(clubData) {
  return {
    description: clubData?.description || "",
    contact_email: clubData?.contact_email || "",
    interests: (clubData?.interests || []).map((i) => i.id),
  };
}

/** Icon for a club, from its category (same as Explore Clubs). */
const getClubIcon = (club) => (club ? getClubTheme(club).icon : "groups");

/** Category label for a club (same as Explore Clubs). */
const getCategoryLabel = (club) => (club ? getClubTheme(club).category : "Campus Society");

// "About this club": lead sentence + the rest, and an icon per interest (walkthrough screen 7)
const splitLead = (text = "") => {
  const t = text.trim();
  const m = t.match(/^.+?[.!?](?=\s|$)/);
  return m ? [m[0], t.slice(m[0].length).trim()] : [t, ""];
};

// Notice Board timeline: date block and "2 weeks ago" (walkthrough screen 7)
const noticeDay = (iso) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", day: "numeric" }).format(new Date(iso));
const noticeMonth = (iso) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", month: "short" }).format(new Date(iso));
function timeAgo(iso) {
  const seconds = Math.round((new Date(iso) - new Date()) / 1000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const steps = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return "just now";
}
const isLongNotice = (body = "") => body.length > 220 || body.split("\n").length > 3;

// "Upcoming events" on the club page (walkthrough screen 7)
const eventDay = (iso) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", weekday: "short", month: "short", day: "numeric" }).format(new Date(iso));
const eventTime = (iso) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/**
 * Format ISO timestamps to Asia/Dhaka (+06:00 BST) date string.
 * Example: "Nov 4, 2026 • 05:30 PM BST"
 */
function formatDhakaTimestamp(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return "";

  const datePart = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);

  const timePart = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return `${datePart} • ${timePart} BST`;
}

/**
 * Return audience badge visual metadata based on backend Notice.Audience values.
 */
function getAudienceBadge(audience, department) {
  switch (audience) {
    case "public":
      return {
        label: "Public",
        icon: "public",
        containerClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
      };
    case "followers":
      return {
        label: "Followers",
        icon: "visibility",
        containerClass: "bg-blue-50 text-blue-800 border-blue-200",
      };
    case "members":
      return {
        label: "Club Members",
        icon: "groups",
        containerClass: "bg-purple-50 text-purple-800 border-purple-200",
      };
    case "department":
      return {
        label: department ? `Department: ${department}` : "Department",
        icon: "school",
        containerClass: "bg-amber-50 text-amber-800 border-amber-200",
      };
    default:
      return {
        label: audience ? audience.charAt(0).toUpperCase() + audience.slice(1) : "Notice",
        icon: "campaign",
        containerClass: "bg-surface-lavender text-primary border-primary/20",
      };
  }
}

/**
 * Skeleton loading cards for notice board.
 */
function NoticeSkeletons() {
  return (
    <div className="flex flex-col gap-4">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="p-5 rounded-2xl bg-canvas-base/50 border border-border-subtle/80 flex flex-col gap-3 animate-pulse"
        >
          <div className="flex items-center justify-between">
            <div className="w-24 h-5 rounded-full bg-surface-lavender/80" />
            <div className="w-28 h-4 rounded bg-surface-lavender/60" />
          </div>
          <div className="w-3/4 h-5 rounded bg-surface-lavender/80" />
          <div className="space-y-2 pt-1">
            <div className="w-full h-3.5 rounded bg-surface-lavender/50" />
            <div className="w-5/6 h-3.5 rounded bg-surface-lavender/50" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ClubDetail() {
  const { slug } = useParams();
  const { user, isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [club, setClub] = useState(null);
  const [membershipStatus, setMembershipStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [followLoading, setFollowLoading] = useState(false);
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Operator Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null); // "unfollow" | "leave" | "withdraw" (walkthrough screen 13)
  const [upcomingEvents, setUpcomingEvents] = useState(null); // null = loading
  const [expandedNotices, setExpandedNotices] = useState(() => new Set()); // "Read more"

  // The club's next 3 published events (happening now first, then the soonest)
  useEffect(() => {
    let active = true;
    setUpcomingEvents(null);
    eventsAPI
      .getAll({ club: slug, upcoming: "true", page_size: 20 })
      .then((res) => {
        if (!active) return;
        const now = new Date();
        const rank = (e) => (new Date(e.starts_at) <= now ? 0 : 1);
        const open = (res.data?.results || []).filter((e) => e.status === "published");
        setUpcomingEvents(
          open.sort((a, b) => rank(a) - rank(b) || new Date(a.starts_at) - new Date(b.starts_at)).slice(0, 3)
        );
      })
      .catch(() => active && setUpcomingEvents([]));
    return () => {
      active = false;
    };
  }, [slug]);
  const [editFormData, setEditFormData] = useState(toEditForm(null));
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Notice Board State
  const [notices, setNotices] = useState([]);
  const [noticesLoading, setNoticesLoading] = useState(true);
  const [noticesError, setNoticesError] = useState("");
  const [noticesPage, setNoticesPage] = useState(1);
  const [noticesTotalCount, setNoticesTotalCount] = useState(0);
  const [hasMoreNotices, setHasMoreNotices] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [highlightedNoticeId, setHighlightedNoticeId] = useState(null);

  const noticeReqGenRef = useRef(0);

  const currentIdentity =
    isAuthenticated && user
      ? `${user.id ?? user.email ?? "auth"}:${user.role ?? "user"}`
      : "anonymous";

  const identityRef = useRef(currentIdentity);
  identityRef.current = currentIdentity;

  const targetNoticeId =
    location.state?.noticeId ||
    new URLSearchParams(location.search).get("notice") ||
    new URLSearchParams(location.search).get("notice_id");

  const fetchClubData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(`/api/clubs/${slug}/`);
      const clubData = response.data;
      setClub(clubData);
      setEditFormData(toEditForm(clubData));

      if (isAuthenticated && user?.role === "student") {
        try {
          const memRes = await api.get(`/api/clubs/${slug}/membership/`);
          setMembershipStatus(memRes.data?.status || null);
        } catch {
          setMembershipStatus(clubData.my_membership || null);
        }
      }
    } catch (err) {
      setError(
        err.response?.status === 404
          ? "This club doesn't exist or has been removed."
          : extractErrorMessage(err, "Failed to load club profile.")
      );
    } finally {
      setLoading(false);
    }
  }, [slug, isAuthenticated, user]);

  useEffect(() => {
    fetchClubData();
  }, [fetchClubData]);

  // Fetch Notices for the current club (audience visibility handled by backend)
  const fetchNotices = useCallback(
    async (pageNumber = 1, isLoadMore = false) => {
      if (!slug) return;
      const currentGen = ++noticeReqGenRef.current;
      const requestIdentity = currentIdentity;
      const requestSlug = slug;

      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setNoticesLoading(true);
        setNoticesError("");
      }

      try {
        const response = await noticesAPI.getAll({
          club: slug,
          page: pageNumber,
          page_size: 5,
        });

        if (
          currentGen !== noticeReqGenRef.current ||
          requestSlug !== slug ||
          requestIdentity !== identityRef.current
        ) {
          return;
        }

        const data = response.data;
        const newResults = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
          ? data.results
          : [];
        const count = typeof data?.count === "number" ? data.count : newResults.length;
        const hasNext = Boolean(data?.next);

        // If targetNoticeId is specified on initial load and not present in page 1,
        // attempt to fetch the specific notice so it can be highlighted, strictly verifying club ownership
        if (targetNoticeId && !isLoadMore && !newResults.some((n) => n.id === targetNoticeId)) {
          try {
            const singleNoticeRes = await noticesAPI.getById(targetNoticeId);

            // Verify the request still belongs to the active generation, slug, and authenticated identity
            if (
              currentGen === noticeReqGenRef.current &&
              requestSlug === slug &&
              requestIdentity === identityRef.current
            ) {
              const noticeData = singleNoticeRes.data;
              const noticeClub = noticeData?.club;
              const noticeClubSlug =
                typeof noticeClub === "object" ? noticeClub?.slug : noticeClub;

              // Strictly verify that the notice belongs to the currently displayed club
              if (noticeData && noticeClubSlug && noticeClubSlug === slug) {
                newResults.unshift(noticeData);
              }
            }
          } catch {
            // Notice is deleted, inaccessible, outside audience permissions, or mismatched; ignore gracefully
          }
        }

        if (
          currentGen !== noticeReqGenRef.current ||
          requestSlug !== slug ||
          requestIdentity !== identityRef.current
        ) {
          return;
        }

        if (isLoadMore) {
          setNotices((prev) => {
            const existingIds = new Set(prev.map((n) => n.id));
            const filteredNew = newResults.filter((n) => !existingIds.has(n.id));
            return [...prev, ...filteredNew];
          });
        } else {
          setNotices(newResults);
        }

        setNoticesPage(pageNumber);
        setNoticesTotalCount(count);
        setHasMoreNotices(hasNext);
      } catch (err) {
        if (
          currentGen !== noticeReqGenRef.current ||
          requestSlug !== slug ||
          requestIdentity !== identityRef.current
        ) {
          return;
        }
        const errorMsg = extractErrorMessage(err, "Failed to load club announcements.");
        if (isLoadMore) {
          setFeedback({ type: "error", text: errorMsg });
        } else {
          setNoticesError(errorMsg);
        }
      } finally {
        if (
          currentGen === noticeReqGenRef.current &&
          requestSlug === slug &&
          requestIdentity === identityRef.current
        ) {
          setNoticesLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [slug, targetNoticeId, currentIdentity]
  );

  // Load next page of notices without duplicating entries
  const handleLoadMore = () => {
    if (loadingMore || !hasMoreNotices) return;
    fetchNotices(noticesPage + 1, true);
  };

  // Reset notice state on club slug change
  useEffect(() => {
    setNotices([]);
    setNoticesPage(1);
    setNoticesTotalCount(0);
    setHasMoreNotices(false);
    setNoticesError("");
    setHighlightedNoticeId(null);
  }, [slug]);

  // Initial and reactive fetch of notices on mount, club change, auth change, follow, or membership updates
  useEffect(() => {
    fetchNotices(1, false);
  }, [fetchNotices, isAuthenticated, user, club?.is_following, membershipStatus]);

  // Scroll to and highlight notice card if arriving from notifications or query param
  useEffect(() => {
    if (!targetNoticeId || noticesLoading) return;
    const match = notices.find((n) => n.id === targetNoticeId);
    if (match) {
      // Club ownership verification before highlighting:
      const noticeClub = match.club;
      const noticeClubSlug = typeof noticeClub === "object" ? noticeClub?.slug : noticeClub;
      if (noticeClubSlug && noticeClubSlug !== slug) {
        return;
      }

      setHighlightedNoticeId(targetNoticeId);
      const timer = setTimeout(() => {
        const el = document.getElementById(`notice-${targetNoticeId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [targetNoticeId, noticesLoading, notices, slug]);

  // Handle Follow / Unfollow Toggle
  const handleFollowToggle = async () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: `/clubs/${slug}` } } });
      return;
    }

    if (user?.role === "club_operator") {
      setFeedback({
        type: "info",
        text: "Club operators cannot follow societies. Please log in with a Student account.",
      });
      return;
    }

    if (club.is_following) {
      setConfirmAction("unfollow");
      return;
    }

    setFollowLoading(true);
    try {
      const res = await api.post(`/api/clubs/${slug}/follow/`);
      const count = res.data?.follower_count ?? (club.follower_count || 0) + 1;
      setClub((prev) => ({
        ...prev,
        is_following: true,
        follower_count: count,
      }));
      setFeedback({ type: "success", title: `You're following ${club.name}`, text: "You'll get its updates and follower notices.", image: club.logo });
    } catch (err) {
      setFeedback({
        type: "error",
        text: extractErrorMessage(err, "Failed to update follow status."),
      });
    } finally {
      setFollowLoading(false);
    }
  };

  // Unfollow after "Are you sure?" (walkthrough screen 13)
  const doUnfollow = async () => {
    setFollowLoading(true);
    try {
      await api.delete(`/api/clubs/${slug}/follow/`);
      setClub((prev) => ({
        ...prev,
        is_following: false,
        follower_count: Math.max(0, (prev.follower_count || 1) - 1),
      }));
      setFeedback({ type: "info", title: `Unfollowed ${club.name}`, text: "You won't get its updates any more.", image: club.logo });
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err, "Failed to update follow status.") });
    } finally {
      setFollowLoading(false);
      setConfirmAction(null);
    }
  };

  // Handle Membership Application Request
  const handleRequestMembership = async () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: `/clubs/${slug}` } } });
      return;
    }

    if (user?.role !== "student") {
      setFeedback({
        type: "info",
        text: "Only verified JnU students can apply for club membership.",
      });
      return;
    }

    setMembershipLoading(true);
    try {
      const res = await api.post(`/api/clubs/${slug}/membership/`);
      setMembershipStatus(res.data?.status || "pending");
      setFeedback({ type: "success", title: "Request sent", text: `${club.name} will review it.`, image: club.logo });
    } catch (err) {
      setFeedback({
        type: "error",
        text: extractErrorMessage(err, "Failed to submit membership request."),
      });
    } finally {
      setMembershipLoading(false);
    }
  };

  // Handle Cancel / Leave Membership
  const handleCancelMembership = () => {
    setConfirmAction(membershipStatus === "approved" ? "leave" : "withdraw");
  };

  const doCancelMembership = async () => {
    const wasMember = membershipStatus === "approved";
    setMembershipLoading(true);
    try {
      await api.delete(`/api/clubs/${slug}/membership/`);
      setMembershipStatus("left");
      setFeedback(
        wasMember
          ? { type: "info", title: `You left ${club.name}`, text: "You can ask to join again at any time.", image: club.logo }
          : { type: "info", title: "Request withdrawn", text: `Your request to join ${club.name} was cancelled.`, image: club.logo }
      );
    } catch (err) {
      setFeedback({
        type: "error",
        text: extractErrorMessage(err, "Failed to cancel membership."),
      });
    } finally {
      setMembershipLoading(false);
      setConfirmAction(null);
    }
  };

  // Handle Operator Profile Update
  const handleOperatorSave = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    setEditError("");

    try {
      const payload = {
        description: editFormData.description.trim(),
        contact_email: editFormData.contact_email.trim(),
        interests: editFormData.interests,
      };
      const res = await clubsAPI.update(slug, payload);
      setClub(res.data);
      setEditFormData(toEditForm(res.data));
      setIsEditing(false);
      setFeedback({
        type: "success",
        text: "Club profile updated successfully!",
      });
    } catch (err) {
      setEditError(extractErrorMessage(err, "Failed to update profile."));
    } finally {
      setEditLoading(false);
    }
  };

  // Logo changes save immediately (separate endpoint), independent of "Save Changes"
  const handleLogoUpload = async (file) => {
    const res = await clubsAPI.uploadLogo(slug, file);
    setClub(res.data);
    setFeedback({ type: "success", text: "Club logo updated." });
    refreshUser().catch(() => {});
  };

  const handleLogoRemove = async () => {
    await clubsAPI.deleteLogo(slug);
    setClub((prev) => (prev ? { ...prev, logo: null } : prev));
    setFeedback({ type: "info", text: "Club logo removed." });
    refreshUser().catch(() => {});
  };

  // Cover photo: also saved immediately (PUT/DELETE /api/clubs/:slug/cover/)
  const handleCoverUpload = async (file) => {
    const res = await clubsAPI.uploadCover(slug, file);
    setClub(res.data);
    setFeedback({ type: "success", text: "Cover photo updated." });
  };

  const handleCoverRemove = async () => {
    await clubsAPI.deleteCover(slug);
    setClub((prev) => (prev ? { ...prev, cover: null } : prev));
    setFeedback({ type: "info", text: "Cover photo removed." });
  };

  const handleCancelEdit = () => {
    setEditFormData(toEditForm(club));
    setEditError("");
    setIsEditing(false);
  };

  const isOperatorOfThisClub =
    user?.role === "club_operator" && Boolean(club?.slug) && user?.club?.slug === club.slug;

  // Unsaved edits (walkthrough screen 20): a note by Save, a check on Cancel, and a browser warning on leaving
  const [discardOpen, setDiscardOpen] = useState(false);
  const editDirty =
    isEditing && Boolean(club) && JSON.stringify(editFormData) !== JSON.stringify(toEditForm(club));
  useEffect(() => {
    if (!editDirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [editDirty]);

  // "Edit profile" on the operator dashboard opens this page straight in edit mode (walkthrough screen 19)
  const openEditFromLink = Boolean(location.state?.edit);
  useEffect(() => {
    if (openEditFromLink && isOperatorOfThisClub) setIsEditing(true);
  }, [openEditFromLink, isOperatorOfThisClub]);

  return (
    <div className="min-h-screen bg-canvas-base text-on-surface antialiased flex flex-col justify-between selection:bg-surface-variant selection:text-primary">
      <Navbar />

      <main className="w-full pt-20 bg-canvas-base flex-1">
        {/* Toast (walkthrough screen 13) */}
        {feedback && (
          <Toast
            key={`${feedback.title || ""}${feedback.text}`}
            type={feedback.type === "error" ? "error" : feedback.type === "success" ? "success" : "info"}
            title={feedback.title}
            message={feedback.text}
            image={feedback.image}
            onClose={() => setFeedback(null)}
          />
        )}

        <div className="max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-12 py-8 flex flex-col gap-8">
          {/* Loading View */}
          {loading && <LoadingState message="Loading club profile details..." />}

          {/* Error View */}
          {!loading && error && (
            <div className="p-12 bg-surface-white border border-border-subtle rounded-3xl text-center max-w-xl mx-auto my-8">
              <span className="material-symbols-outlined text-error text-[40px] mb-3">error</span>
              <h2 className="text-xl font-bold text-on-surface">Club Not Found</h2>
              <p className="text-xs text-text-muted mt-2">{error}</p>
              <Link
                to="/clubs"
                className="mt-6 inline-flex px-6 py-2.5 rounded-full bg-primary text-white text-xs font-bold"
              >
                Back to Explore Clubs
              </Link>
            </div>
          )}

          {/* Loaded Club Content */}
          {!loading && !error && club && (
            <>
              {/* Page Header (Editorial & Minimalist - Direct from Stitch) */}
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-4 border-b border-border-subtle/70">
                <div className="flex flex-col gap-1.5 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary font-bold text-xs uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                      {getCategoryLabel(club)}
                    </span>
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-on-surface">
                    {club.name}
                  </h1>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {/* Report (any logged-in user except this club's own operator) */}
                  {isAuthenticated && !isOperatorOfThisClub && (
                    <button
                      type="button"
                      onClick={() => setShowReport(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-border-subtle bg-surface-white text-text-muted hover:text-error hover:border-error/30 font-semibold text-xs transition-colors shadow-xs"
                    >
                      <span className="material-symbols-outlined text-[16px]">flag</span>
                      <span>Report</span>
                    </button>
                  )}
                  <Link
                    to="/clubs"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface-lavender hover:bg-surface-variant text-primary font-semibold text-xs transition-all shadow-xs"
                  >
                    <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                    <span>All Campus Clubs</span>
                  </Link>
                </div>
              </header>

              {confirmAction === "unfollow" && (
                <ConfirmDialog
                  icon="notifications_off"
                  image={club.logo}
                  title={`Unfollow ${club.name}?`}
                  body="Are you sure you want to unfollow? You will stop getting this club's updates and follower notices. You can follow again at any time."
                  confirmLabel="Unfollow"
                  busy={followLoading}
                  onConfirm={doUnfollow}
                  onCancel={() => setConfirmAction(null)}
                />
              )}
              {confirmAction === "leave" && (
                <ConfirmDialog
                  icon="logout"
                  image={club.logo}
                  title={`Leave ${club.name}?`}
                  body="You will stop getting member-only notices, and you will need to ask again if you want to rejoin."
                  confirmLabel="Leave club"
                  busy={membershipLoading}
                  onConfirm={doCancelMembership}
                  onCancel={() => setConfirmAction(null)}
                />
              )}
              {confirmAction === "withdraw" && (
                <ConfirmDialog
                  icon="undo"
                  image={club.logo}
                  title="Withdraw your request?"
                  body={`Your request to join ${club.name} will be cancelled. You can ask again later.`}
                  confirmLabel="Withdraw request"
                  busy={membershipLoading}
                  onConfirm={doCancelMembership}
                  onCancel={() => setConfirmAction(null)}
                />
              )}

              {discardOpen && (
                <ConfirmDialog
                  icon="edit_off"
                  image={club.logo}
                  title="Discard your changes?"
                  body="Your edits to the description, contact email or interests have not been saved. Photos you picked are already saved."
                  confirmLabel="Discard changes"
                  cancelLabel="Keep editing"
                  onConfirm={() => {
                    setDiscardOpen(false);
                    handleCancelEdit();
                  }}
                  onCancel={() => setDiscardOpen(false)}
                />
              )}

              {showReport && (
                <ReportModal
                  targetType="club"
                  target={club.slug}
                  targetName={club.name}
                  onClose={() => setShowReport(false)}
                />
              )}

              {/* Asymmetrical 2-Column Content Layout (Direct from Stitch) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* LEFT COLUMN: Profile Context & Edit Area (~60% / 7 cols) */}
                <section className="lg:col-span-7 flex flex-col gap-6">
                  {/* Main Profile Info or Operator Editor Form */}
                  <div className="relative isolate overflow-hidden bg-surface-white rounded-2xl p-6 sm:p-8 shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] border border-border-subtle flex flex-col gap-6">
                    {/* soft wash of the club's colour (white top-left, tint bottom-right) and a faded club icon as a watermark */}
                    {!isEditing && (
                      <>
                        <div
                          className={`absolute inset-0 -z-10 opacity-70 [mask-image:linear-gradient(135deg,transparent_30%,black)] ${getClubTheme(club).iconBg.split(" ")[0]}`}
                          aria-hidden="true"
                        />
                        <span
                          className={`material-symbols-outlined absolute -right-6 -top-6 -z-10 text-[180px] leading-none opacity-[0.07] select-none pointer-events-none ${getClubTheme(club).iconBg.split(" ")[1] || "text-primary"}`}
                          aria-hidden="true"
                        >
                          {getClubTheme(club).icon}
                        </span>
                      </>
                    )}
                    {/* Header Row */}
                    <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${WHITE_TILE} ${textOnly(getClubTheme(club).iconBg)}`}>
                          <HandIcon name={isEditing ? "edit" : "info"} className="w-7 h-7 text-[22px]" />
                        </div>
                        <div>
                        <h2 className="text-base font-bold text-on-surface">
                          {isEditing ? "Edit club profile" : "About this club"}
                        </h2>
                        {isEditing && (
                          <p className="text-xs text-text-muted mt-0.5">Update logo, description, contact email and interests.</p>
                        )}
                        </div>
                      </div>

                      {isOperatorOfThisClub && !isEditing && (
                        <button
                          type="button"
                          onClick={() => setIsEditing(true)}
                          className="px-4 py-1.5 rounded-full bg-surface-lavender hover:bg-surface-variant text-primary text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px]">edit</span>
                          Edit Profile
                        </button>
                      )}
                    </div>

                    {/* OPERATOR EDIT FORM */}
                    {isEditing ? (
                      <form onSubmit={handleOperatorSave} className="flex flex-col gap-5">
                        {editError && (
                          <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs font-semibold">
                            {editError}
                          </div>
                        )}

                        {/* one rule for saving (walkthrough screen 20): photos save at once, the rest with Save changes */}
                        <p className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-surface-lavender/60 text-[12px] leading-5 text-on-surface">
                          <span className="material-symbols-outlined text-[18px] text-primary shrink-0">info</span>
                          <span>
                            Photos save as soon as you pick them. The description, contact email and interests save with{" "}
                            <strong>Save changes</strong>.
                          </span>
                        </p>

                        {/* Logo — saved immediately via PUT/DELETE /api/clubs/:slug/logo/ */}
                        <ImageUploadField
                          label="Logo"
                          description="Shown on your club card, club page, events and notices."
                          itemName="Logo"
                          currentUrl={club.logo}
                          maxBytes={LOGO_MAX_BYTES}
                          shape="square"
                          onUpload={handleLogoUpload}
                          onRemove={handleLogoRemove}
                        />

                        {/* Cover photo (showcase Phase 6) — saved immediately via PUT/DELETE /api/clubs/:slug/cover/ */}
                        <ImageUploadField
                          label="Cover photo"
                          description="The wide photo at the top of your club page and club card."
                          itemName="Cover photo"
                          currentUrl={club.cover}
                          maxBytes={COVER_MAX_BYTES}
                          shape="wide"
                          sizeHint="3:1 recommended, e.g. 1600 × 600"
                          onUpload={handleCoverUpload}
                          onRemove={handleCoverRemove}
                        />

                        {/* Read-Only Club Name */}
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-on-surface flex items-center gap-1">
                              Club name
                              <span className="material-symbols-outlined text-text-muted text-[14px]">lock</span>
                            </label>
                            <span className="text-[11px] text-text-muted">Only the JnUVerse admin can change the name</span>
                          </div>
                          <div className="w-full h-11 px-4 flex items-center bg-surface-container-low rounded-xl border border-border-subtle text-xs text-text-muted select-none">
                            {club.name}
                          </div>
                        </div>

                        {/* Club Description Textarea */}
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-on-surface">
                              About the club
                            </label>
                            <span className="text-[11px] text-text-muted font-mono">
                              {editFormData.description.length} / 600
                            </span>
                          </div>
                          <textarea
                            rows={4}
                            maxLength={600}
                            value={editFormData.description}
                            onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                            className="w-full p-3 rounded-xl bg-surface-white text-on-surface text-xs border border-border-subtle focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all resize-y"
                            placeholder="What does your club do, who can join, and when do you meet?"
                          />
                        </div>

                        {/* Public Contact Email */}
                        <div className="flex flex-col gap-1.5">
                          <label className="text-xs font-bold text-on-surface">Contact email</label>
                          <p className="text-[11px] text-text-muted -mt-1">Shown to students on your club page.</p>
                          <input
                            type="email"
                            value={editFormData.contact_email}
                            onChange={(e) => setEditFormData({ ...editFormData, contact_email: e.target.value })}
                            className="w-full h-11 px-4 rounded-xl bg-surface-white text-on-surface text-xs border border-border-subtle focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                            placeholder="e.g. yourclub@gmail.com"
                          />
                        </div>

                        {/* Club Interests */}
                        <div className="flex flex-col gap-1.5">
                          <label className="text-xs font-bold text-on-surface">Interests</label>
                          <p className="text-[11px] text-text-muted">
                            Students with matching interests see your club in their suggestions.
                          </p>
                          <InterestPicker
                            value={editFormData.interests}
                            onChange={(ids) => setEditFormData({ ...editFormData, interests: ids })}
                            disabled={editLoading}
                            label="Club interests"
                          />
                        </div>

                        {/* Form Action Controls */}
                        <div className="pt-4 border-t border-border-subtle flex flex-wrap items-center justify-end gap-3">
                          {editDirty && (
                            <span className="mr-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              Unsaved changes
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => (editDirty ? setDiscardOpen(true) : handleCancelEdit())}
                            className="px-5 py-2 rounded-full text-xs font-semibold text-text-muted hover:text-on-surface hover:bg-surface-lavender transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={editLoading}
                            className="px-6 py-2 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-[16px]">save</span>
                            {editLoading ? "Saving..." : "Save changes"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      /* READ-ONLY VIEW (Students & Visitors) */
                      <div className="flex flex-col gap-6">
                        {club.description ? (
                          <div className="flex flex-col gap-2">
                            {/* the first sentence as a lead line, the rest below */}
                            <p className="text-lg sm:text-xl font-semibold text-on-surface leading-snug tracking-tight">
                              {splitLead(club.description)[0]}
                            </p>
                            {splitLead(club.description)[1] && (
                              <p className="text-sm text-on-surface-variant leading-relaxed">{splitLead(club.description)[1]}</p>
                            )}
                          </div>
                        ) : (
                          <p className="text-sm text-text-muted">No description yet.</p>
                        )}

                        {Array.isArray(club.interests) && club.interests.length > 0 && (
                          <div className="flex flex-col gap-2">
                            <span className="text-xs font-bold text-text-muted uppercase tracking-wider">
                              Interests
                            </span>
                            <ul className="flex flex-wrap gap-2" aria-label="Club interests">
                              {club.interests.map((interest) => (
                                <li
                                  key={interest.id || interest.name}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${getClubTheme(club).iconBg}`}
                                >
                                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                    {interestIcon(interest.name)}
                                  </span>
                                  {interest.name}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="pt-4 border-t border-border-subtle flex flex-wrap items-center gap-3">
                          {club.contact_email ? (
                            <>
                              <a
                                href={`mailto:${club.contact_email}`}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
                              >
                                <span className="material-symbols-outlined text-[18px]">mail</span>
                                Email the club
                              </a>
                              <span className="text-xs text-text-muted break-all">{club.contact_email}</span>
                            </>
                          ) : (
                            <span className="text-xs text-text-muted">This club hasn&apos;t added a contact email yet.</span>
                          )}
                        </div>

                        {/* Operator Manage Members Quick Jump */}
                        {isOperatorOfThisClub && (
                          <div className="p-4 rounded-xl bg-primary/5 border border-primary/15 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="material-symbols-outlined text-primary text-[24px]">manage_accounts</span>
                              <div className="flex flex-col">
                                <span className="text-xs font-bold text-on-surface">Members</span>
                                <span className="text-[13px] text-text-muted">See your members and answer requests to join.</span>
                              </div>
                            </div>
                            <Link
                              to={`/clubs/${club.slug}/members`}
                              className="px-4 py-2 rounded-full bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-xs transition-colors"
                            >
                              Manage Members
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* UPCOMING EVENTS (walkthrough screen 7) */}
                  {!isEditing && (
                    <div className="bg-surface-white rounded-2xl p-6 sm:p-8 shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] border border-border-subtle flex flex-col gap-5">
                      <div className="flex items-center justify-between gap-3 pb-4 border-b border-border-subtle">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl text-primary flex items-center justify-center shrink-0 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                            <HandIcon name="event" className="w-[29px] h-[29px] text-[22px]" />
                          </div>
                          <div>
                            <h2 className="text-base font-bold text-on-surface">Upcoming events</h2>
                            <p className="text-xs text-text-muted mt-0.5">What this club is running next.</p>
                          </div>
                        </div>
                        <Link to="/events" className="shrink-0 inline-flex items-center gap-1 min-h-[24px] py-1 text-xs font-bold text-primary hover:underline">
                          All events <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                        </Link>
                      </div>

                      {upcomingEvents === null && (
                        <div className="flex flex-col gap-3">
                          {[0, 1].map((i) => (
                            <div key={i} className="h-20 rounded-2xl bg-canvas-base animate-pulse" />
                          ))}
                        </div>
                      )}
                      {upcomingEvents?.length === 0 && (
                        <p className="text-sm text-text-muted">No upcoming events right now.</p>
                      )}
                      {upcomingEvents?.length > 0 && (
                        <ul className="flex flex-col gap-3">
                          {upcomingEvents.map((ev) => {
                            const live = new Date(ev.starts_at) <= new Date();
                            return (
                              <li key={ev.id}>
                                <Link
                                  to={`/events/${ev.id}`}
                                  className="group flex items-center gap-4 p-3 rounded-2xl border border-border-subtle hover:border-primary/30 hover:shadow-md hover:-translate-y-0.5 transition-all"
                                >
                                  <div
                                    className="w-24 h-16 sm:w-28 sm:h-20 shrink-0 rounded-xl bg-gradient-to-br from-surface-lavender via-surface-container to-secondary-fixed/40"
                                    style={bannerStyle(ev.banner, "light")}
                                    aria-hidden="true"
                                  />
                                  <div className="min-w-0 flex flex-col gap-1">
                                    {live && (
                                      <span className="self-start px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800">
                                        Happening now
                                      </span>
                                    )}
                                    <h3 className="text-sm font-bold text-on-surface group-hover:text-primary line-clamp-2">{ev.title}</h3>
                                    <p className="text-xs text-text-muted flex items-center gap-1">
                                      <span className="material-symbols-outlined text-[14px]">schedule</span>
                                      {eventDay(ev.starts_at)} · {eventTime(ev.starts_at)}
                                    </p>
                                    <p className="text-xs text-text-muted flex items-center gap-1 min-w-0">
                                      <span className="material-symbols-outlined text-[14px]">location_on</span>
                                      <span className="truncate">{ev.venue}</span>
                                    </p>
                                  </div>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* PARTNER CLUBS SECTION */}
                  <PartnerClubsSection clubSlug={club.slug} />

                  {/* NOTICE BOARD SECTION */}
                  <div
                    id="notice-board"
                    className="bg-surface-white rounded-2xl p-6 sm:p-8 shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] border border-border-subtle flex flex-col gap-6"
                  >
                    {/* Section Header */}
                    <div className="flex items-center justify-between pb-4 border-b border-border-subtle flex-wrap gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl text-primary flex items-center justify-center shrink-0 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                          <HandIcon name="campaign" className="w-[29px] h-[29px] text-[22px]" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold text-on-surface">Notice Board</h2>
                            {noticesTotalCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-surface-lavender text-primary font-bold text-[11px]">
                                {noticesTotalCount} {noticesTotalCount === 1 ? "notice" : "notices"}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-text-muted mt-0.5">
                            Stay informed with the latest announcements from this club.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Loading Skeleton View */}
                    {noticesLoading && <NoticeSkeletons />}

                    {/* Error State with Retry Button */}
                    {!noticesLoading && noticesError && (
                      <div className="p-6 rounded-2xl bg-error-container/30 border border-error/20 text-center flex flex-col items-center justify-center gap-3">
                        <div className="w-10 h-10 rounded-xl text-error flex items-center justify-center bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                          <HandIcon name="error" className="w-[26px] h-[26px] text-[20px]" />
                        </div>
                        <div className="flex flex-col gap-1 max-w-md">
                          <h3 className="text-sm font-bold text-on-surface">Unable to load announcements</h3>
                          <p className="text-xs text-text-muted leading-relaxed">{noticesError}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => fetchNotices(1, false)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors shadow-xs"
                        >
                          <span className="material-symbols-outlined text-[16px]">refresh</span>
                          <span>Retry</span>
                        </button>
                      </div>
                    )}

                    {/* Empty State */}
                    {!noticesLoading && !noticesError && notices.length === 0 && (
                      <div className="py-12 px-6 rounded-2xl bg-canvas-base/60 border border-border-subtle text-center flex flex-col items-center justify-center">
                        <div className="w-12 h-12 rounded-2xl text-primary flex items-center justify-center mb-3 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                          <HandIcon name="campaign" className="w-[34px] h-[34px] text-[26px]" />
                        </div>
                        <h3 className="text-sm font-bold text-on-surface">No announcements yet</h3>
                        <p className="text-xs text-text-muted max-w-sm mt-1 leading-relaxed">
                          This club hasn't published any notices yet. Check back later for updates.
                        </p>
                      </div>
                    )}

                    {/* Notice Cards List */}
                    {!noticesLoading && !noticesError && notices.length > 0 && (
                      <div className="flex flex-col">
                        {/* timeline: a date block per notice on a vertical line (walkthrough screen 7) */}
                        <ol className="flex flex-col">
                        {notices.map((notice, index) => {
                          const badge = getAudienceBadge(notice.audience, notice.department);
                          const isHighlighted = highlightedNoticeId === notice.id;
                          const isLast = index === notices.length - 1;
                          const long = isLongNotice(notice.body);
                          const expanded = expandedNotices.has(notice.id);

                          return (
                            <li key={notice.id} id={`notice-${notice.id}`} className="flex gap-4">
                              {/* date block + line */}
                              <div className="flex flex-col items-center shrink-0">
                                <time
                                  dateTime={notice.created_at}
                                  className={`w-14 rounded-2xl flex flex-col items-center justify-center py-2 shadow-xs ${
                                    isHighlighted ? "bg-primary text-white" : "bg-surface-lavender text-primary"
                                  }`}
                                >
                                  <span className="text-xl font-extrabold leading-none">{noticeDay(notice.created_at)}</span>
                                  <span className="text-[10px] font-bold uppercase tracking-wider mt-1">{noticeMonth(notice.created_at)}</span>
                                </time>
                                {!isLast && <span className="w-px flex-1 bg-border-subtle my-2" aria-hidden="true" />}
                              </div>

                              {/* content */}
                              <article
                                className={`flex-1 min-w-0 flex flex-col gap-2 ${isLast ? "" : "pb-7"} ${
                                  isHighlighted ? "p-4 -mt-1 rounded-2xl bg-primary/[0.03] ring-2 ring-primary/20" : ""
                                }`}
                              >
                                <h3 className="text-base font-bold text-on-surface leading-snug break-words">
                                  {notice.title}
                                </h3>
                                <div className="flex items-center gap-2 flex-wrap text-[11px] text-text-muted">
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-bold ${badge.containerClass}`}>
                                    <span className="material-symbols-outlined text-[13px]">{badge.icon}</span>
                                    {badge.label}
                                  </span>
                                  <span title={formatDhakaTimestamp(notice.created_at)}>{timeAgo(notice.created_at)}</span>
                                  {isHighlighted && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold">
                                      <span className="material-symbols-outlined text-[12px]">star</span>
                                      Highlighted Announcement
                                    </span>
                                  )}
                                </div>
                                <p
                                  className={`text-sm text-on-surface-variant leading-relaxed whitespace-pre-line break-words ${
                                    long && !expanded ? "line-clamp-3" : ""
                                  }`}
                                >
                                  {notice.body}
                                </p>
                                {long && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedNotices((prev) => {
                                        const next = new Set(prev);
                                        if (next.has(notice.id)) next.delete(notice.id);
                                        else next.add(notice.id);
                                        return next;
                                      })
                                    }
                                    className="self-start min-h-6 text-xs font-bold text-primary hover:underline"
                                  >
                                    {expanded ? "Show less" : "Read more"}
                                  </button>
                                )}
                              </article>
                            </li>
                          );
                        })}
                        </ol>

                        {/* Load More Pagination */}
                        {hasMoreNotices && (
                          <div className="pt-2 flex flex-col items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={handleLoadMore}
                              disabled={loadingMore}
                              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-surface-lavender hover:bg-surface-variant text-primary font-bold text-xs transition-colors shadow-xs disabled:opacity-50"
                            >
                              {loadingMore ? (
                                <>
                                  <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                  <span>Loading announcements...</span>
                                </>
                              ) : (
                                <>
                                  <span className="material-symbols-outlined text-[16px]">expand_more</span>
                                  <span>Load More Announcements</span>
                                </>
                              )}
                            </button>
                            <span className="text-[11px] text-text-muted">
                              Showing {notices.length} of {noticesTotalCount} announcements
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>

                {/* RIGHT COLUMN: Live Public Preview / Student Viewport (~40% / 5 cols) */}
                <aside
                  className={`lg:col-span-5 flex flex-col gap-4 lg:sticky lg:top-24 ${
                    isOperatorOfThisClub ? "" : "order-first lg:order-none"
                  }`}
                >
                  {/* "Student View" label: only the operator needs to know this is how students see the club */}
                  {isOperatorOfThisClub && (
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[20px]">visibility</span>
                      <h2 className="text-sm font-bold text-on-surface">Student View</h2>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-lavender text-primary text-[11px] font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Live preview
                    </span>
                  </div>
                  )}

                  {/* Student Mirror Card (Direct from Stitch) */}
                  <div className="bg-surface-white rounded-2xl border border-border-subtle shadow-md overflow-hidden relative">
                    {/* Cover Banner Area */}
                    <div className="h-32 w-full relative overflow-hidden flex items-end justify-end p-3 rounded-t-2xl bg-gradient-to-r from-primary to-primary-hover">
                      {club.cover && (
                        <img src={club.cover} alt="" className="absolute inset-0 w-full h-full object-cover" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                      <span className="relative z-10 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-white text-[10px] font-bold tracking-wide border border-white/20">
                        {getCategoryLabel(club)}
                      </span>
                    </div>

                    {/* Card Body Content */}
                    <div className="px-6 pb-6 pt-0 relative flex flex-col gap-4">
                      {/* Avatar overlapping banner */}
                      <div className="flex items-end justify-between -mt-10">
                        <div className="relative">
                          <ClubLogo
                            src={club.logo}
                            name={club.name}
                            className="w-20 h-20 rounded-2xl bg-surface-white border-4 border-surface-white shadow-md flex items-center justify-center"
                          >
                            <span className="material-symbols-outlined text-[34px] text-primary">
                              {getClubIcon(club)}
                            </span>
                          </ClubLogo>
                        </div>

                      </div>

                      {/* Title (the category is on the cover) */}
                      <h3 className="text-lg font-bold text-on-surface leading-tight">
                        {club.name}
                      </h3>

                      {/* Metrics Ribbon (Direct from Stitch) */}
                      <div className="grid grid-cols-2 gap-2 py-3 px-3 rounded-xl bg-canvas-base border border-border-subtle text-center">
                        <div className="flex flex-col">
                          <span className="text-base font-extrabold text-on-surface">
                            {club.member_count || 0}
                          </span>
                          <span className="text-[11px] text-text-muted">Members</span>
                        </div>
                        <div className="flex flex-col border-l border-border-subtle">
                          <span className="text-base font-extrabold text-on-surface">
                            {club.follower_count || 0}
                          </span>
                          <span className="text-[11px] text-text-muted">Followers</span>
                        </div>
                      </div>

                      {/* Description and contact live in "About this club"; here only as the operator's live preview while editing */}
                      {isEditing && (
                        <>
                          <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-3">
                            {editFormData.description || "Club description..."}
                          </p>
                          <div className="flex items-center gap-2 p-2 rounded-lg bg-surface-lavender/40 border border-border-subtle/60 text-xs">
                            <span className="material-symbols-outlined text-primary text-[16px]">mail</span>
                            <span className="text-text-muted">Contact:</span>
                            <span className="font-semibold text-primary truncate">
                              {editFormData.contact_email || "No contact email"}
                            </span>
                          </div>
                        </>
                      )}

                      {/* Operator: a still copy of the student buttons (walkthrough screen 20), so nothing in the preview acts */}
                      {isOperatorOfThisClub ? (
                        <div className="flex flex-col gap-2 pt-2 border-t border-border-subtle" aria-label="Preview of the student buttons">
                          <span className="w-full py-2.5 px-4 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 bg-surface-white text-on-surface border border-border-subtle opacity-70 select-none">
                            <span className="material-symbols-outlined text-[16px]">add</span>
                            Follow club
                          </span>
                          <span className="w-full py-2.5 px-4 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center gap-1.5 opacity-70 select-none">
                            <span className="material-symbols-outlined text-[16px]">person_add</span>
                            Request Membership
                          </span>
                          <p className="flex items-center gap-1.5 text-[11px] text-text-muted px-1">
                            <span className="material-symbols-outlined text-[15px]">visibility</span>
                            Preview: this is what students see. The buttons work for students only.
                          </p>
                        </div>
                      ) : (
                      <div className="flex flex-col gap-2 pt-2 border-t border-border-subtle">
                        {/* Follow / Following Button */}
                        <button
                          type="button"
                          onClick={handleFollowToggle}
                          disabled={followLoading}
                          aria-label={club.is_following ? `Following ${club.name}. Click to unfollow` : `Follow ${club.name}`}
                          className={`group/follow w-full py-2.5 px-4 rounded-full text-xs font-semibold transition-all flex items-center justify-center gap-1.5 shadow-xs hover:shadow-md ${
                            club.is_following
                              ? "bg-surface-lavender text-primary hover:bg-rose-50 hover:text-rose-600"
                              : "bg-surface-white hover:bg-surface-lavender text-on-surface border border-border-subtle"
                          }`}
                        >
                          {club.is_following ? (
                            <>
                              <span className="material-symbols-outlined text-[16px] group-hover/follow:hidden">check</span>
                              <span className="material-symbols-outlined text-[16px] hidden group-hover/follow:inline">close</span>
                              <span className="group-hover/follow:hidden">Following</span>
                              <span className="hidden group-hover/follow:inline">Unfollow</span>
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined text-[16px]">add</span>
                              <span>Follow club</span>
                            </>
                          )}
                        </button>

                        {/* Membership Action Controls */}
                        {membershipStatus === "approved" ? (
                          <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                            <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[16px]">check_circle</span>
                              Member
                            </span>
                            <button
                              type="button"
                              onClick={handleCancelMembership}
                              disabled={membershipLoading}
                              className="min-h-6 px-2 py-1 rounded-full text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              Leave Club
                            </button>
                          </div>
                        ) : membershipStatus === "pending" ? (
                          <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-200">
                            <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[16px]">hourglass_top</span>
                              Request pending
                            </span>
                            <button
                              type="button"
                              onClick={handleCancelMembership}
                              disabled={membershipLoading}
                              className="min-h-6 px-2 py-1 rounded-full text-[11px] font-semibold text-text-muted hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              Withdraw request
                            </button>
                          </div>
                        ) : (
                          <>
                          {(membershipStatus === "rejected" || membershipStatus === "removed") && (
                            <p className="text-[11px] leading-relaxed text-text-muted px-1">
                              {membershipStatus === "rejected"
                                ? "Your previous membership request was not approved. You can send a new request."
                                : "You were removed from this club. You can request to join again."}
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={handleRequestMembership}
                            disabled={membershipLoading}
                            className="w-full py-2.5 px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-[16px]">person_add</span>
                            <span>{membershipLoading ? "Submitting..." : "Request Membership"}</span>
                          </button>
                          </>
                        )}
                      </div>
                      )}
                    </div>
                  </div>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>

      <footer className="w-full bg-surface-container-low border-t border-border-subtle mt-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-text-muted">
            <p>© 2026 JnUVerse · A student project for Jagannath University</p>
            <p>
              Centralized Student &amp; Club Portal ·{" "}
              <a href="https://www.streamlinehq.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-6 hover:text-primary underline-offset-2 hover:underline">
                Icons by Streamline
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
