/**
 * Event banner helpers — Week 7 Stage 2
 *
 * Returns an inline style that paints the event banner over an existing
 * gradient cover, with a tint so the text on top stays readable.
 * Returns undefined when there is no banner, so the gradient placeholder shows.
 *
 * @param {string|null} url - `event.banner` from the backend
 * @param {"dark"|"light"} [tone] - "dark" for covers with white text, "light" for cards (clear photo, faded bottom)
 */
export function bannerStyle(url, tone = "dark") {
  if (!url) return undefined;
  // "light" (event cards): the photo stays clear, with a soft dark fade at the bottom for the white label
  const tint =
    tone === "light"
      ? "linear-gradient(rgba(15, 23, 42, 0) 45%, rgba(15, 23, 42, 0.6))"
      : "linear-gradient(rgba(15, 23, 42, 0.25), rgba(15, 23, 42, 0.7))";
  return {
    backgroundImage: `${tint}, url("${encodeURI(url)}")`,
    backgroundSize: "cover",
    backgroundPosition: "center",
  };
}
