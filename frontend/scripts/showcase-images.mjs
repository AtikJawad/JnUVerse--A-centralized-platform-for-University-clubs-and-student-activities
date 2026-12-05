/**
 * Showcase images — Week 10 showcase Phase 3
 *
 * Makes the images for the showcase dataset in backend/data/showcase/images/:
 * - Event banners (1600×900 JPEG): free photos from Unsplash (Unsplash License), downloaded already
 *   cropped to 16:9 by Unsplash's image service. The photographer of each one is listed in
 *   BANNER_PHOTOS and in images/CREDITS.md.
 * - Club covers (1600×600 JPEG): free Unsplash photos, listed in COVER_PHOTOS and images/CREDITS.md.
 * - Club logos (512×512 PNG): hand-drawn logos made here (walkthrough screen 20, Anik): white background,
 *   a hand-drawn ring and a coloured hand-drawn picture in the club colour, rendered in headless Chrome.
 *   Pictures: Streamline Freehand (CC BY 4.0) for debate, photography, cultural and sports; the robot head
 *   and the sprout are original drawings made for JnUVerse.
 *
 * Usage (from frontend/, needs internet; logos also need Google Chrome):
 *   node scripts/showcase-images.mjs              # everything
 *   node scripts/showcase-images.mjs r1 robotics  # only these event / club keys
 *   node scripts/showcase-images.mjs --logos-only # only the club logos (no photo downloads)
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { launchChrome } from "./lib/cdp.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DATA = join(ROOT, "backend/data/showcase");
const OUT = join(DATA, "images");
const { clubs } = JSON.parse(readFileSync(join(DATA, "clubs.json"), "utf8"));

/**
 * One free Unsplash photo per event: [image id on images.unsplash.com, photographer, photo page id, crop].
 * crop is how Unsplash picks the 16:9 part: "entropy" (busiest area, default) or "center".
 * Only images.unsplash.com photos are used (paid "Unsplash+" photos live on plus.unsplash.com).
 */
export const BANNER_PHOTOS = {
  r1: ["photo-1643199329419-1e46bbacf76c", "RUT MIIT", "QsdV1KhCqys"],
  r2: ["photo-1553406830-ef2513450d76", "Harrison Broadbent", "fZB51omnY_Y"],
  r3: ["photo-1655393001768-d946c97d6fd1", "ZHENYU LUO", "kE0JmtbvXxM"],
  r4: ["photo-1527612820672-5b56351f7346", "Hung Nguyen Phi", "5Bo6OfopSi0"],
  r5: ["photo-1494261951946-b0c26b70410c", "Quilia", "LrL45dXXvJ8"],
  d1: ["photo-1515187029135-18ee286d815b", "Antenna", "cw-cj_nFa14"],
  d2: ["photo-1544531586-fde5298cdd40", "Miguel Henriques", "RfiBK6Y_upQ"],
  d3: ["photo-1735679356705-7c06b780c7a4", "Zac Bowling", "Gi-HOiLMx7o"],
  p1: ["photo-1486684630165-abf69eea2cab", "Allef Vinicius", "Gkd1vH2EEIU"],
  p2: ["photo-1567985944845-cb4d1e598822", "Josh Power", "FWoH2qhLb5I"],
  p3: ["photo-1671250058996-08014fab4bf0", "Albert Stoynov", "PGZwY8mi6Iw"],
  c1: ["photo-1614999098814-23c48ffa512d", "Gio Bartlett", "OPQ_0C_JHxM"],
  c2: ["photo-1503095396549-807759245b35", "Kyle Head", "p6rNTdAPbuk"],
  c3: ["photo-1765154017431-24b6b0fc0d16", "Jim Luo", "WCJ3IzfU3w0"],
  s1: ["photo-1674986778924-7a33c1531443", "Matthew McLennan", "p8BO9zThWV8", "center"],
  s2: ["photo-1626224583764-f87db24ac4ea", "Muktasim Azlan", "rjWfNR_AC5g"],
  s3: ["photo-1574629810360-7efbbe195018", "Emilio Garcia", "AWdCgDDedH0"],
  g1: ["photo-1779085031158-a2519daf9747", "Elly M", "hlaBPOa-pJQ"],
  g2: ["photo-1758599669406-d5179ccefcb9", "Vitaly Gariev", "NGdaKKVt4w0"],
  g3: ["photo-1569163139394-de4e5f43e5ca", "Markus Spiske", "RN14PbITnnM"],
};

