import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import HandIcon from "./HandIcon";

/**
 * Operator side navbar (walkthrough screen 19, Anik): the top bar keeps Overview, Explore Clubs and
 * Events; the club tools live here, on the left.
 * - Wide screens (xl+, 1280 px): fixed under the top bar; « shrinks it to a rail of icons (name on
 *   hover), » opens it again; the choice is remembered in this browser. From 1024 to 1279 px it is
 *   always the rail, so pages keep enough room. The page moves right through the
 *   `op-sidebar` / `op-sidebar-collapsed` classes on <body> (see index.css), so no page needs changing.
 * - Phones and tablets: `OperatorDrawer`, a drawer that slides in from the left (menu button).
 */

export const OPERATOR_TOOLS = [
  { to: "/operator/members", icon: "groups", label: "Members" },
  { to: "/operator/events", icon: "event_note", label: "Manage events" },
  { to: "/operator/notices", icon: "campaign", label: "Notices" },
  { to: "/operator/collaborations", icon: "handshake", label: "Collaborations" },
  { to: "/operator/analytics", icon: "insights", label: "Analytics" },
];

const STORAGE_KEY = "jv-op-sidebar-collapsed";

const isToolActive = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);

/** true while the screen is 1024-1279 px wide: the side navbar is always the icon rail there */
function useNarrowDesktop() {
  const query = "(max-width: 1279px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return undefined;
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return narrow;
}

