// Runs in the head so even the first paint uses the right sky.
const daylight = (() => {
  const radians = Math.PI / 180;
  // US Naval Observatory solar coordinates: https://aa.usno.navy.mil/faq/sun_approx
  // J2000 starts at noon UTC. Right ascension minus mean longitude supplies
  // the equation-of-time correction to the longitude of local solar noon.
  function subsolarPoint(utc) {
    const days = (utc - Date.UTC(2000, 0, 1, 12)) / 86400000;
    const anomaly = (357.529 + 0.98560028 * days) * radians;
    const mean = (280.459 + 0.98564736 * days) * radians;
    const ecliptic = mean + radians * (1.915 * Math.sin(anomaly) + 0.020 * Math.sin(2 * anomaly));
    const tilt = (23.439 - 0.00000036 * days) * radians;
    const ascension = Math.atan2(Math.cos(tilt) * Math.sin(ecliptic), Math.cos(ecliptic));
    const declination = Math.asin(Math.sin(tilt) * Math.sin(ecliptic));
    return {
      longitude: ascension - mean - (days % 1) * 2 * Math.PI,
      north: Math.sin(declination),
      parallel: Math.cos(declination)
    };
  }

  // The dot product with a location's surface normal matches the globe shader.
  const home = { lat: 42.0451, lon: -87.6877 };
  function isDay(utc, place = home) {
    const sun = subsolarPoint(utc);
    const lat = place.lat * radians;
    const lon = place.lon * radians;
    return Math.sin(lat) * sun.north + Math.cos(lat) * sun.parallel * Math.cos(lon - sun.longitude) >= 0;
  }

  // One entry for the hover card and one for the country dialog.
  const views = new Map();
  function lightPlace(view, city, now = Date.now()) {
    views.set(view, city);
    const phase = isDay(now, city) ? "day" : "night";
    if (view.dataset.sun === phase) return;
    view.dataset.sun = phase;
    view.querySelector(".place-sun").textContent = phase === "day" ? "Day" : "Night";
  }

  const key = "travel-sky";
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  let mode = "auto";
  let timer;

  // Only carry a choice across internal navigation, never a fresh visit.
  function restore() {
    mode = "auto";
    try {
      const stored = sessionStorage.getItem(key);
      if (stored === "day" || stored === "night") mode = stored;
    } catch { /* Storage is optional. */ }
  }

  const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation?.type === "back_forward" ||
      (navigation?.type !== "reload" && document.referrer.startsWith(location.origin + "/"))) {
    restore();
  }

  function refresh() {
    clearTimeout(timer);
    const now = Date.now();
    const sky = mode === "auto" ? (isDay(now) ? "day" : "night") : mode;
    root.dataset.sky = sky;
    if (meta) meta.content = sky === "day" ? "#f4faff" : "#040d1d";
    for (const [view, city] of views) lightPlace(view, city, now);
    if (!document.hidden) {
      timer = setTimeout(refresh, 60000 - now % 60000);
    }
    for (const button of document.querySelectorAll("[data-sky-mode]")) {
      button.setAttribute("aria-pressed", String(button.dataset.skyMode === mode));
    }
  }

  function choose(next) {
    mode = next;
    try {
      if (mode === "auto") sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, mode);
    } catch { /* A manual choice still works for the current page. */ }
    refresh();
  }

  choose(mode);
  document.addEventListener("DOMContentLoaded", () => {
    const controls = document.querySelector(".sky-switch");
    if (!controls) return;
    controls.addEventListener("click", event => {
      const button = event.target.closest("[data-sky-mode]");
      if (button) choose(button.dataset.skyMode);
    });
    refresh();
  });
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", event => {
    if (event.persisted) restore();
    refresh();
  });

  return { subsolarPoint, lightPlace };
})();