/** One free Unsplash photo per club cover (1600×600): [image id, photographer, photo page id]. */
export const COVER_PHOTOS = {
  robotics: ["photo-1518314916381-77a37c2a49ae", "Jelleke Vanooteghem", "6NUlOHM40w8"],
  debate: ["photo-1475721027785-f74eccf877e2", "Kane Reinholdtsen", "LETdkk7wHQk"],
  photography: ["photo-1640522635248-f1f0d92a50a2", "Michael Myers", "Aae6qrBzcLk"],
  cultural: ["photo-1558970439-add78fc68990", "stefano stacchini", "jhPSJDhiRyQ"],
  sports: ["photo-1522778119026-d647f0596c20", "Vienna Reyes", "qCrKTET_09o"],
  greenearth: ["photo-1462143338528-eca9936a4d09", "Arnaud Mesureur", "7EqQ1s3wIAI"],
};

/** Hand-drawn logos (walkthrough screen 20): club colour, picture drawn in the club colour on white. */
const LOGOS = {
  robotics: { color: "#3730a3" },
  debate: { color: "#6d28d9" },
  photography: { color: "#b45309" },
  cultural: { color: "#be185d" },
  sports: { color: "#c2410c" },
  greenearth: { color: "#047857" },
};

/**
 * The pictures (24×24, drawn in currentColor). debate, photography, cultural and sports are from
 * "Freehand free icons" by Streamline (CC BY 4.0, @iconify-json/streamline-freehand: conversation-chat,
 * vintage-camera-polaroid, show-theater-drama, business-coaching-whistle); robotics (robot head) and
 * greenearth (sprout) are original drawings made for JnUVerse.
 */
