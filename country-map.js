const countryName = {
  china: "China",
  "united-states": "United States",
  canada: "Canada",
  germany: "Germany",
  france: "France",
  monaco: "Monaco",
  italy: "Italy",
  japan: "Japan",
};

const cityColorPriority = {
  blue: 0,
  orange: 1,
  red: 2,
};

// Geographic extents of the eight SVGs produced by scripts/build-world-map.js.
// The textures and the pins use these same extents, even in a narrow viewport.
const countryBounds = {
  china: [70, 15, 140, 55],
  "united-states": [-125.5, 24.2, -66.5, 49.8],
  canada: [-141.5, 41, -52, 72],
  germany: [5.4, 47, 15.6, 55.2],
  france: [-5.5, 41, 9.8, 51.5],
  monaco: [6.75, 43.3, 8.15, 44.25],
  italy: [6, 36.3, 19, 47.6],
  japan: [122.5, 24, 146.5, 46.2],
};

const openCountryMap = (() => {
  const dialog = document.querySelector("#country-map-modal");
  const frame = dialog.querySelector(".country-map-frame");
  const geography = frame.querySelector(".country-geography");
  const markers = frame.querySelector(".country-markers");
  const label = frame.querySelector(".country-label");
  const connector = document.createElement("span");
  connector.className = "country-connector";
  frame.insertBefore(connector, markers);
  const showPlace = createPlaceCard(dialog.querySelector(".country-note"));
  const picker = dialog.querySelector("select");
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  let trigger, selected, displayed;
  let pins = [];

  // Move only overlapping hit targets. A fine line keeps each displaced dot
  // attached to its actual position, including Chicago and Evanston.
  function separatePins(width, height) {
    const spacing = parseFloat(getComputedStyle(pins[0].button).width);
    const radius = spacing / 2;
    for (let pass = 0; pass < 60; pass++) {
      // Ease displaced pins back towards their anchors before the final passes.
      if (pass < 30) {
        for (const pin of pins) {
          pin.x += (pin.originX - pin.x) * 0.1;
          pin.y += (pin.originY - pin.y) * 0.1;
        }
      }
      let settled = true;
      for (const [i, a] of pins.entries()) {
        for (let j = i + 1; j < pins.length; j++) {
          const b = pins[j];
          const dy = b.y - a.y;
          const dx = b.x - a.x || (dy ? 0 : 0.01);
          const distance = Math.hypot(dx, dy);
          if (distance >= spacing - 0.05) continue;
          const push = (spacing - distance) / (2 * distance);
          a.x -= dx * push;
          a.y -= dy * push;
          b.x += dx * push;
          b.y += dy * push;
          settled = false;
        }
      }
      for (const pin of pins) {
        pin.x = clamp(pin.x, radius, width - radius);
        pin.y = clamp(pin.y, radius, height - radius);
      }
      if (settled) break;
    }
  }

  function placeLabel() {
    const { x, y } = displayed;
    const w = label.offsetWidth;
    const h = label.offsetHeight;
    const right = frame.clientWidth - w - 6;
    const bottom = frame.clientHeight - h - 6;
    const gap = 14;
    // The closest clear rectangle is either aligned with the selected dot
    // or touches the clearance around another dot. Include the frame edges.
    const columns = [x - w / 2, 6, right];
    const rows = [y - h / 2, 6, bottom];
    for (const p of pins) {
      columns.push(p.x - gap - w, p.x + gap);
      rows.push(p.y - gap - h, p.y + gap);
    }

    let best = Infinity;
    let left, top;
    for (const row of rows) {
      const t = clamp(row, 6, bottom);
      const nearby = pins.filter(p => p.y > t - gap + 0.01 && p.y < t + h + gap - 0.01);
      for (const column of columns) {
        const l = clamp(column, 6, right);
        const dx = x - clamp(x, l, l + w);
        const dy = y - clamp(y, t, t + h);
        // Prefer a short leader and an aligned label, then the least crowded
        // position even on a screen too small to fit a fully clear label.
        let score = Math.hypot(dx, dy) + 0.2 * Math.hypot(x - l - w / 2, y - t - h / 2);
        if (score >= best) continue;
        for (const p of nearby) {
          if (p.x > l - gap + 0.01 && p.x < l + w + gap - 0.01) score += p === displayed ? 100000 : 1000;
        }
        if (score >= best) continue;
        best = score;
        left = l;
        top = t;
      }
    }
    label.style.transform = `translate(${left}px, ${top}px)`;
    const dx = clamp(x, left + 7, left + w - 7) - x;
    const dy = clamp(y, top + 7, top + h - 7) - y;
    const length = Math.hypot(dx, dy);
    connector.hidden = length <= 22;
    connector.style.width = Math.max(0, length - 11) + "px";
    connector.style.transform = `translate(${x}px, ${y}px) rotate(${Math.atan2(dy, dx)}rad) translateX(11px)`;
  }

  function layout() {
    if (!dialog.open) return;
    const width = frame.clientWidth;
    const height = frame.clientHeight;
    const [west, south, east, north] = countryBounds[selected.city.country];
    const dx = east - west;
    const dy = north - south;
    const aspect = dx * Math.cos((north + south) * Math.PI / 360) / dy;
    const w = Math.min(width, height * aspect);
    const h = w / aspect;
    // Each SVG includes a half-width and half-height margin on all sides.
    geography.style.width = 2 * w + "px";
    geography.style.height = 2 * h + "px";
    for (const p of pins) {
      p.x = p.originX = (width - w) / 2 + w * (p.city.lon - west) / dx;
      p.y = p.originY = (height - h) / 2 + h * (north - p.city.lat) / dy;
    }
    separatePins(width, height);
    for (const { x, y, originX, originY, button, line } of pins) {
      button.style.transform = `translate(${x}px, ${y}px)`;
      const length = Math.hypot(x - originX, y - originY);
      line.hidden = length < 8;
      line.style.width = length + "px";
      line.style.transform = `translate(${originX}px, ${originY}px) rotate(${Math.atan2(y - originY, x - originX)}rad)`;
    }
    placeLabel();
  }

  function display(pin) {
    if (pin === displayed) return;
    displayed?.button.classList.remove("highlighted");
    displayed?.line.classList.remove("highlighted");
    displayed = pin;
    pin.button.classList.add("highlighted");
    pin.line.classList.add("highlighted");
    showPlace(pin.city);
    label.textContent = pin.city.name;
    if (dialog.open) placeLabel();
  }

  function select(pin) {
    selected?.button.setAttribute("aria-pressed", "false");
    selected = pin;
    selected.button.setAttribute("aria-pressed", "true");
    display(pin);
  }

  function makePin(city) {
    const button = document.createElement("button");
    const line = document.createElement("span");
    line.className = "country-leader";
    button.type = "button";
    button.className = "country-city globe-pin";
    button.dataset.color = city.color;
    button.setAttribute("aria-label", city.name);
    button.setAttribute("aria-pressed", "false");
    const pin = { button, line, city };
    button.addEventListener("click", () => select(pin));
    button.addEventListener("pointermove", event => {
      if (event.pointerType === "mouse") display(pin);
    });
    button.addEventListener("pointerleave", () => display(selected));
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) display(pin);
    });
    button.addEventListener("blur", () => display(selected));
    markers.prepend(line);
    markers.append(button);
    return pin;
  }

  picker.addEventListener("change", () => {
    select(pins[Number(picker.value)]);
    picker.selectedIndex = 0;
  });
  dialog.querySelectorAll("[data-step]").forEach(button => {
    button.addEventListener("click", () => {
      const index = pins.indexOf(selected) + Number(button.dataset.step);
      select(pins[(index + pins.length) % pins.length]);
    });
  });
  dialog.querySelector(".country-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    trigger?.focus({ preventScroll: true });
  });
  new ResizeObserver(layout).observe(frame);

  return (city, source) => {
    trigger = source;
    const country = city.country;
    const file = country === "united-states" ? "usa" : country;
    geography.querySelector("img").src = `assets/${file}-location-map.svg?v=7`;
    const [west, south, east, north] = countryBounds[country];
    const dx = (east - west) * 2;
    const dy = (north - south) * 2;
    geography.style.setProperty("--texture-size", `${36000 / dx}% ${18000 / dy}%`);
    geography.style.setProperty("--texture-position", `${100 * (west + 180 - dx / 4) / (360 - dx)}% ${100 * (90 - north - dy / 4) / (180 - dy)}%`);
    geography.style.setProperty("--texture-opacity", dx >= 40 ? 0.39 : dx >= 15 ? 0.22 : 0);
    markers.replaceChildren();
    pins = visitedCities.filter(place => place.country === country)
      .sort((a, b) => a.name.localeCompare(b.name)).map(makePin);
    dialog.querySelector("h2").textContent = countryName[country];
    dialog.querySelector(".country-count").textContent = pins.length === 1 ? "1 place" : `${pins.length} places`;
    dialog.querySelector(".country-nav").hidden = pins.length === 1;
    picker.replaceChildren(new Option("Find a place", "", true, true));
    picker.options[0].disabled = true;
    pins.forEach(({ city }, i) => picker.add(new Option(city.name, i)));
    select(pins.find(pin => pin.city === city));
    document.body.classList.add("modal-open");
    dialog.showModal();
    dialog.scrollTop = 0;
    layout();
  };
})();

