// Homepage interactions: live moon phase, hour-by-hour ritual, newsletter.
(function () {
  // --- moon phase ----------------------------------------------------------
  function moon() {
    const synodic = 29.530588853;
    const ref = Date.UTC(2000, 0, 6, 18, 14);
    const age = (((Date.now() - ref) / 86400000) % synodic + synodic) % synodic;
    const p = age / synodic;
    const lit = Math.round(((1 - Math.cos(2 * Math.PI * p)) / 2) * 100);
    const names = ["New moon","Waxing crescent","First quarter","Waxing gibbous","Full moon","Waning gibbous","Last quarter","Waning crescent","New moon"];
    const name = names[Math.floor(p * 8 + 0.5) % 9];
    const rx = (40 * Math.abs(Math.cos(2 * Math.PI * p))).toFixed(2);
    const path = p < 0.5
      ? "M50 10 A40 40 0 0 1 50 90 A" + rx + " 40 0 0 " + (p < 0.25 ? 0 : 1) + " 50 10 Z"
      : "M50 10 A40 40 0 0 0 50 90 A" + rx + " 40 0 0 " + (p < 0.75 ? 0 : 1) + " 50 10 Z";
    return { name, lit, path };
  }
  const m = moon();
  document.getElementById("moon-path").setAttribute("d", m.path);
  document.getElementById("moon-name").textContent = m.name;
  document.getElementById("moon-lit").textContent = m.lit;

  // clock kicker from real time of day
  const h = new Date().getHours();
  const kick = document.getElementById("clock-kicker");
  const stamp = new Date().toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" });
  const phase = h >= 5 && h < 12 ? "MORNING" : h >= 12 && h < 17 ? "AFTERNOON" : h >= 17 && h < 21 ? "DUSK" : "NIGHT";
  kick.textContent = stamp + " · " + phase;

  // --- hour-by-hour --------------------------------------------------------
  const hours = [
    { time: "9 pm",  name: "Unwind",     title: "The box opens, the day closes", body: "Untie the ribbon, fold back the tissue and let the silk pour through your fingers. A small ceremony to mark the end of the day.", bg: "#E9D3CB", fg: "#3B2A33", line: "rgba(59,42,51,0.25)" },
    { time: "10 pm", name: "Skincare",   title: "Your night cream stays put",    body: "Cotton soaks up what you have just applied. Densely woven 22-momme silk absorbs far less, so more of your routine stays on your skin.", bg: "#CFCBE0", fg: "#2A2540", line: "rgba(42,37,64,0.25)" },
    { time: "11 pm", name: "Lights out", title: "Cool to the touch",             body: "Silk is a natural protein fibre that breathes and handles moisture well, so it feels cool the moment you lie down.", bg: "#3A3866", fg: "#F4EEE8", line: "rgba(244,238,232,0.3)" },
    { time: "3 am",  name: "Turn over",  title: "Hair glides, not drags",        body: "Long-fibre mulberry silk has less friction than cotton, so curls and blow-dries get a gentler night.", bg: "#1D1B33", fg: "#F4EEE8", line: "rgba(244,238,232,0.3)" },
    { time: "7 am",  name: "Wake",       title: "Discover your softer side",     body: "Morning light on a pillow that still looks freshly made. The concealed zip keeps everything neat, night after night.", bg: "#F6E6D6", fg: "#3B2A33", line: "rgba(59,42,51,0.25)" },
  ];
  const tabs = document.getElementById("hour-tabs");
  const section = document.getElementById("hour-section");
  let active = 1;

  function render() {
    const cur = hours[active];
    section.style.background = cur.bg;
    section.style.color = cur.fg;
    document.getElementById("hour-time").textContent = cur.time;
    document.getElementById("hour-title").textContent = cur.title;
    document.getElementById("hour-body").textContent = cur.body;
    [...tabs.children].forEach((btn, i) => {
      btn.setAttribute("aria-pressed", i === active ? "true" : "false");
      btn.style.borderTopColor = i === active ? cur.fg : cur.line;
    });
  }

  hours.forEach((hr, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hour-tab";
    btn.innerHTML = '<span style="font-family:\'Fraunces\',serif; font-size:26px">' + hr.time +
      '</span><span style="font-size:14px; letter-spacing:0.06em">' + hr.name + "</span>";
    btn.addEventListener("click", () => { active = i; render(); });
    tabs.appendChild(btn);
  });
  render();

  // CTA tracking
  document.querySelectorAll("[data-cta]").forEach((el) =>
    el.addEventListener("click", () => window.rrTrack && window.rrTrack("cta_click", { cta: el.dataset.cta })));

  // --- newsletter ----------------------------------------------------------
  const form = document.getElementById("nl-form");
  const msg = document.getElementById("nl-msg");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.textContent = "Sending…";
    msg.className = "";
    try {
      const r = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: document.getElementById("nl-email").value }),
      });
      const data = await r.json();
      if (r.ok) { msg.textContent = data.message; msg.className = "note-ok"; form.reset(); }
      else { msg.textContent = data.error || "Something went wrong."; msg.className = "note-err"; }
    } catch { msg.textContent = "Network error. Please try again."; msg.className = "note-err"; }
  });
})();