const LOGO_DRAWINGS = {
  "robotics": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"3.3\" r=\"1.05\"/><path d=\"M12 4.4v2.5\"/><path d=\"M6.3 7.3c3.8-.5 7.6-.4 11.4.1c.6 3.2.6 6.4.1 9.6c-3.8.4-7.6.5-11.4 0c-.5-3.2-.5-6.5-.1-9.7z\"/><circle cx=\"9.4\" cy=\"11.1\" r=\"1.35\"/><circle cx=\"14.6\" cy=\"11.1\" r=\"1.35\"/><path d=\"M9.6 14.5c1.6.7 3.2.7 4.8 0\"/><path d=\"M6 10.1c-1 .1-1.6.7-1.6 1.7s.6 1.6 1.6 1.7\"/><path d=\"M18 10.1c1 .1 1.6.7 1.6 1.7s-.6 1.6-1.6 1.7\"/><path d=\"M9.6 17.1v2.2M14.4 17.1v2.2\"/><path d=\"M7.1 20.7c3.3-.5 6.6-.5 9.9 0\"/></g>",
  "debate": "<path fill=\"currentColor\" d=\"M2.588 9.893a6 6 0 0 0 2.116-.25a.34.34 0 1 0-.17-.648a5.6 5.6 0 0 1-1.866.2a1.45 1.45 0 0 1-.998-.43a6.8 6.8 0 0 1-.78-3.494a8.4 8.4 0 0 1 .24-2.555c.063-.276.213-.525.429-.709c.908-.569 5.67-.738 10.411-.659c2.831.003 5.659.193 8.465.57a4 4 0 0 1 1.697.479c.604.925.825 2.048.619 3.134a5.12 5.12 0 0 1-1.059 3.094c-.429.37-1.717.37-3.254.37c-3.473 0-8.125-.37-8.694-.15a5 5 0 0 0-1.358.908c-.718.64-1.467 1.468-1.996 1.997c-.09.08-.16.15-.23.2a.6.6 0 0 1-.06-.14a18 18 0 0 1-.399-2.326c-.06-.54-.629-.41-.629-.13s.07.699.14 1.208c.057.637.195 1.264.41 1.866a.45.45 0 0 0 .499.3c.31-.12.593-.303.828-.54c.619-.558 1.527-1.516 2.336-2.125q.342-.274.749-.44c.628-.22 6.288.51 9.672.4a5.4 5.4 0 0 0 2.685-.58a6.13 6.13 0 0 0 1.527-3.822a5.34 5.34 0 0 0-.888-3.993a4 4 0 0 0-1.966-.779A46 46 0 0 0 14.136.26C8.557.12 2.16.54 1.081 1.26C.43 1.668.073 3.005.063 4.503c0 1.906.459 4.072 1.098 4.751c.379.384.888.612 1.427.639M18.09 20.164v.3q-.145 1.218-.46 2.406l-.199-.19c-.529-.49-1.268-1.328-1.996-1.997a4.9 4.9 0 0 0-1.368-.948a14.3 14.3 0 0 0-3.134 0c-2.076.1-4.811.28-6.788.2a4.64 4.64 0 0 1-2.066-.33c-.57-.439-.998-1.856-1.158-3.294a4.8 4.8 0 0 1 .579-3.493c.173-.144.379-.244.599-.29q.604-.185 1.228-.29a.35.35 0 0 0 .289-.399a.36.36 0 0 0-.4-.28a10 10 0 0 0-1.546.34c-.27.076-.52.213-.73.4c-.788.818-.997 2.475-.927 4.092c.13 1.777.738 3.484 1.407 4.043s2.056.649 3.923.659s4.272-.15 5.99-.27a13.7 13.7 0 0 1 2.365-.11q.402.152.739.42c.798.589 1.726 1.527 2.345 2.086c.239.231.52.414.829.539a.48.48 0 0 0 .529-.28a6 6 0 0 0 .36-1.587a34 34 0 0 0 .169-1.507v-.16c.08-.25-.54-.36-.58-.06\"/><path fill=\"currentColor\" d=\"M22.751 11.68a10.3 10.3 0 0 0-3.603-.689a77 77 0 0 0-7.986 0a.3.3 0 1 0 0 .599c2.376 0 4.792.17 6.778.34c.998.09 1.937.199 2.675.309a4.9 4.9 0 0 1 1.518.36c.2.195.334.45.379.728c.236.875.344 1.78.32 2.685c.017.915-.09 1.829-.32 2.715a1.6 1.6 0 0 1-.43.858c-.293.202-.641.31-.998.31a9 9 0 0 1-1.996-.22a.343.343 0 1 0 .11.679a10 10 0 0 0 1.876.32a2.67 2.67 0 0 0 1.468-.41c.688-.469 1.218-2.336 1.297-4.232a10.2 10.2 0 0 0-.27-2.995a2.37 2.37 0 0 0-.818-1.357\"/>",
  "photography": "<path fill=\"currentColor\" d=\"M21.403 17.67a.34.34 0 0 0-.31-.37a.34.34 0 0 0-.37.31c-.12 3.362-.09 4.433-.38 4.833a51 51 0 0 0-7.256.17c-6.445.17-6.005.05-9.127.12c-.08 0-.24-.11-.31-.06c.08-2.892 0-3.933 0-4.843s-.651-.53-.651 0s0-.45-.17 4.003c0 .37-.2 1 .09 1.44a1.28 1.28 0 0 0 1 .441c2.703.07 3.003.14 4.734.15c7.006 0 6.115-.5 11.49-.5c1.52-.03 1.26-1.241 1.26-5.695\"/><path fill=\"currentColor\" d=\"M21.894 16.158c-3.303-.13-5.414.12-15.152.1c-1.571 0-4.073.16-4.173.17c-.39 0-.901 0-.831.44a.32.32 0 0 0 .35.241c5.635 0 19.015-.25 19.806-.27a.34.34 0 0 0 0-.68\"/><path fill=\"currentColor\" d=\"M17.51 18.78c-2.852.09-4.794-.17-7.425 0c-1.001.09-4.514.47-4.544.47a12 12 0 0 0-.16-1.78c-.08-.261-.66-.361-.61.09v1.81c0 .451.44.661.89.721c.28 0-.66 0 6.605-.25c1.411 0 2.472 0 4.073-.07c2.232-.23 2.262-.13 2.602-.3c.761-.39.63-1.261.51-2.362c0-.19-.71-.24-.7.14c.04 1.942-.06 1.511-1.24 1.531\"/><path fill=\"currentColor\" d=\"M23.425 13.866c-1.191-1.08-.63 1.121-.43-4.293c0-1.381 0-2.772-.05-4.143q.03-1.039-.08-2.072c-.34-1.751-1.632-1.441-3.163-1.521l-2.902-.28a34 34 0 0 1-5.645 0a51 51 0 0 0-6.175.23c-1.1 0-2.802-.19-3.442.83c-.34.551-.24.3-.17 7.086a21.6 21.6 0 0 0-.06 4.103c-.711.09-1.201.33-1.301 1.371a17.7 17.7 0 0 0 .25 3.483c.16 1.161.02 2.332 1.56 2.212a.35.35 0 0 0 .331-.36c0-.56-.73-.13-1-.53a4.7 4.7 0 0 1-.17-1.422c-.08-.66-.361-3.202 0-3.743c.08-.11.27-.1 3.072-.31c7.375-.6 13.01.22 15.902-.11c1.281-.15 2.752-.42 3.163.53c0 3.843.16 4.364-.2 4.824c-.17.21-1.221.06-1.001.61a.3.3 0 0 0 .264.206a.3.3 0 0 0 .116-.015c.18-.06.48-.06.72-.13c1.001-.31.851-2.002.861-2.733c.06-2.441.42-3.032-.45-3.823m-1.431-.54c-1.271-.12-1.051.13-4.133 0c-7.647-.22-7.336-.6-15.963.36c-.058-1.337.01-2.678.2-4.003c.11-4.834.12-5.865.12-6.005c0 .07 0-.09 0 0c0-.61.26-.71.901-.79a12 12 0 0 1 1.861-.01l4.604-.21c4.103.16 4.103.17 4.874.13a21 21 0 0 1 5.184.08c.38 0 1.791-.1 2.002.13c.45.47.31 1.781.37 2.492a45.4 45.4 0 0 1-.02 7.826M9.984.826q2.001.129 4.004 0a.35.35 0 0 0 0-.69c-2.472 0-2.442.11-4.004.1a.3.3 0 0 0 0 .59\"/><path fill=\"currentColor\" d=\"M11.396 5.21c-3.804 1-2.713 7.235 1.59 6.215c4.114-.981 2.293-7.266-1.59-6.215m2.682 4.303a2.43 2.43 0 0 1-2.943.62c-1.15-.52-1.711-3.392.49-4.153c2.012-.77 3.503 2.002 2.453 3.533m6.515.951a10.9 10.9 0 0 0-3.403.06a.303.303 0 0 0 .13.59c.89-.15 1.872.11 3.303 0a.34.34 0 1 0-.03-.65m.27-5.684a1.2 1.2 0 0 0-.9-.671a6.8 6.8 0 0 0-2.903.12c-.72.19-.77 2.752-.47 3.503c.3.75 1.62.68 2.231.72c.811 0 2.002.33 2.272-1.2a6.8 6.8 0 0 0-.23-2.473m-3.623.11a6 6 0 0 1 2.432.09a7.8 7.8 0 0 0-2.422 1.63a3.9 3.9 0 0 1-.01-1.72m2.622 2.421q-1.181.093-2.362 0a17 17 0 0 1 2.492-1.751a6.5 6.5 0 0 1-.13 1.751\"/><path fill=\"currentColor\" d=\"M7.703 4.92c-.34-1.302-1.912-.831-4.114-.581a.29.29 0 0 0-.53.15a20.4 20.4 0 0 0 0 3.223a27 27 0 0 1 0 3.192c.07 1 1.32 1.07 2.312 1c.46 0 1.791-.21 2.001-.26c.921-.23.8-1.38.79-2.05a44 44 0 0 0-.46-4.675M4.43 10.773h-.31c-.09-1.18-.48-4.794-.48-5.795h1.23l.11 5.785a3 3 0 0 1-.55.01m1.291-.11c.09-1.918.016-3.84-.22-5.745c.29 0 1.08-.09 1.3.1c.12 2.192.271 5.365.231 5.485a5.5 5.5 0 0 1-1.311.16\"/>",
  "cultural": "<g fill=\"currentColor\" fill-rule=\"evenodd\" clip-rule=\"evenodd\"><path d=\"M14.248 14.094c-.24-.882-.541-1.743-.821-2.604a8 8 0 0 0-.491-1.262a.61.61 0 0 0-.51-.33c-.233.006-.46.08-.652.21q-.424.317-.801.69c-.5.412-1.001.822-1.522 1.183a7.3 7.3 0 0 1-1.082.63a11 11 0 0 1-2.063.732a6.9 6.9 0 0 1-2.143.22c-.29 0-.59-.08-.881-.13c-.711-.15-1.412-.35-2.113-.47c-.3-.061-.631.7-.631.72q.139 1.083.44 2.133c.271 1.002.642 2.063 1.002 3.065a7.2 7.2 0 0 0 1.072 2.003a6.1 6.1 0 0 0 1.682 1.452a9.7 9.7 0 0 0 1.532.7q1.184.42 2.414.672c.32.07.73.21 1.111.27q.306.045.611 0a2 2 0 0 0 .942-.43c.461-.43.865-.919 1.201-1.453a14.6 14.6 0 0 0 1.863-3.475a6 6 0 0 0 .24-2.744a14 14 0 0 0-.4-1.782m-.881 4.246a13.5 13.5 0 0 1-1.713 3.195a6.7 6.7 0 0 1-.841 1.101c-.14.17-.329.293-.541.35a1.5 1.5 0 0 1-.46 0c-.331-.06-.662-.16-.932-.21a18 18 0 0 1-1.893-.48a9.5 9.5 0 0 1-1.792-.721a5.2 5.2 0 0 1-1.523-1.232a6.3 6.3 0 0 1-1.001-1.723c-.38-1.001-.771-2.003-1.072-3.004a12 12 0 0 1-.44-2.003c.68.14 1.362.35 2.003.5q.495.115 1.001.161c.799.077 1.604.02 2.384-.17c.77-.168 1.521-.413 2.243-.731a8.4 8.4 0 0 0 1.212-.661c.56-.36 1.091-.781 1.622-1.192c.14-.11.33-.3.53-.46q.17.374.391.72c.25.862.521 1.723.751 2.594q.227.847.36 1.713a5 5 0 0 1-.29 2.253\"/><path d=\"M9.53 18.77a2.6 2.6 0 0 0-.84.07c-.28.058-.545.17-.781.331c-.542.378-.927.94-1.082 1.582a.28.28 0 0 0 .15.37a.29.29 0 0 0 .37-.15a2.22 2.22 0 0 1 1.072-.89q.28-.115.571-.19a3.25 3.25 0 0 1 2.003.07a.324.324 0 0 0 .471-.257a.32.32 0 0 0-.17-.315a3.67 3.67 0 0 0-1.763-.62m1.803-3.996a1.26 1.26 0 0 1-.872.51l-.26.07c-.243.064-.5.046-.731-.05a.284.284 0 1 0-.36.441a1.6 1.6 0 0 0 1.07.641c.196.028.395.011.582-.05c.182-.052.353-.14.5-.26a1.87 1.87 0 0 0 .661-1.002a.32.32 0 0 0-.16-.43a.33.33 0 0 0-.43.13m-4.116 1.322a.32.32 0 0 0-.451 0c-.44.278-.95.427-1.472.43h-.44a3.1 3.1 0 0 1-1.112-.15a.29.29 0 1 0-.28.5c.362.328.798.561 1.271.682q.326.052.65 0a2.3 2.3 0 0 0 .602-.14a3.2 3.2 0 0 0 1.161-.872a.31.31 0 0 0 .07-.45M23.25 2.367a1 1 0 0 0-.87-.691a5 5 0 0 0-1.553.33a6 6 0 0 1-1.392.13a9.5 9.5 0 0 1-1.432-.13a9 9 0 0 1-1.462-.43A18 18 0 0 1 14.418.574a3.6 3.6 0 0 0-1.362-.57a1.12 1.12 0 0 0-.821.27a1.33 1.33 0 0 0-.38.7c-.12.451-.16 1.002-.211 1.303l-.23 1.492l-.701 4.586a.28.28 0 0 0 .135.285a.3.3 0 0 0 .105.036a.28.28 0 0 0 .32-.24l.882-4.537l.29-1.462c.05-.22.1-.671.2-1.072q.046-.197.16-.36c.12-.09.271 0 .411 0q.374.156.711.38q.887.555 1.833 1.002c.64.303 1.312.535 2.003.69q.803.165 1.622.191a6.5 6.5 0 0 0 1.653-.14c.27-.06.63-.25 1.001-.33c.09 0 .18-.08.22 0c.16.463.188.963.08 1.441c-.12.892-.42 1.843-.57 2.514s-.32 1.813-.601 2.744a4.9 4.9 0 0 1-.731 1.522a4.5 4.5 0 0 1-.821.811a10 10 0 0 1-1.563.942q-.554.293-1.141.51a1.8 1.8 0 0 1-.701.12a.32.32 0 0 0-.36.281a.31.31 0 0 0 .28.36a2.5 2.5 0 0 0 1-.12q.639-.209 1.243-.5a11 11 0 0 0 1.712-1.002c.373-.265.71-.578 1.002-.931a5.8 5.8 0 0 0 .921-1.743c.31-.93.5-1.952.711-2.774q.487-1.502.721-3.064a3.34 3.34 0 0 0-.19-1.542\"/><path d=\"M13.096 5.371a1.85 1.85 0 0 1 .821.15l.26.13l.401.2c.37.194.708.444 1.002.742a.33.33 0 0 0 .45.08a.34.34 0 0 0 .08-.46a3.9 3.9 0 0 0-.75-1.072a2.3 2.3 0 0 0-.481-.35a1.8 1.8 0 0 0-.591-.211a2.15 2.15 0 0 0-1.382.25a.28.28 0 0 0-.19.35a.29.29 0 0 0 .38.191m5.538 1.763q.322-.315.711-.541a3 3 0 0 1 .37-.22a2 2 0 0 1 .291-.13c.213-.083.443-.114.671-.09a.31.31 0 0 0 .33-.141a.33.33 0 0 0-.2-.42a1.9 1.9 0 0 0-1.412-.21q-.184.047-.35.14a2 2 0 0 0-.42.34c-.242.294-.42.635-.522 1.001a.29.29 0 1 0 .501.28zm-1.782 3.786a3.6 3.6 0 0 0 1.572-.562a.31.31 0 0 0 .16-.42a.32.32 0 0 0-.43-.17a3.1 3.1 0 0 1-1.833 0a5 5 0 0 1-.511-.14a5 5 0 0 1-1.252-.551a.29.29 0 0 0-.495.2a.28.28 0 0 0 .085.2c.333.44.748.81 1.221 1.092c.22.117.457.201.701.25c.254.072.518.105.781.1\"/></g>",
  "sports": "<path fill=\"currentColor\" d=\"M12.916 13.434a3.1 3.1 0 0 1 2.324-.762a.282.282 0 1 0 .07-.561a3.75 3.75 0 0 0-2.845.752a4.16 4.16 0 0 0-1.613 2.554a4.4 4.4 0 0 0 .29 2.656a2.75 2.75 0 0 0 1.403 1.322c.926.39 1.953.467 2.926.22a5 5 0 0 0 2.475-1.462a3.5 3.5 0 0 0 .952-2.786a3.35 3.35 0 0 0-1.523-2.444a.33.33 0 0 0-.441.09a.31.31 0 0 0 .09.44a2.594 2.594 0 0 1 .27 4.008a4.33 4.33 0 0 1-2.063 1.103a3.7 3.7 0 0 1-2.265-.2a1.77 1.77 0 0 1-1.002-1.113a3.8 3.8 0 0 1-.17-1.743a3.34 3.34 0 0 1 1.122-2.074\"/><path fill=\"currentColor\" d=\"M23.637 17.16a1.87 1.87 0 0 0-1.814-.8q-.205.028-.4.09a5.87 5.87 0 0 0-1.213-4.259c-.99-1.15-2.28-2-3.727-2.455a48 48 0 0 0-6.292-1.292a31 31 0 0 0-4.178-.531a39 39 0 0 0-4.188-.07a.31.31 0 0 0-.283.442a.32.32 0 0 0 .303.189q2.087-.03 4.168.15c.851.07 1.703.18 2.525.32a5 5 0 0 0-.271 1.003a.84.84 0 0 0 .16.611c.204.251.475.439.782.541q.824.225 1.673.31q.333.067.671.08a1 1 0 0 0 .481-.16c.213-.16.379-.375.481-.62q.185-.491.29-1.003c1.16.188 2.3.48 3.407.872a7.1 7.1 0 0 1 3.257 2.204a5 5 0 0 1 .871 4.008a5.63 5.63 0 0 1-2.164 3.587c-.587.4-1.247.68-1.944.822a6.8 6.8 0 0 1-2.154.15a5.85 5.85 0 0 1-2.464-.752a4.84 4.84 0 0 1-1.834-1.763a7 7 0 0 1-.782-1.603a4.1 4.1 0 0 1-.17-1.713a.41.41 0 0 0-.26-.441L.722 12.36c0-.2.06-2.825.06-2.825a.27.27 0 0 0-.27-.29a.28.28 0 0 0-.28.27l-.15 2.154q-.061.399-.081.802a.39.39 0 0 0 .22.38l7.695 3.006a5.1 5.1 0 0 0 .18 1.744c.195.645.475 1.262.832 1.833a5.94 5.94 0 0 0 2.094 2.114a7 7 0 0 0 2.886.922c.827.078 1.662.03 2.475-.14a6.8 6.8 0 0 0 2.334-1.002c.416-.3.79-.654 1.112-1.052l.12.2a1.5 1.5 0 0 0 1.002.601c.299.031.6.011.892-.06a3 3 0 0 0 1.273-.631c.388-.333.665-.777.791-1.272a2.45 2.45 0 0 0-.27-1.954m-11.823-7.013c-.08.14-.1.411-.23.37l-1.914-.38a1.5 1.5 0 0 1-.561-.16c0-.611.14-.591.1-.942c.27.06.55.1.821.15c.652.15 1.343.27 2.004.401a6 6 0 0 1-.22.591zm11.131 8.707a1.6 1.6 0 0 1-.46.772a2.2 2.2 0 0 1-.822.53a2 2 0 0 1-.481.12a.9.9 0 0 1-.4-.06a.9.9 0 0 1-.251-.19a2.3 2.3 0 0 1-.24-.3a7.1 7.1 0 0 0 1.001-2.575h.08q.223-.055.451-.05a1.11 1.11 0 0 1 1.002.6a1.5 1.5 0 0 1 .12 1.153M9.37 3.735c.12.07.25.12.3.16a.7.7 0 0 1 .21.36q.107.35.14.712a.32.32 0 0 0 .301.34a.32.32 0 0 0 .33-.3c.091-.387.115-.787.07-1.182a1.4 1.4 0 0 0-.3-.631c-.09-.09-.52-.2-.701-.34q.03-.105.08-.201c.14-.26.3-.501.41-.712a.28.28 0 0 0-.06-.39a.27.27 0 0 0-.39.06c-.2.19-.491.41-.721.641a2.2 2.2 0 0 0-.311.44a.67.67 0 0 0 .21.742q.196.18.431.3m3.938 2.376a7.6 7.6 0 0 0 1.663-.812a1.3 1.3 0 0 0 .551-1.002a1.4 1.4 0 0 0-.15-.491l1.663-.842a.28.28 0 0 0 .2-.34a.29.29 0 0 0-.35-.2l-1.854.39q-.27.07-.531.17a.6.6 0 0 0-.3.381a.9.9 0 0 0 0 .431q.06.206.17.39c0 .06.1.11.11.171c.01.06 0 .11-.08.17a2.4 2.4 0 0 1-.36.351c-.372.28-.782.511-1.003.671a.31.31 0 0 0-.14.421a.32.32 0 0 0 .41.14\"/>",
  "greenearth": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21.2c.1-3.6-.1-6.9.1-10.6\"/><path d=\"M11.9 13.4c-3.4.1-6.2-2.1-6.9-5.9c3.7-.2 6.4 2.1 6.9 5.9z\"/><path d=\"M11.7 12.4c-1.7-1-3.4-2.3-5-3.6\"/><path d=\"M12.2 10.9c2.9-.2 5.9-2.4 6.6-6.3c-3.7.1-6.2 2.4-6.6 6.3z\"/><path d=\"M12.6 9.6c1.8-.9 3.4-2.3 4.9-3.8\"/><path d=\"M6.4 21.3c3.1-.6 8.2-.5 11.3.1\"/><path d=\"M8.4 20.8l-.6-1.3M15.9 20.8l.7-1.2\"/></g>"
};

