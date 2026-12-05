import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { extractErrorMessage, fetchAllPages } from "../services/api";
import Navbar from "../components/Navbar";
import LoadingState from "../components/LoadingState";
import ClubLogo from "../components/ClubLogo";
import Avatar from "../components/Avatar";
import ConfirmDialog from "../components/ConfirmDialog";
import Toast from "../components/Toast";
import HandIcon from "../components/HandIcon";
import { avatarUrl } from "../utils/avatars";
import { WHITE_TILE } from "../utils/iconTile";

/**
 * OperatorMembers — members and requests to join (walkthrough screen 21, Anik's choices)
 *
 * From Stitch `jnuverse_member_management_redesigned`: three cards (members, departments, requests), search,
 * Members / Requests tabs, department chips, sort, CSV download and the list. Reject and Remove ask first in
 * the modern popup; results show as toasts with the student's picture. Labelled buttons, plain words, dates
 * like "Sep 2, 2026", larger text. Data: GET /api/clubs/:slug/members/ and /membership-requests/.
 */

const CARD = "bg-surface-white rounded-3xl shadow-[0_4px_24px_rgba(43,52,185,0.04)]";

const longDate = (iso) =>
  iso
    ? new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", month: "short", day: "numeric", year: "numeric" }).format(
        new Date(iso)
      )
    : "";
const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
// a member joined when the operator approved them; a request was made when it was sent
const memberSince = (m) => m.reviewed_at || m.requested_at;

const SORTS = [
  { id: "name", label: "Name (A–Z)" },
  { id: "newest", label: "Newest first" },
  { id: "batch", label: "Batch" },
];

