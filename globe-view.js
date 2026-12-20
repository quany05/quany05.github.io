// Both the homepage dialog and the travel page host the same interactive view.
// Keep the country dialog separate so the browser manages focus between views.
(() => {
  const globe = document.querySelector(".travel-globe");
  globe.innerHTML = `
  <div class="globe-stage">
    <div class="globe-surface" tabindex="0" role="group" aria-label="Interactive 3D globe" aria-describedby="globe-help">
      <canvas aria-hidden="true"></canvas>
      <div class="globe-markers"></div>
      <div class="globe-note" role="status" hidden>
        <div class="globe-photo"><img alt="" /><span class="place-sun"></span></div>
        <div class="globe-caption">
          <strong></strong>
          <span class="globe-landmark"></span>
          <span class="globe-frequency"></span>
          <span class="globe-date"></span>
        </div>
      </div>
    </div>

    <div class="globe-heading">
      <h3 id="globe-title">Travel Globe</h3>
      <span class="globe-count"></span>
      <span class="globe-resolution" role="status"></span>
    </div>
    <time class="globe-utc" title="Daylight follows the Sun’s current position" aria-label="UTC time used for sunlight"></time>
    <div class="globe-tools">
      <button type="button" data-action="spin" aria-label="Pause rotation" title="Pause rotation">
        <svg viewBox="0 0 24 24" aria-hidden="true" class="pause-icon"><path d="M8 5v14M16 5v14" stroke-width="3"/></svg>
        <svg viewBox="0 0 24 24" aria-hidden="true" class="play-icon"><path d="M7 4l12 8-12 8z" fill="currentColor"/></svg>
      </button>
      <button type="button" data-action="reset" aria-label="Reset view" title="Reset view">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v6h6M3.5 11a8.5 8.5 0 1 1 2.1 7"/></svg>
      </button>
      <button type="button" data-action="expand" aria-label="Expand globe" title="Expand globe" aria-expanded="false">
        <svg viewBox="0 0 24 24" aria-hidden="true" class="expand-icon"><path d="M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5"/></svg>
        <svg viewBox="0 0 24 24" aria-hidden="true" class="shrink-icon"><path d="M4 9h5V4M15 4v5h5M20 15h-5v5M9 20v-5H4"/></svg>
      </button>
    </div>

    <div class="globe-zoom">
      <button type="button" data-action="in" aria-label="Zoom in" title="Zoom in">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>
      </button>
      <button type="button" data-action="out" aria-label="Zoom out" title="Zoom out">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>
      </button>
    </div>
    <label class="globe-find">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.7"/><path d="m15.5 15.5 5 5"/></svg>
      <select aria-label="Find a place on the globe">
        <option value="" disabled selected>Find a place</option>
      </select>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
    </label>
    <div class="globe-legend" aria-label="Marker colors">
      <span><i class="legend-dot legend-dot-blue"></i>One visit</span>
      <span><i class="legend-dot legend-dot-orange"></i>2+ visits</span>
      <span><i class="legend-dot legend-dot-red"></i>Lived here</span>
    </div>
    <div class="globe-imagery" hidden>
      <a href="https://cloudless.eox.at/" target="_blank" rel="noopener">EOxCloudless</a>
      by <a href="https://eox.at/" target="_blank" rel="noopener">EOX IT Services GmbH</a>
      <span>Contains modified Copernicus Sentinel data 2024</span>
      · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>
    </div>
    <span class="globe-status" role="status">Loading globe…</span>
  </div>
  <p class="map-helper map-helper-below" id="globe-help">
    <strong>Each dot has a story…</strong>
    <span>Drag to spin. Hover or tap a dot for a preview, then select it to explore the country.</span>
    <a href="assets/landmarks/credits.html" target="_blank" rel="noopener">Photo credits</a>
  </p>
  `;
  document.body.insertAdjacentHTML("beforeend", `
    <dialog class="country-map-dialog" id="country-map-modal" aria-labelledby="country-map-title">
      <header class="country-header">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.4" ry="9.5"/>
          <path d="M3 9h18M3 15h18"/>
        </svg>
        <h2 id="country-map-title"></h2>
        <span class="country-count"></span>
        <button class="country-close" type="button" aria-label="Close country map" autofocus>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>
        </button>
      </header>

      <div class="country-map-frame" role="group" aria-labelledby="country-map-title">
        <div class="country-geography" aria-hidden="true">
          <img class="country-map-img" alt="" />
        </div>
        <div class="country-markers"></div>
        <span class="country-label" aria-hidden="true"></span>
      </div>
      <div class="globe-legend" aria-label="Marker colors">
        <span><i class="legend-dot legend-dot-blue"></i>One visit</span>
        <span><i class="legend-dot legend-dot-orange"></i>2+ visits</span>
        <span><i class="legend-dot legend-dot-red"></i>Lived here</span>
      </div>

      <div class="country-note" role="status" aria-atomic="true">
        <div class="globe-photo"><img alt="" /><span class="place-sun"></span></div>
        <div class="globe-caption">
          <strong></strong>
          <span class="globe-landmark"></span>
          <span class="globe-frequency"></span>
          <span class="globe-date"></span>
        </div>
      </div>
      <div class="country-nav">
        <button type="button" data-step="-1" aria-label="Previous place">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>
        </button>
        <label class="globe-find">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.7"/><path d="m15.5 15.5 5 5"/></svg>
          <select aria-label="Find a place in this country"></select>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </label>
        <button type="button" data-step="1" aria-label="Next place">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg>
        </button>
      </div>
    </dialog>
  `);

  const dialog = globe.closest("dialog");
  if (!dialog) return;

  const launcher = document.querySelector(".globe-link");
  launcher.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !dialog.showModal) return;
    event.preventDefault();
    dialog.showModal();
  });

  const expand = globe.querySelector('[data-action="expand"]');
  expand.title = "Close travel globe";
  expand.setAttribute("aria-label", expand.title);
  expand.removeAttribute("aria-expanded");
  expand.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14m0-14L5 19"/></svg>';
  expand.dataset.action = "close";
  expand.addEventListener("click", () => dialog.close());
})();