/** A wobbly hand-drawn circle (same every time for the same seed). */
function roughRing(r, seed, c = 256) {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280), s / 233280);
  const n = 30;
  const start = rnd() * Math.PI * 2;
  const pts = [];
  for (let i = 0; i <= n + 2; i++) {
    const a = start + (i / n) * Math.PI * 2;
    const rr = r + (rnd() - 0.5) * 12;
    pts.push([c + Math.cos(a) * rr, c + Math.sin(a) * rr]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1];
    const [qx, qy] = pts[i];
    d += ` Q${px.toFixed(1)} ${py.toFixed(1)} ${((px + qx) / 2).toFixed(1)} ${((py + qy) / 2).toFixed(1)}`;
  }
  return d;
}

function logoHtml(key) {
  const { color } = LOGOS[key];
  const seed = key.length * 7;
  return `<div class="logo">
    <svg class="ring" viewBox="0 0 512 512" width="512" height="512">
      <path d="${roughRing(212, seed)}" stroke="${color}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".92"/>
      <path d="${roughRing(199, seed + 11)}" stroke="${color}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".5"/>
    </svg>
    <div class="blob" style="background:${color}1c"></div>
    <svg class="pic" viewBox="0 0 24 24" width="300" height="300" style="color:${color}">${LOGO_DRAWINGS[key]}</svg>
  </div>`;
}