/** CSV cell: quoted, and protected against spreadsheet formulas (a value starting with = + - @). */
const csvCell = (value) => {
  let v = value == null ? "" : String(value);
  if (/^[=+\-@]/.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
};

function StatCard({ icon, iconClass, label, value, caption, action }) {
  return (
    <div className={`${CARD} p-6 flex items-start justify-between gap-4`}>
      <div className="flex flex-col gap-1 min-w-0">
        <span className="text-[12px] uppercase tracking-wider font-bold text-text-muted">{label}</span>
        <span className="text-[32px] leading-10 font-extrabold tracking-tight text-on-surface">{value}</span>
        {caption && <span className="text-[13px] text-text-muted">{caption}</span>}
        {action}
      </div>
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${WHITE_TILE} ${iconClass}`}>
        <HandIcon name={icon} className="w-9 h-9 text-[24px]" />
      </div>
    </div>
  );
}

export default function OperatorMembers() {
  const { user } = useAuth();

  const [club, setClub] = useState(null);
  const [activeTab, setActiveTab] = useState("approved"); // "approved" | "pending"
  const [pendingRequests, setPendingRequests] = useState([]);
  const [approvedMembers, setApprovedMembers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState({});
  const [toast, setToast] = useState(null); // {type, title, text, image}
  const [confirm, setConfirm] = useState(null); // {kind: "reject" | "remove", member}

  const loadOperatorClub = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // The operator's own club comes from /api/auth/me/ (user.club)
      const myClub = user?.club;
      if (!myClub?.slug) {
        setError("No club profile was found for this operator account.");
        setLoading(false);
        return;
      }
      setClub(myClub);
      const [requests, members] = await Promise.all([
        fetchAllPages(`/api/clubs/${myClub.slug}/membership-requests/`),
        fetchAllPages(`/api/clubs/${myClub.slug}/members/`),
      ]);
      setPendingRequests(requests);
      setApprovedMembers(members);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load your members."));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOperatorClub();
  }, [loadOperatorClub]);

  const busy = (id, value) => setActionLoading((prev) => ({ ...prev, [id]: value }));

  const handleApprove = async (member) => {
    if (!club) return;
    busy(member.id, true);
    try {
      await api.post(`/api/clubs/${club.slug}/memberships/${member.id}/approve/`);
      setPendingRequests((prev) => prev.filter((m) => m.id !== member.id));
      setApprovedMembers((prev) => [...prev, { ...member, status: "approved", reviewed_at: new Date().toISOString() }]);
      setToast({ type: "success", title: "Request approved", text: `${member.name} is now a member.`, image: avatarUrl(member.avatar) });
    } catch (err) {
      setToast({ type: "error", title: "Couldn't approve", text: extractErrorMessage(err, "Failed to approve this request.") });
    } finally {
      busy(member.id, false);
    }
  };

  const runConfirm = async () => {
    if (!club || !confirm) return;
    const { kind, member } = confirm;
    busy(member.id, true);
    try {
      if (kind === "reject") {
        await api.post(`/api/clubs/${club.slug}/memberships/${member.id}/reject/`);
        setPendingRequests((prev) => prev.filter((m) => m.id !== member.id));
        setToast({ type: "info", title: "Request rejected", text: `${member.name} will be told the request was not approved.`, image: avatarUrl(member.avatar) });
      } else {
        await api.delete(`/api/clubs/${club.slug}/memberships/${member.id}/`);
        setApprovedMembers((prev) => prev.filter((m) => m.id !== member.id));
        setToast({ type: "info", title: "Member removed", text: `${member.name} is no longer a member and has been told.`, image: avatarUrl(member.avatar) });
      }
    } catch (err) {
      setToast({ type: "error", title: "Something went wrong", text: extractErrorMessage(err, "Please try again.") });
    } finally {
      busy(member.id, false);
      setConfirm(null);
    }
  };

  // Departments your members come from, most members first
  const departmentsList = useMemo(() => {
    const counts = new Map();
    approvedMembers.forEach((m) => m.department && counts.set(m.department, (counts.get(m.department) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([d]) => d);
  }, [approvedMembers]);

  const activeList = activeTab === "approved" ? approvedMembers : pendingRequests;
  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeList.filter((m) => {
      const matchQuery =
        !q || [m.name, m.student_id, m.department].some((v) => (v || "").toLowerCase().includes(q));
      const matchDept = activeTab !== "approved" || selectedDept === "all" || m.department === selectedDept;
      return matchQuery && matchDept;
    });
    const byName = (a, b) => (a.name || "").localeCompare(b.name || "");
    if (sortBy === "name") return list.sort(byName);
    if (sortBy === "batch") return list.sort((a, b) => (a.batch || 0) - (b.batch || 0) || byName(a, b));
    return list.sort((a, b) => new Date(memberSince(b)) - new Date(memberSince(a)));
  }, [activeList, activeTab, searchQuery, selectedDept, sortBy]);

  // Download the list shown (no emails: operators never see them)
  const downloadCsv = () => {
    const isMembers = activeTab === "approved";
    const header = ["Name", "Student ID", "Department", "Batch", isMembers ? "Member since" : "Applied on"];
    const rows = filteredList.map((m) => [m.name, m.student_id, m.department, m.batch, longDate(isMembers ? memberSince(m) : m.requested_at)]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${club?.slug || "club"}-${isMembers ? "members" : "requests"}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const tabClass = (on) =>
    `px-4 h-10 rounded-full text-[13px] font-bold transition-all flex items-center gap-1.5 ${
      on ? "bg-primary text-white shadow-xs hover:bg-primary-hover" : "bg-surface-white text-on-surface hover:bg-surface-lavender hover:text-primary border border-border-subtle"
    }`;
  const chipClass = (on) =>
    `px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors ${
      on ? "bg-primary text-white hover:bg-primary-hover" : "bg-surface-white border border-border-subtle text-on-surface-variant hover:text-primary hover:bg-surface-lavender"
    }`;

  return (
    <div className="min-h-screen bg-canvas-base text-on-surface antialiased flex flex-col">
      <Navbar />

      {confirm && (
        <ConfirmDialog
          icon={confirm.kind === "reject" ? "person_off" : "person_remove"}
          image={avatarUrl(confirm.member.avatar)}
          title={confirm.kind === "reject" ? `Reject ${confirm.member.name}'s request?` : `Remove ${confirm.member.name}?`}
          body={
            confirm.kind === "reject"
              ? "They'll get a notification that the request was not approved. They can ask to join again later."
              : "They will stop being a member, won't see members-only notices, and will get a notification. They can ask to join again later."
          }
          confirmLabel={confirm.kind === "reject" ? "Reject request" : "Remove member"}
          busy={Boolean(actionLoading[confirm.member.id])}
          onConfirm={runConfirm}
          onCancel={() => setConfirm(null)}
        >
          <div className="mt-1 p-3 rounded-2xl bg-canvas-base flex items-center gap-3 text-left">
            <Avatar avatar={confirm.member.avatar} name={confirm.member.name} className="w-10 h-10" textClass="text-sm" />
            <div className="flex flex-col min-w-0">
              <span className="text-[14px] font-bold text-on-surface truncate">{confirm.member.name}</span>
              <span className="text-[12px] text-text-muted truncate">
                {confirm.member.department} · Batch {confirm.member.batch} · <span className="font-mono">{confirm.member.student_id}</span>
              </span>
            </div>
          </div>
        </ConfirmDialog>
      )}

      <main className="w-full pt-20 flex-1">
        <div className="max-w-[1360px] w-full mx-auto px-5 md:px-10 lg:px-16 py-6 flex flex-col gap-8">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                <span className="text-[12px] uppercase tracking-wider text-primary font-bold">Club members</span>
              </div>
              <h1 className="text-[32px] leading-10 sm:text-[40px] sm:leading-[48px] font-bold tracking-tight text-on-surface">
                Manage your members.
              </h1>
              <p className="text-[15px] leading-6 text-text-muted mt-1">See your members and answer requests to join your club.</p>
            </div>
            {club && (
              <Link
                to={`/clubs/${club.slug}`}
                className="self-start lg:self-auto flex items-center gap-3 pl-2 pr-4 py-2 rounded-2xl bg-surface-white border border-border-subtle shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <ClubLogo
                  src={club.logo}
                  name={club.name}
                  className="w-11 h-11 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm"
                >
                  {club.name ? club.name.substring(0, 2).toUpperCase() : "JU"}
                </ClubLogo>
                <span className="flex flex-col">
                  <span className="text-[14px] font-bold text-on-surface">{club.name}</span>
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary">
                    View public page
                    <span className="material-symbols-outlined text-[14px]">north_east</span>
                  </span>
                </span>
              </Link>
            )}
          </div>

          {/* Three cards */}
          <section aria-label="Members at a glance" className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard icon="groups" iconClass="text-primary-container" label="Members" value={approvedMembers.length} caption="Approved members" />
            <StatCard
              icon="school"
              iconClass="text-secondary"
              label="Departments"
              value={departmentsList.length}
              caption={departmentsList.length ? `Most from ${departmentsList[0]}` : "No members yet"}
            />
            <StatCard
              icon="pending_actions"
              iconClass="text-amber-700"
              label="Requests"
              value={pendingRequests.length}
              caption={pendingRequests.length ? "Waiting for your answer" : "Nothing to answer"}
              action={
                pendingRequests.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("pending")}
                    className="mt-2 self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary-container text-white text-[13px] font-bold shadow-sm hover:bg-primary-hover transition-colors"
                  >
                    Review requests
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                )
              }
            />
          </section>

          <section className={`${CARD} p-5 sm:p-7 flex flex-col gap-5`} aria-label="Members and requests">
            {/* Tabs + search + sort + download */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Show">
                <button type="button" aria-pressed={activeTab === "approved"} onClick={() => setActiveTab("approved")} className={tabClass(activeTab === "approved")}>
                  Members ({approvedMembers.length})
                </button>
                <button type="button" aria-pressed={activeTab === "pending"} onClick={() => setActiveTab("pending")} className={tabClass(activeTab === "pending")}>
                  Requests ({pendingRequests.length})
                  {pendingRequests.length > 0 && <span className="w-2 h-2 rounded-full bg-amber-500" />}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[220px]">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted text-[20px]">search</span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, ID or department"
                    aria-label="Search members"
                    className="w-full h-10 pl-10 pr-4 rounded-full bg-canvas-base text-on-surface placeholder:text-text-muted text-[14px] focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>
                <label className="flex items-center gap-2 h-10 pl-4 pr-2 rounded-full bg-canvas-base text-[13px] text-text-muted">
                  Sort
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort the list"
                    className="h-9 bg-transparent text-on-surface font-semibold text-[13px] focus:outline-none cursor-pointer"
                  >
                    {SORTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={downloadCsv}
                  disabled={filteredList.length === 0}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-surface-white border border-border-subtle text-[13px] font-semibold text-on-surface hover:text-primary hover:bg-surface-lavender transition-colors disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  Download CSV
                </button>
              </div>
            </div>

            {/* Department chips (members tab) */}
            {departmentsList.length > 1 && activeTab === "approved" && (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Department">
                <button type="button" aria-pressed={selectedDept === "all"} onClick={() => setSelectedDept("all")} className={chipClass(selectedDept === "all")}>
                  All departments
                </button>
                {departmentsList.map((dept) => (
                  <button key={dept} type="button" aria-pressed={selectedDept === dept} onClick={() => setSelectedDept(dept)} className={chipClass(selectedDept === dept)}>
                    {dept}
                  </button>
                ))}
              </div>
            )}

            <p className="flex items-center gap-2 text-[13px] text-text-muted">
              <span className="material-symbols-outlined text-[18px]">lock</span>
              Students&apos; email addresses are never shown to club operators.
            </p>

            {loading && <LoadingState message="Loading members..." />}

            {!loading && error && (
              <div className="p-10 text-center rounded-2xl bg-canvas-base">
                <p className="text-[15px] font-bold text-on-surface">Couldn&apos;t load your members</p>
                <p className="text-[13px] text-text-muted mt-1">{error}</p>
                <button
                  type="button"
                  onClick={loadOperatorClub}
                  className="mt-4 px-5 py-2.5 rounded-full bg-primary-container text-white text-[13px] font-bold hover:bg-primary-hover transition-colors"
                >
                  Try again
                </button>
              </div>
            )}

            {!loading && !error && filteredList.length === 0 && (
              <div className="py-12 text-center rounded-2xl bg-canvas-base flex flex-col items-center">
                <div className={`w-16 h-16 rounded-2xl text-primary flex items-center justify-center mb-4 ${WHITE_TILE}`}>
                  <HandIcon name={activeTab === "pending" ? "mark_email_read" : "groups"} className="w-[42px] h-[42px] text-[32px]" />
                </div>
                <p className="text-[16px] font-bold text-on-surface">
                  {searchQuery || selectedDept !== "all"
                    ? "Nobody matches your search"
                    : activeTab === "pending"
                    ? "No requests to answer"
                    : "No members yet"}
                </p>
                <p className="text-[13px] text-text-muted mt-1 max-w-sm">
                  {searchQuery || selectedDept !== "all"
                    ? "Try another name, ID or department."
                    : activeTab === "pending"
                    ? "New requests to join will show up here."
                    : "Students who ask to join will appear under Requests."}
                </p>
              </div>
            )}

            {!loading && !error && filteredList.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="hidden md:grid grid-cols-12 gap-4 px-5 py-2 text-[12px] font-bold uppercase tracking-wider text-text-muted">
                  <div className="col-span-5">Student</div>
                  <div className="col-span-3">Department &amp; batch</div>
                  <div className="col-span-2">{activeTab === "approved" ? "Member since" : "Applied"}</div>
                  <div className="col-span-2 text-right">{activeTab === "approved" ? "" : "Answer"}</div>
                </div>
                <ul className="flex flex-col gap-2">
                  {filteredList.map((member) => {
                    const isActioning = Boolean(actionLoading[member.id]);
                    const isMember = activeTab === "approved";
                    return (
                      <li
                        key={member.id}
                        className="p-4 md:px-5 md:py-3.5 rounded-2xl bg-canvas-base hover:bg-surface-lavender/60 transition-colors grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 md:items-center"
                      >
                        <div className="md:col-span-5 flex items-center gap-3 min-w-0">
                          <Avatar avatar={member.avatar} name={member.name} className="w-11 h-11" textClass="text-sm" />
                          <div className="flex flex-col min-w-0">
                            <span className="text-[15px] font-bold text-on-surface truncate">{member.name || "Student"}</span>
                            <span className="font-mono text-[12px] text-text-muted">{member.student_id}</span>
                          </div>
                        </div>
                        <div className="md:col-span-3 flex flex-col">
                          <span className="text-[14px] leading-5 text-on-surface">{member.department}</span>
                          <span className="text-[13px] text-text-muted">Batch {member.batch}</span>
                        </div>
                        <div className="md:col-span-2 text-[13px] text-text-muted">
                          <span className="md:hidden">{isMember ? "Member since " : "Applied "}</span>
                          <span className="text-on-surface font-medium">{longDate(isMember ? memberSince(member) : member.requested_at)}</span>
                        </div>
                        <div className="md:col-span-2 flex items-center md:justify-end gap-2">
                          {isMember ? (
                            <button
                              type="button"
                              onClick={() => setConfirm({ kind: "remove", member })}
                              disabled={isActioning}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-semibold text-text-muted hover:text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-60"
                            >
                              <span className="material-symbols-outlined text-[18px]">person_remove</span>
                              Remove
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApprove(member)}
                                disabled={isActioning}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary-container hover:bg-primary-hover text-white text-[13px] font-bold shadow-sm transition-colors disabled:opacity-60"
                              >
                                <span className="material-symbols-outlined text-[18px]">check</span>
                                {isActioning ? "Approving…" : "Approve"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirm({ kind: "reject", member })}
                                disabled={isActioning}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-white text-text-muted hover:text-rose-700 hover:bg-rose-50 text-[13px] font-bold shadow-xs transition-colors disabled:opacity-60"
                              >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        </div>
      </main>

      {toast && (
        <Toast
          key={`${toast.title}${toast.text}`}
          type={toast.type}
          title={toast.title}
          message={toast.text}
          image={toast.image}
          onClose={() => setToast(null)}
        />
      )}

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