// The original flat world map opens the same country view as the globe.
const worldLayer = document.querySelector('[data-city-layer="world"]');
if (worldLayer) {
  const svgElement = tag => document.createElementNS("http://www.w3.org/2000/svg", tag);
  [...visitedCities].sort((a, b) => cityColorPriority[a.color] - cityColorPriority[b.color]).forEach(city => {
    const marker = svgElement("g");
    const x = (city.lon + 180) * 1000 / 360;
    const y = (90 - city.lat) * 500 / 180;
    marker.classList.add("city", "world-city", `city-${city.color}`);
    marker.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    marker.setAttribute("role", "button");
    marker.setAttribute("tabindex", "0");
    marker.setAttribute("aria-label", `Open ${countryName[city.country]} map for ${city.name}`);
    marker.setAttribute("aria-controls", "country-map-modal");
    marker.setAttribute("aria-haspopup", "dialog");
    const title = svgElement("title");
    title.textContent = `${city.name} - ${city.note}`;
    const hit = svgElement("circle");
    hit.classList.add("city-hit");
    hit.setAttribute("r", "8");
    const dot = svgElement("circle");
    dot.setAttribute("r", "3.8");
    marker.append(title, hit, dot);
    marker.addEventListener("click", () => openCountryMap(city, marker));
    marker.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      openCountryMap(city, marker);
    });
    worldLayer.append(marker);
  });
}