const BASE = `<!doctype html><html><head><meta charset="utf-8">
<style>
  html,body{margin:0;padding:0;background:#fff}
  .logo{position:relative;width:512px;height:512px;display:flex;align-items:center;justify-content:center;background:#fff}
  .ring{position:absolute;inset:0}
  .blob{position:absolute;width:300px;height:276px;border-radius:46% 54% 42% 58% / 52% 44% 56% 48%;top:118px;left:106px;transform:rotate(-8deg)}
  .pic{position:relative}
</style></head><body><div id="stage"></div></body></html>`;

async function downloadCover(club) {
  const [id] = COVER_PHOTOS[club.key];
  const url = `https://images.unsplash.com/${id}?w=1600&h=600&fit=crop&crop=entropy&q=80&fm=jpg`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${club.key}: cover download failed (${res.status}) ${url}`);
  writeFileSync(join(OUT, club.cover), Buffer.from(await res.arrayBuffer()));
  console.log("saved", club.cover);
}

async function downloadBanner(event) {
  const [id, , , crop = "entropy"] = BANNER_PHOTOS[event.key];
  // Unsplash's image service crops to exactly 1600×900 around the most interesting part of the photo
  const url = `https://images.unsplash.com/${id}?w=1600&h=900&fit=crop${crop === "center" ? "" : `&crop=${crop}`}&q=80&fm=jpg`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${event.key}: download failed (${res.status}) ${url}`);
  writeFileSync(join(OUT, event.banner), Buffer.from(await res.arrayBuffer()));
  console.log("saved", event.banner);
}

