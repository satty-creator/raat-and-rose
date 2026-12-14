// Minimal first-party analytics client.
(function () {
  function send(type, meta) {
    try {
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, page: location.pathname, meta: meta || null }),
        keepalive: true,
      });
    } catch (e) { /* never block the page */ }
  }
  // auto pageview
  send("pageview");
  // expose for pages that want to record events
  window.rrTrack = send;
})();
