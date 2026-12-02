import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8"
};

const server = createServer((request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const file = resolve(root, relative);
    if (file !== root && !file.startsWith(root + sep)) {
      response.writeHead(403).end("Forbidden");
      return;
    }
    const stat = statSync(file);
    if (!stat.isFile()) {
      response.writeHead(404).end("Not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type": mime[extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

const fs = await import("node:fs/promises");
await fs.mkdir("layout-artifacts", { recursive: true });
await new Promise(resolveListen => server.listen(4173, "127.0.0.1", resolveListen));

const viewports = [
  { name: "phone-320", width: 320, height: 780 },
  { name: "phone-375", width: 375, height: 812 },
  { name: "phone-430", width: 430, height: 900 },
  { name: "phone-540", width: 540, height: 900 },
  { name: "breakpoint-560", width: 560, height: 900 },
  { name: "tablet-760", width: 760, height: 1024 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "tablet-900", width: 900, height: 1024 },
  { name: "laptop-1000", width: 1000, height: 800 },
  { name: "laptop-1024", width: 1024, height: 800 },
  { name: "breakpoint-1100", width: 1100, height: 850 },
  { name: "desktop-1280", width: 1280, height: 900 },
  { name: "desktop-1440", width: 1440, height: 900 }
];

const results = [];
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of viewports) {
    for (const theme of ["dark", "light"]) {
    const page = await browser.newPage({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      serviceWorkers: "block"
    });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme });
    await page.addInitScript(value => {
      localStorage.setItem("saoyad-studio-theme", value);
    }, theme);
    const pageErrors = [];
    const requestFailures = [];
    page.on("pageerror", error => pageErrors.push({ message: error.message, stack: error.stack || "" }));
    page.on("requestfailed", request => {
      const url = request.url();
      if (url.startsWith("http://127.0.0.1:4173/")) {
        requestFailures.push({ url, error: request.failure()?.errorText || "request failed" });
      }
    });

    await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(700);
    await Promise.race([
      page.evaluate(() => document.fonts?.ready),
      page.waitForTimeout(2500)
    ]);

    await page.evaluate(async () => {
      const step = Math.max(360, Math.floor(innerHeight * 0.75));
      const maximum = document.documentElement.scrollHeight;
      for (let y = 0; y < maximum; y += step) {
        scrollTo(0, y);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      scrollTo(0, 0);
      await new Promise(resolve => requestAnimationFrame(resolve));
    });

    const metrics = await page.evaluate(() => {
      const visible = element => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" &&
          Number(style.opacity) > 0 && rect.width > 2 && rect.height > 2;
      };
      const label = element => {
        if (element.id) return "#" + element.id;
        const classes = (typeof element.className === "string" ? element.className : "")
          .trim().split(/\s+/).filter(Boolean).slice(0, 2);
        return classes.length ? "." + classes.join(".") : element.tagName.toLowerCase();
      };
      const root = document.documentElement;
      const overflow = {
        viewport: innerWidth,
        document: root.scrollWidth,
        amount: Math.max(0, root.scrollWidth - innerWidth)
      };

      const collisions = [];
      const parents = [...document.querySelectorAll("body *")].filter(parent => {
        const display = getComputedStyle(parent).display;
        return display === "grid" || display === "inline-grid" ||
          display === "flex" || display === "inline-flex";
      });
      for (const parent of parents) {
        const children = [...parent.children].filter(child => {
          if (!visible(child)) return false;
          const position = getComputedStyle(child).position;
          return position !== "absolute" && position !== "fixed";
        });
        if (children.length < 2) continue;
        for (let i = 0; i < children.length; i++) {
          const a = children[i].getBoundingClientRect();
          for (let j = i + 1; j < children.length; j++) {
            const b = children[j].getBoundingClientRect();
            const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (overlapX > 3 && overlapY > 3) {
              collisions.push({
                parent: label(parent),
                first: label(children[i]),
                second: label(children[j]),
                overlap: { x: Math.round(overlapX), y: Math.round(overlapY) }
              });
            }
          }
        }
      }

      const outside = [...document.querySelectorAll("body *")].filter(element => {
        if (!visible(element)) return false;
        const style = getComputedStyle(element);
        if (style.position === "absolute" || style.position === "fixed") return false;
        if (element.closest(".ticker")) return false; // moving ticker content intentionally extends beyond its clipped strip
        const rect = element.getBoundingClientRect();
        return rect.left < -2 || rect.right > innerWidth + 2;
      }).slice(0, 40).map(element => {
        const rect = element.getBoundingClientRect();
        return {
          element: label(element),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width)
        };
      });

      const brokenImages = [...document.images].filter(image =>
        visible(image) && image.complete && image.naturalWidth === 0
      ).map(image => ({ src: image.currentSrc || image.src, alt: image.alt }));

      const duplicateIds = (() => {
        const ids = [...document.querySelectorAll("[id]")].map(element => element.id);
        return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
      })();

      const sections = [...document.querySelectorAll("main section")].map(section => ({
        id: section.id || "hero",
        width: Math.round(section.getBoundingClientRect().width),
        height: Math.round(section.getBoundingClientRect().height)
      }));

      return { overflow, collisions, outside, brokenImages, duplicateIds, sections };
    });

    if (["phone-375", "tablet-768", "laptop-1024", "desktop-1440"].includes(viewport.name)) {
      await page.screenshot({
        path: `layout-artifacts/${theme}-${viewport.name}.png`,
        fullPage: true,
        animations: "disabled"
      });
    }

    const toolPanels = await page.evaluate(() => {
      const cards = [...document.querySelectorAll(".utility-card[data-tool-category]")];
      const original = cards.map(card => card.open);
      cards.forEach(card => { card.open = true; });
      const openCount = cards.filter(card => card.open && card.querySelector(".utility-body") &&
        card.querySelector(".utility-body").getBoundingClientRect().height > 0).length;
      const overflow = Math.max(0, document.documentElement.scrollWidth - innerWidth);
      const cardWidthsValid = cards.every(card => card.getBoundingClientRect().width <= innerWidth + 2);
      cards.forEach((card, index) => { card.open = original[index]; });
      return { count: cards.length, openCount, overflow, cardWidthsValid };
    });
    results.push({ theme, viewport: viewport.name, ...metrics, toolPanels, pageErrors, requestFailures });
    await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}

await fs.writeFile("layout-artifacts/report.json", JSON.stringify(results, null, 2));
const failures = results.filter(result =>
  result.overflow.amount > 2 ||
  result.collisions.length > 0 ||
  result.pageErrors.length > 0 ||
  result.requestFailures.length > 0 ||
  result.duplicateIds.length > 0 ||
  result.toolPanels.count !== 13 || result.toolPanels.openCount !== 13 ||
  result.toolPanels.overflow > 2 || !result.toolPanels.cardWidthsValid
);
const summary = results.map(result => ({
  viewport: result.viewport,
  overflow: result.overflow.amount,
  collisions: result.collisions.length,
  outside: result.outside.length,
  brokenImages: result.brokenImages.length,
  pageErrors: result.pageErrors.length,
  requestFailures: result.requestFailures.length,
  duplicateIds: result.duplicateIds.length
}));
console.log(JSON.stringify(summary, null, 2));
if (failures.length) {
  console.error(`Responsive layout audit found issues in ${failures.length} viewport(s). See layout-artifacts/report.json and screenshots.`);
  process.exitCode = 1;
} else {
  console.log("No horizontal overflow, flex/grid sibling collisions, local request failures, duplicate IDs, or uncaught page errors detected.");
}