async function main() {
  const logosOnly = process.argv.includes("--logos-only");
  const only = new Set(process.argv.slice(2).filter((a) => !a.startsWith("--")));
  const want = (key) => !only.size || only.has(key);
  mkdirSync(join(OUT, "logos"), { recursive: true });
  mkdirSync(join(OUT, "banners"), { recursive: true });
  mkdirSync(join(OUT, "covers"), { recursive: true });

  const events = clubs.flatMap((c) => c.events);
  const missing = events.map((e) => e.key).filter((k) => !BANNER_PHOTOS[k]);
  if (missing.length) throw new Error(`No photo chosen for: ${missing.join(", ")}`);
  if (!logosOnly) {
    for (const event of events) if (want(event.key)) await downloadBanner(event);
    for (const club of clubs) if (club.cover && want(club.key)) await downloadCover(club);
  }

  const logoClubs = clubs.filter((c) => want(c.key));
  if (!logoClubs.length) return;
  const basePath = join(tmpdir(), "jnuverse-showcase-logos.html");
  writeFileSync(basePath, BASE);
  const { page, close } = await launchChrome({ port: 9341 });
  try {
    await page.setViewport(512, 512, false);
    await page.goto(`file://${basePath}`, 1500);
    for (const club of logoClubs) {
      await page.eval(`document.getElementById('stage').innerHTML = ${JSON.stringify(logoHtml(club.key))}`);
      await page.eval("new Promise(r => setTimeout(r, 300))");
      if (!LOGO_DRAWINGS[club.key]) throw new Error(`${club.key}: no logo drawing`);
      const { data } = await page.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 512, height: 512, scale: 1 } });
      writeFileSync(join(OUT, club.logo), Buffer.from(data, "base64"));
      console.log("saved", club.logo);
    }
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