export default function OperatorSidebar() {
  const { pathname } = useLocation();
  const narrow = useNarrowDesktop();
  const [chosenCollapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });

  // Tell the page to make room (index.css), and remember the choice
  const collapsed = chosenCollapsed || narrow;
  useEffect(() => {
    document.body.classList.add("op-sidebar");
    document.body.classList.toggle("op-sidebar-collapsed", chosenCollapsed);
    try {
      window.localStorage.setItem(STORAGE_KEY, chosenCollapsed ? "1" : "0");
    } catch {
      /* private mode: not remembered */
    }
  }, [chosenCollapsed]);
  useEffect(() => () => document.body.classList.remove("op-sidebar", "op-sidebar-collapsed"), []);

  return (
    <aside
      className={`hidden lg:flex fixed left-0 top-20 bottom-0 z-40 flex-col bg-surface-white/95 backdrop-blur-xl border-r border-surface-lavender shadow-[1px_0_8px_rgba(43,52,185,0.03)] transition-[width] duration-300 motion-reduce:transition-none ${
        collapsed ? "w-[76px]" : "w-64"
      }`}
      aria-label="Club tools"
    >
      {/* title (walkthrough screen 19, Anik: something other than the club logo) */}
      <div className={`flex items-center gap-3 border-b border-surface-lavender ${collapsed ? "justify-center px-2 py-5" : "px-5 py-5"}`}>
        <span
          className="w-11 h-11 rounded-xl bg-surface-white border border-border-subtle text-primary-container flex items-center justify-center shrink-0 shadow-[0_6px_16px_-8px_rgba(43,52,185,0.3)]"
          title={collapsed ? "Club tools" : undefined}
        >
          <HandIcon name="handyman" className="w-7 h-7" />
        </span>
        {!collapsed && (
          <div className="flex flex-col min-w-0">
            <span className="text-[14px] font-bold text-on-surface">Club tools</span>
            <span className="text-[12px] text-text-muted">Manage your club</span>
          </div>
        )}
      </div>

      <nav className={`flex-1 flex flex-col gap-1 py-4 ${collapsed ? "px-3" : "px-3"}`}>
        {OPERATOR_TOOLS.map((tool) => {
          const active = isToolActive(pathname, tool.to);
          return (
            <Link
              key={tool.to}
              to={tool.to}
              aria-current={active ? "page" : undefined}
              aria-label={collapsed ? tool.label : undefined}
              className={`group relative flex items-center gap-3 rounded-2xl text-[13px] font-semibold transition-all ${
                collapsed ? "justify-center h-12" : "px-4 h-11"
              } ${
                active
                  ? "bg-primary text-white shadow-sm hover:bg-primary-hover"
                  : "text-on-surface-variant hover:bg-surface-lavender hover:text-primary"
              }`}
            >
              <HandIcon name={tool.icon} className="w-6 h-6" />
              {!collapsed && <span className="truncate">{tool.label}</span>}
              {collapsed && (
                <span
                  className="pointer-events-none absolute left-full ml-3 px-2.5 py-1 rounded-lg bg-on-surface text-white text-xs font-semibold whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 transition-all shadow-lg"
                  role="tooltip"
                >
                  {tool.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className={`p-3 border-t border-surface-lavender hidden xl:block ${collapsed ? "xl:flex justify-center" : ""}`}>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand the side navbar" : "Collapse the side navbar"}
          title={collapsed ? "Expand" : "Collapse"}
          className={`flex items-center gap-2 rounded-2xl text-xs font-semibold text-text-muted hover:bg-surface-lavender hover:text-primary transition-colors ${
            collapsed ? "w-12 h-11 justify-center" : "w-full h-11 px-4"
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">
            {collapsed ? "keyboard_double_arrow_right" : "keyboard_double_arrow_left"}
          </span>
          {!collapsed && <span>Collapse</span>}
        </button>
        {!collapsed && (
          <a
            href="https://www.streamlinehq.com"
            target="_blank"
            rel="noopener noreferrer"
            className="block px-4 pt-1 text-[10.5px] text-text-muted/80 hover:text-primary hover:underline"
          >
            Icons by Streamline
          </a>
        )}
      </div>
    </aside>
  );
}

/**
 * Phone / tablet drawer for operators: browse links, club tools and account, sliding in from the left.
 * `links` are the top-bar links ({to, label, icon, active}); closes on Escape, outside tap and navigation.
 */
export function OperatorDrawer({ open, onClose, links, extra, footer }) {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const row = (item) => {
    const active = item.active ?? isToolActive(pathname, item.to);
    return (
      <Link
        key={item.to}
        to={item.to}
        onClick={onClose}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 px-4 h-11 rounded-2xl text-[13px] font-semibold transition-colors ${
          active ? "bg-primary text-white hover:bg-primary-hover" : "text-on-surface hover:bg-surface-lavender hover:text-primary"
        }`}
      >
        <HandIcon name={item.icon} className="w-6 h-6" />
        {item.label}
      </Link>
    );
  };

  return (
    <div className="lg:hidden fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" aria-label="Close menu" onClick={onClose} className="absolute inset-0 bg-on-surface/30 backdrop-blur-[2px] jv-fade-in" />
      <div className="absolute left-0 top-0 bottom-0 w-[86%] max-w-[320px] bg-surface-white shadow-2xl flex flex-col jv-drawer-in">
        <div className="flex items-center justify-between gap-3 px-5 h-20 border-b border-surface-lavender">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-surface-lavender flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">hub</span>
            </span>
            <span className="text-xl tracking-tight text-on-surface font-extrabold">
              JnU<span className="text-primary">Verse</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="w-9 h-9 rounded-full bg-surface-lavender flex items-center justify-center text-on-surface hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-1">
          <span className="px-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">Browse</span>
          {links.map(row)}
          <span className="px-4 pt-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">Club tools</span>
          {OPERATOR_TOOLS.map(row)}
          {extra?.length > 0 && (
            <>
              <span className="px-4 pt-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">Account</span>
              {extra.map(row)}
            </>
          )}
        </div>
        {footer && <div className="p-4 border-t border-surface-lavender">{footer}</div>}
        <a
          href="https://www.streamlinehq.com"
          target="_blank"
          rel="noopener noreferrer"
          className="block px-5 pb-3 text-[10.5px] text-text-muted/80 hover:text-primary hover:underline"
        >
          Icons by Streamline
        </a>
      </div>
    </div>
  );
}
