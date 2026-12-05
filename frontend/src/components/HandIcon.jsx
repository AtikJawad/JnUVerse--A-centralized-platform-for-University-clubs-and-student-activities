import { HAND_ICON_BODIES } from "../assets/handIcons";

/**
 * HandIcon (walkthrough screen 19, Anik): a hand-drawn Streamline Freehand icon for one of our usual
 * Material Symbols names, drawn in the current text colour. Names without a good drawing fall back to the
 * Material Symbols icon, so a swap is always safe. Trial: the operator Overview and side navbar.
 *
 * @param {string} name       Material Symbols name we already use, e.g. "groups", "campaign"
 * @param {string} className  size and colour, e.g. "w-7 h-7 text-primary"
 */
const HAND_ICON_MAP = {
  // own names (no Material icon behind them), added for the Notices cards (walkthrough screen 25)
  hand_clock: "time-clock-circle",
  hand_bin: "delete-bin-2",
  hand_eye: "view-eye-1",
  hand_pencil: "edit-pencil",
  groups: "business-management-team-up",
  favorite: "messages-people-woman-heart",
  event: "calendar-date",
  event_note: "calendar-date",
  event_upcoming: "calendar-date",
  event_available: "calendar-date",
  calendar_month: "calendar-date",
  how_to_reg: "form-edition-clipboard-check",
  star: "task-list-clipboard-favorite-star",
  reviews: "task-list-clipboard-favorite-star",
  campaign: "share-megaphone",
  handshake: "business-deal-handshake",
  insights: "analytics-board-graph-line",
  add_circle: "add-sign-bold",
  edit: "content-paper-edit",
  edit_note: "content-paper-edit",
  notifications: "alert-alarm-bell",
  warning: "alerts-warning-triangle",
  error: "alerts-warning-triangle",
  lock: "lock-circle",
  shield_lock: "lock-circle",
  verified_user: "lock-circle",
  check_circle: "form-validation-check-square-1",
  task_alt: "form-validation-check-square-1",
  block: "delete-disable-block-1",
  cancel: "delete-disable-block-1",
  cloud_off: "cloud-disable",
  school: "design-process-drawing-board-education",
  travel_explore: "worldwide-web-location-pin",
  public: "worldwide-web-location-pin",
  rocket_launch: "product-launch-go-sign",
  mail: "envelope-letter-front",
  search: "search-magnifier",
  manage_search: "search-magnifier",
  hourglass_top: "time-hourglass-triangle",
  pending_actions: "time-hourglass-triangle",
  logout: "login-rectangle",
  handyman: "design-tool-brush-ruler",
  cloud_upload: "upload-brackets",
  terminal: "file-code",
  code: "file-code",
  photo_camera: "camera-mode-photo",
  theater_comedy: "microphone-karaoke-1",
  volunteer_activism: "plugin-hands-puzzle",
  record_voice_over: "conversation-chat",
  forum: "conversation-chat",
  // roll-out (walkthrough screen 19): more of the names our tiles use
  login: "login-rectangle",
  hotel_class: "task-list-clipboard-favorite-star",
  error_outline: "alerts-warning-triangle",
  done_all: "form-validation-check-square-1",
  inbox: "envelope-letter-front",
  send: "envelope-letter-front",
  mark_email_read: "envelope-letter-front",
  event_busy: "calendar-date",
  calendar_today: "calendar-date",
  policy: "lock-circle",
  shield: "lock-circle",
  delete_forever: "delete-disable-block-1",
  menu_book: "design-process-drawing-board-education",
  music_note: "microphone-karaoke-1",
  mic: "microphone-karaoke-1",
  eco: "plugin-hands-puzzle",
  palette: "design-tool-brush-ruler",
  person_add: "business-management-team-up",
};

export default function HandIcon({ name, className = "w-6 h-6" }) {
  const body = HAND_ICON_BODIES[HAND_ICON_MAP[name]];
  if (!body) {
    // no hand-drawn match: today's icon, same size box
    return (
      <span className={`material-symbols-outlined inline-flex items-center justify-center leading-none ${className}`} aria-hidden="true">
        {name}
      </span>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
      focusable="false"
      // static drawings bundled with the app (src/assets/handIcons.js), never user content
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}
