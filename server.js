// Raat & Rose — lightest-possible backend.
// Serves the static store, collects basic metrics, and accepts newsletter signups.
// Storage is append-only NDJSON files under ./data — no database, no build step.

import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const EVENTS_FILE = path.join(DATA_DIR, "events.ndjson");
const SUBS_FILE = path.join(DATA_DIR, "subscribers.ndjson");

fs.mkdirSync(DATA_DIR, { recursive: true });

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "16kb" }));

// --- tiny cookie-based visitor id (first-party, no PII) ---------------------
function parseCookies(header = "") {
  return Object.fromEntries(
    header.split(";").map((c) => {
      const i = c.indexOf("=");
      return i < 0 ? [c.trim(), ""] : [c.slice(0, i).trim(), decodeURIComponent(c.slice(i + 1))];
    }).filter(([k]) => k)
  );
}

app.use((req, res, next) => {
  const cookies = parseCookies(req.headers.cookie);
  let vid = cookies.rr_vid;
  if (!vid) {
    vid = crypto.randomUUID();
    res.setHeader("Set-Cookie", `rr_vid=${vid}; Path=/; Max-Age=31536000; SameSite=Lax`);
  }
  req.visitorId = vid;
  next();
});

function append(file, obj) {
  fs.appendFile(file, JSON.stringify(obj) + "\n", () => {});
}

function readLines(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => { try { return JSON.parse(l); } catch { return null; } })
    .filter(Boolean);
}

// --- metrics collection ------------------------------------------------------
const ALLOWED_EVENTS = new Set(["pageview", "add_to_basket", "subscribe", "cta_click"]);

app.post("/api/track", (req, res) => {
  const { type, page, meta } = req.body || {};
  if (!ALLOWED_EVENTS.has(type)) return res.status(400).json({ ok: false, error: "bad type" });
  append(EVENTS_FILE, {
    ts: Date.now(),
    visitor: req.visitorId,
    type,
    page: typeof page === "string" ? page.slice(0, 120) : null,
    meta: meta && typeof meta === "object" ? meta : null,
  });
  res.json({ ok: true });
});

// --- newsletter --------------------------------------------------------------
app.post("/api/subscribe", (req, res) => {
  const email = (req.body?.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 160) {
    return res.status(400).json({ ok: false, error: "Please enter a valid email." });
  }
  const existing = new Set(readLines(SUBS_FILE).map((s) => s.email));
  if (!existing.has(email)) append(SUBS_FILE, { ts: Date.now(), email, visitor: req.visitorId });
  append(EVENTS_FILE, { ts: Date.now(), visitor: req.visitorId, type: "subscribe", page: "/", meta: null });
  res.json({ ok: true, message: "You're on the list." });
});

// --- metrics dashboard data --------------------------------------------------
app.get("/api/metrics", (_req, res) => {
  const events = readLines(EVENTS_FILE);
  const subs = readLines(SUBS_FILE);

  const byType = {};
  const byPage = {};
  const visitors = new Set();
  const dayBuckets = {};
  const DAY = 86400000;

  for (const e of events) {
    byType[e.type] = (byType[e.type] || 0) + 1;
    visitors.add(e.visitor);
    if (e.type === "pageview" && e.page) byPage[e.page] = (byPage[e.page] || 0) + 1;
    const day = new Date(e.ts - (e.ts % DAY)).toISOString().slice(0, 10);
    dayBuckets[day] = (dayBuckets[day] || 0) + (e.type === "pageview" ? 1 : 0);
  }

  const last14 = [];
  const today = Date.now() - (Date.now() % DAY);
  for (let i = 13; i >= 0; i--) {
    const day = new Date(today - i * DAY).toISOString().slice(0, 10);
    last14.push({ day, views: dayBuckets[day] || 0 });
  }

  res.json({
    totals: {
      pageviews: byType.pageview || 0,
      uniqueVisitors: visitors.size,
      addToBasket: byType.add_to_basket || 0,
      subscribers: subs.length,
    },
    eventsByType: byType,
    pageviewsByPage: byPage,
    pageviewsByDay: last14,
    recent: events.slice(-12).reverse(),
  });
});

// --- static site + clean routes ---------------------------------------------
const PUBLIC = path.join(__dirname, "public");
app.use(express.static(PUBLIC, { extensions: ["html"] }));

app.get("/", (_req, res) => res.sendFile(path.join(PUBLIC, "index.html")));
app.get("/shop", (_req, res) => res.sendFile(path.join(PUBLIC, "shop.html")));
app.get("/product", (_req, res) => res.sendFile(path.join(PUBLIC, "product.html")));
app.get("/story", (_req, res) => res.sendFile(path.join(PUBLIC, "story.html")));
app.get("/metrics", (_req, res) => res.sendFile(path.join(PUBLIC, "metrics.html")));

app.listen(PORT, () => {
  console.log(`Raat & Rose running at http://localhost:${PORT}`);
  console.log(`Metrics dashboard at http://localhost:${PORT}/metrics`);
});
