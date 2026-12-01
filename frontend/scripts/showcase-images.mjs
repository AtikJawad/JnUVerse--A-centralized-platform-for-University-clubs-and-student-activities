/**
 * Showcase images — Week 10 showcase Phase 3
 *
 * Makes the images for the showcase dataset in backend/data/showcase/images/:
 * - Event banners (1600×900 JPEG): free photos from Unsplash (Unsplash License), downloaded already
 *   cropped to 16:9 by Unsplash's image service. The photographer of each one is listed in
 *   BANNER_PHOTOS and in images/CREDITS.md.
 * - Club covers (1600×600 JPEG): free Unsplash photos, listed in COVER_PHOTOS and images/CREDITS.md.
 * - Club logos (512×512 PNG): clean flat logos drawn here (one white Material Symbols icon and the
 *   club's short name on the club colour), rendered in headless Chrome.
 *
 * Usage (from frontend/, needs internet; logos also need Google Chrome):
 *   node scripts/showcase-images.mjs              # everything
 *   node scripts/showcase-images.mjs r1 robotics  # only these event / club keys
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

/** Clean flat logos: club colour, one white icon, short name. Colours follow the Explore Clubs categories. */
const LOGOS = {
  robotics: { color: "#3730a3", icon: "precision_manufacturing", label: "ROBOTICS" },
  debate: { color: "#6d28d9", icon: "forum", label: "DEBATE" },
  photography: { color: "#b45309", icon: "photo_camera", label: "PHOTOGRAPHY" },
  cultural: { color: "#be185d", icon: "theater_comedy", label: "CULTURAL" },
  sports: { color: "#c2410c", icon: "sports_soccer", label: "SPORTS" },
  greenearth: { color: "#047857", icon: "eco", label: "GREEN EARTH" },
};

function logoHtml(key) {
  const l = LOGOS[key];
  const size = l.label.length > 9 ? 40 : 48;
  return `<div class="logo" style="background:${l.color}">
    <div class="ring"></div>
    <span class="ms">${l.icon}</span>
    <div class="label" style="font-size:${size}px">${l.label}</div>
  </div>`;
}

const BASE = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@800&display=block">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block">
<style>
  html,body{margin:0;padding:0}
  .logo{position:relative;width:512px;height:512px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#fff}
  .ring{position:absolute;inset:28px;border-radius:50%;border:6px solid rgba(255,255,255,.9)}
  .ms{font-family:'Material Symbols Outlined';font-size:210px;line-height:1;margin-top:18px;font-variation-settings:'FILL' 1,'wght' 500,'GRAD' 0,'opsz' 48}
  .label{font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;letter-spacing:.08em;line-height:1}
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
  const only = new Set(process.argv.slice(2));
  const want = (key) => !only.size || only.has(key);
  mkdirSync(join(OUT, "logos"), { recursive: true });
  mkdirSync(join(OUT, "banners"), { recursive: true });
  mkdirSync(join(OUT, "covers"), { recursive: true });

  const events = clubs.flatMap((c) => c.events);
  const missing = events.map((e) => e.key).filter((k) => !BANNER_PHOTOS[k]);
  if (missing.length) throw new Error(`No photo chosen for: ${missing.join(", ")}`);
  for (const event of events) if (want(event.key)) await downloadBanner(event);
  for (const club of clubs) if (club.cover && want(club.key)) await downloadCover(club);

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
      await page.eval("document.fonts.ready.then(() => new Promise(r => setTimeout(r, 300)))");
      // An icon name the font does not know is drawn as plain text, much wider than tall
      const width = await page.eval("document.querySelector('.ms').getBoundingClientRect().width");
      if (width > 260) throw new Error(`${club.key}: icon "${LOGOS[club.key].icon}" not found in the font`);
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
