import PropTypes from "prop-types";
import DialogA11y from "./DialogA11y";

/**
 * A modern JnUVerse "Are you sure?" dialog (walkthrough screen 13), instead of the browser's plain confirm box.
 * Centred card that pops in, an icon (or an image such as the club's logo with a small badge), a centred title
 * and message, and two full-width buttons. Escape, the backdrop and Cancel close it; focus stays inside.
 */
export default function ConfirmDialog({
  icon, image, title, body, children, confirmLabel, cancelLabel = "Cancel", onConfirm, onCancel, busy = false, danger = true,
}) {
  const close = () => {
    if (!busy) onCancel();
  };
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4 bg-[#141733]/45 backdrop-blur-sm jv-fade-in" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-sm rounded-[28px] bg-surface-white px-6 pt-7 pb-6 shadow-[0_30px_70px_-20px_rgba(20,23,51,0.45)] text-center jv-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogA11y onClose={close} />
        <div className="relative mx-auto w-16 h-16 mb-4">
          {image ? (
            <img src={image} alt="" className="w-16 h-16 rounded-2xl object-cover shadow-md" />
          ) : (
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${danger ? "bg-rose-50 text-rose-600" : "bg-surface-lavender text-primary"}`}>
              <span className="material-symbols-outlined text-[32px]">{icon}</span>
            </div>
          )}
          {image && (
            <span className={`absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full flex items-center justify-center text-white ring-4 ring-white ${danger ? "bg-rose-500" : "bg-primary"}`}>
              <span className="material-symbols-outlined text-[16px]">{icon}</span>
            </span>
          )}
        </div>
        <h3 id="confirm-dialog-title" className="text-lg font-bold text-on-surface tracking-tight">{title}</h3>
        <p className="text-sm text-text-muted mt-2 leading-relaxed">{body}</p>
        {children && <div className="mt-4 text-left">{children}</div>}
        <div className="grid grid-cols-2 gap-2.5 mt-6">
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className="h-11 rounded-full bg-surface-lavender text-on-surface text-sm font-semibold hover:bg-surface-variant transition-colors disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`h-11 rounded-full text-white text-sm font-bold shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:hover:translate-y-0 ${
              danger ? "bg-rose-600 hover:bg-rose-700" : "bg-primary hover:bg-primary-hover"
            }`}
          >
            {busy ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

ConfirmDialog.propTypes = {
  icon: PropTypes.string.isRequired,
  image: PropTypes.string,
  title: PropTypes.string.isRequired,
  body: PropTypes.node.isRequired,
  children: PropTypes.node,
  cancelLabel: PropTypes.string,
  confirmLabel: PropTypes.string.isRequired,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  busy: PropTypes.bool,
  danger: PropTypes.bool,
};
