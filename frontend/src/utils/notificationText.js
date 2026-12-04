/**
 * Notification display helpers shared by the Notifications page and the bell dropdown (walkthrough screen 16).
 * The backend writes titles such as "Robotics & Automation Club: Lab access…" (notices) and
 * "New event: Robo Soccer Challenge" (events); these split the club name onto its own line and keep times short.
 */
const EVENT_PREFIX = /^(New event|Event cancelled|Event updated):\s*/;

/** { club, title }: the club name on its own line when the notification carries one. */
export function splitNotification(notif) {
  const title = notif?.title || "";
  if (notif?.type === "notice") {
    const i = title.indexOf(": ");
    if (i > 0) return { club: title.slice(0, i), title: title.slice(i + 2) };
  }
  if (EVENT_PREFIX.test(title)) {
    // "Photography Society published an event at…" / "Cultural Forum cancelled this event."
    const m = /^(.+?) (published|cancelled)\b/.exec(notif?.message || "");
    return { club: m ? m[1] : "", title: title.replace(EVENT_PREFIX, "") };
  }
  return { club: "", title };
}

/** "Just now", "5m ago", "2h ago", "3d ago", then "Nov 26" (with the year when it isn't this year). Dhaka time. */
export function shortTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const min = Math.floor((now - date) / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    month: "short",
    day: "numeric",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  }).format(date);
}

const dhakaDay = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(d);

/** "Today", "This week" or "Earlier" (Dhaka calendar days). */
export function dateGroup(iso) {
  const date = new Date(iso);
  const now = new Date();
  if (dhakaDay(date) === dhakaDay(now)) return "Today";
  if (now - date < 7 * 24 * 3600 * 1000) return "This week";
  return "Earlier";
}

/** The small "where it opens" link under each notification. */
export function openLabel(type, role) {
  if (type?.startsWith("event_")) return "View event";
  if (type === "notice") return "View notice";
  if (type === "membership_update") return role === "club_operator" ? "View members" : "View My Clubs";
  if (type === "collaboration_update") return role === "club_operator" ? "View collaborations" : null;
  return null;
}
