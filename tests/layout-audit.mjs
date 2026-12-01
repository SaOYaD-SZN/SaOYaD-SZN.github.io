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

const results = [];
const viewports = [
  { name: "phone-320", width: 320, height: 780 },
  { name: "phone-375", width: 375, height: 812 },
  { name: "phone-430", width: 430, height: 900 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 800 },
  { name: "desktop-1440", width: 1440, height: 900 }
];

const fs = await import("node:fs/promises");
await fs.mkdir("layout-artifacts", { recursive: true });
await new Promise(resolveListen => server.listen(4173, "127.0.0.1", resolveListen));
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of viewports) {
    const page = await browser.newPage({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(900);
    await page.evaluate(() => document.fonts?.ready);
    await page.evaluate(async () => {
      const step = Math.max(400, Math.floor(innerHeight * 0.8));
      for (let y = 0; y < document.body.scrollHeight; y += step) {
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
      const root = document.documentElement;
      const overflow = {
        viewport: innerWidth,
        document: root.scrollWidth,
        amount: Math.max(0, root.scrollWidth - innerWidth)
      };
      const collisions = [];
      const layoutParents = [...document.querySelectorAll("body *")].filter(parent => {
        const display = getComputedStyle(parent).display;
        return display === "grid" || display === "inline-grid" ||
          display === "flex" || display === "inline-flex";
      });
      for (const parent of layoutParents) {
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
            const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (width > 3 && height > 3) {
              collisions.push({
                parent: parent.id ? "#" + parent.id : parent.className?.toString().split(" ").slice(0, 2).join(".") || parent.tagName.toLowerCase(),
                first: children[i].id ? "#" + children[i].id : children[i].className?.toString().split(" ").slice(0, 2).join(".") || children[i].tagName.toLowerCase(),
                second: children[j].id ? "#" + children[j].id : children[j].className?.toString().split(" ").slice(0, 2).join(".") || children[j].tagName.toLowerCase(),
                overlap: { x: Math.round(width), y: Math.round(height) }
              });
            }
          }
        }
      }
      const elementsOutside = [...document.querySelectorAll("body *")].filter(element => {
        if (!visible(element)) return false;
        const style = getComputedStyle(element);
        if (style.position === "absolute" || style.position === "fixed") return false;
        const rect = element.getBoundingClientRect();
        return rect.left < -2 || rect.right > innerWidth + 2;
      }).slice(0, 30).map(element => ({
        tag: element.tagName.toLowerCase(),
        id: element.id || "",
        className: (element.className?.toString() || "").split(" ").slice(0, 3).join(" "),
        left: Math.round(element.getBoundingClientRect().left),
        right: Math.round(element.getBoundingClientRect().right)
      }));
      return {
        overflow,
        collisions,
        elementsOutside,
        sections: [...document.querySelectorAll("main section")].map(section => ({
          id: section.id || "hero",
          width: Math.round(section.getBoundingClientRect().width),
          height: Math.round(section.getBoundingClientRect().height)
        }))
      };
    });

    if (viewport.name === "phone-375" || viewport.name === "laptop-1024" || viewport.name === "desktop-1440") {
      await page.screenshot({ path: `layout-artifacts/${viewport.name}.png`, fullPage: true, animations: "disabled" });
    }
    results.push({ viewport: viewport.name, ...metrics, pageErrors });
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}

await fs.writeFile("layout-artifacts/report.json", JSON.stringify(results, null, 2));
const failures = results.filter(result =>
  result.overflow.amount > 2 || result.collisions.length > 0 || result.pageErrors.length > 0
);
console.log(JSON.stringify(results, null, 2));
if (failures.length) {
  console.error(`Layout audit found problems in ${failures.length} viewport(s).`);
  process.exitCode = 1;
} else {
  console.log("No horizontal overflow, grid/flex sibling collisions, or page errors detected.");
}
