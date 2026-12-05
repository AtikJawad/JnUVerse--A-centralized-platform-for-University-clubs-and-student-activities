import { useCallback, useEffect, useRef } from "react";

/**
 * useMagnetic: items near the mouse are drawn toward it and grow a little, and glide back when
 * it leaves (walkthrough screen 15, My Clubs hero icons; shared with Explore Clubs at 6b).
 * One requestAnimationFrame per move; off for reduced motion; mouse only (touch never fires
 * mousemove the same way, so phones keep the plain float).
 *
 * Put `onMouseMove` / `onMouseLeave` on the area, and `ref={(el) => (itemRefs.current[i] = el)}`
 * on an outer wrapper of each item (with a transform transition), so an inner float keeps running.
 *
 * @param {number} count   how many items
 * @param {{radius?: number, max?: number, strength?: number, grow?: number}} options
 *   radius: px the pull reaches; max: px an item moves at most; strength: share of the distance
 *   followed; grow: extra scale at the closest point.
 */
export default function useMagnetic(count, { radius = 320, max = 56, strength = 0.45, grow = 0.25 } = {}) {
  const itemRefs = useRef([]);
  const frame = useRef(0);

  const onMouseLeave = useCallback(() => {
    cancelAnimationFrame(frame.current);
    itemRefs.current.forEach((el) => {
      if (el) el.style.transform = "translate3d(0, 0, 0) scale(1)";
    });
  }, []);

  const onMouseMove = useCallback(
    (e) => {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      const { clientX, clientY } = e;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        itemRefs.current.slice(0, count).forEach((el) => {
          if (!el || el.offsetParent === null) return; // hidden on this screen size
          const r = el.getBoundingClientRect();
          // measure from the item's resting place (undo the current pull)
          const m = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(el.style.transform || "");
          const cx = r.left + r.width / 2 - (m ? parseFloat(m[1]) : 0);
          const cy = r.top + r.height / 2 - (m ? parseFloat(m[2]) : 0);
          const dx = clientX - cx;
          const dy = clientY - cy;
          const pull = Math.max(0, 1 - Math.hypot(dx, dy) / radius);
          const tx = Math.max(-max, Math.min(max, dx * pull * strength));
          const ty = Math.max(-max, Math.min(max, dy * pull * strength));
          el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${(1 + pull * grow).toFixed(3)})`;
        });
      });
    },
    [count, radius, max, strength, grow]
  );

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { itemRefs, onMouseMove, onMouseLeave };
}
