/*
 * Captures des sites en ligne, pour les aperçus des projets.
 *
 * Ouvre chaque site, en vrai, sur ordinateur et sur téléphone, et enregistre :
 *   assets/projects/<slug>/live-desktop.jpg
 *   assets/projects/<slug>/live-mobile.jpg
 * Une empreinte du contenu de chaque page est gardée dans assets/projects/captures.json :
 * si le site n'a pas changé depuis la dernière fois, les images ne sont pas réécrites
 * (pas de commit inutile). « --force » refait tout.
 *
 * Lancé chaque jour par .github/workflows/captures.yml, ou à la main :
 *   cd scripts/captures && npm install && npx playwright install chromium && node capture.js
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { chromium } = (() => {
  try { return require("playwright"); } catch { return require("playwright-core"); }
})();

const SITES = [
  { slug: "edu-benin", url: "https://edu-benin.vercel.app/" },
  { slug: "egc", url: "https://elitegeniecivil.com/" },
  { slug: "hackticles", url: "https://hackticles.vercel.app/" },
];
const VIEWS = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const ROOT = path.resolve(__dirname, "../..");
const STATE = path.join(ROOT, "assets/projects/captures.json");
const force = process.argv.includes("--force");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Ce qui décrit le contenu visible : texte, images, feuilles de style et scripts (noms hachés à chaque build).
async function fingerprint(page) {
  const data = await page.evaluate(() => [
    document.body ? document.body.innerText.replace(/\s+/g, " ") : "",
    [...document.images].map((i) => i.currentSrc || i.src).join("|"),
    [...document.querySelectorAll('link[rel="stylesheet"], script[src]')].map((e) => e.href || e.src).join("|"),
  ].join("\n"));
  return crypto.createHash("sha256").update(data).digest("hex").slice(0, 16);
}

(async () => {
  const state = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, "utf8")) : {};
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  let changed = 0;
  for (const site of SITES) {
    const dir = path.join(ROOT, "assets/projects", site.slug);
    fs.mkdirSync(dir, { recursive: true });
    const shots = {};
    let print = null;
    try {
      for (const [view, opts] of Object.entries(VIEWS)) {
        const ctx = await browser.newContext({ ...opts, reducedMotion: "reduce", locale: "fr-FR" });
        const page = await ctx.newPage();
        await page.goto(site.url, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
        await wait(3000);
        if (view === "desktop") print = await fingerprint(page);
        shots[view] = await page.screenshot({ type: "jpeg", quality: 80 });
        await ctx.close();
      }
    } catch (e) {
      console.error(`✗ ${site.slug} : ${e.message} (captures précédentes conservées)`);
      continue;
    }
    const files = ["desktop", "mobile"].map((v) => path.join(dir, `live-${v}.jpg`));
    const same = state[site.slug] && state[site.slug].fingerprint === print && files.every((f) => fs.existsSync(f));
    if (same && !force) {
      console.log(`= ${site.slug} : inchangé`);
      continue;
    }
    fs.writeFileSync(files[0], shots.desktop);
    fs.writeFileSync(files[1], shots.mobile);
    state[site.slug] = { url: site.url, fingerprint: print, captured: new Date().toISOString().slice(0, 10) };
    changed++;
    console.log(`✓ ${site.slug} : nouvelles captures`);
  }
  await browser.close();
  fs.writeFileSync(STATE, JSON.stringify(state, null, 2) + "\n");
  console.log(changed ? `${changed} site(s) mis à jour` : "rien à mettre à jour");
})();
