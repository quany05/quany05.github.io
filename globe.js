(() => {
  const stage = document.querySelector(".globe-stage");
  const surface = stage.querySelector(".globe-surface");
  const canvas = surface.querySelector("canvas");
  const status = stage.querySelector(".globe-status");
  const clock = stage.querySelector(".globe-utc");
  const heading = stage.querySelector(".globe-heading");
  const radians = Math.PI / 180;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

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

  // Both sunlight and markers rotate with the Earth, including when tilted.
  function project(point, longitude, sinTilt, cosTilt) {
    const forward = point.parallel * Math.cos(longitude);
    return [
      point.parallel * Math.sin(longitude),
      point.north * cosTilt - forward * sinTilt,
      forward * cosTilt + point.north * sinTilt
    ];
  }

  // An orthographic sphere. The inverse rotation here matches the forward
  // projection of the city markers, including when the north pole tilts away.
  const vertexSource = `#version 300 es
    void main() {
      vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
      gl_Position = vec4(p, 0.0, 1.0);
    }`;
  const fragmentSource = `#version 300 es
    precision highp float;
    precision highp sampler2D;
    uniform sampler2D dayMap;
    uniform sampler2D nightMap;
    uniform sampler2D clouds;
    uniform sampler2D regionMap;
    uniform vec4 regionBounds;
    uniform sampler2D detailMap;
    uniform sampler2D previousMap;
    uniform vec4 detailBounds;
    uniform vec4 previousBounds;
    uniform sampler2D extraMap;
    uniform vec4 extraBounds;
    uniform vec4 detailBlend;
    uniform vec2 center;
    uniform float radius;
    uniform float pixelRatio;
    uniform vec2 rotation;
    uniform vec3 sun;
    out vec4 color;
    const float PI = 3.14159265;

    vec3 randomCell(vec2 cell) {
      vec3 p = fract(cell.xyx * vec3(0.1031, 0.1030, 0.0973));
      p += dot(p, p.yzx + 33.33);
      return fract((p.xxy + p.yzz) * p.zyx);
    }

    float stars(vec2 position, float spacing) {
      vec2 cell = position / spacing;
      vec3 seed = randomCell(floor(cell));
      float d = length(fract(cell) - (0.08 + 0.84 * seed.xy)) * spacing;
      float brightness = pow(seed.z, 6.0);
      return (0.11 + 0.8 * brightness) * exp(-d * d / (0.22 + brightness))
        + 0.055 * brightness * exp(-d * 0.32);
    }

    // The regional imagery uses the same geographic projection as the globe.
    // Wrap longitude relative to the patch so a view can cross the date line.
    vec4 satellite(vec4 base, vec2 uv, sampler2D photo, vec4 bounds, float weight, float feather) {
      if (weight <= 0.0 || bounds.z <= 0.0) return base;
      vec2 local = vec2(fract(uv.x - bounds.x), uv.y - bounds.y) / bounds.zw;
      vec2 edge = min(local, 1.0 - local);
      float mask = smoothstep(0.0, feather, min(edge.x, edge.y));
      return mix(base, vec4(texture(photo, local, -0.28).rgb, 1.0), weight * mask);
    }

    void main() {
      vec2 p = (gl_FragCoord.xy - center) / radius;
      float distanceToCenter = length(p);
      float altitude = max(distanceToCenter - 1.0, 0.0);
      float sunlight = dot(normalize(vec3(p, 0.001)), sun);
      float rimLight = 0.26 + 0.74 * smoothstep(-0.75, 0.9, sunlight);
      vec2 space = gl_FragCoord.xy / pixelRatio;
      vec3 sky = vec3(0.012, 0.030, 0.074) + vec3(0.018, 0.045, 0.09) * exp(-altitude * 2.3);
      sky += vec3(0.72, 0.84, 1.0) * (stars(space, 29.0) + 0.51 * stars(space + 51.0, 14.0));
      sky += rimLight * vec3(0.10, 0.47, 1.0)
        * (0.60 * exp(-altitude * 58.0) + 0.30 * exp(-altitude * 9.0));
      if (distanceToCenter > 1.0) {
        color = vec4(sky, 1.0);
        return;
      }

      vec3 normal = vec3(p, sqrt(max(0.0, 1.0 - dot(p, p))));
      float cosTilt = cos(rotation.y);
      float sinTilt = sin(rotation.y);
      float y = normal.y * cosTilt + normal.z * sinTilt;
      float z = normal.z * cosTilt - normal.y * sinTilt;
      vec2 uv = vec2(0.5 + (rotation.x + atan(normal.x, z)) / (2.0 * PI),
                     0.5 - asin(clamp(y, -1.0, 1.0)) / PI);

      vec3 land = texture(dayMap, uv, -0.25).rgb;
      vec3 night = texture(nightMap, uv, -0.25).rgb;
      float cloud = texture(clouds, uv).r;
      float incidence = dot(normal, sun);
      // Incidence is the sine of the solar elevation. Centre twilight on
      // the geometric horizon and soften the transition over about ±6°.
      float day = smoothstep(-0.105, 0.105, incidence);
      float ocean = smoothstep(0.02, 0.12, land.b - land.r);
      vec3 sea = land * vec3(0.60, 1.16, 1.27) + vec3(0.012, 0.086, 0.18);
      vec3 terrain = mix(land * vec3(1.08, 1.17, 1.20), sea, ocean);
      vec3 halfVector = sun + vec3(0.0, 0.0, 1.0);
      float glint = max(0.0, dot(normal, halfVector) / max(length(halfVector), 0.0001));
      terrain += vec3(0.32, 0.44, 0.47) * pow(glint, 28.0) * ocean;
      terrain = mix(terrain, vec3(0.94, 0.98, 1.0), cloud * 0.78);
      // Composite imagery before lighting. Alpha tracks the contribution of
      // the sharper maps, so coastlines and streets stay legible after dark.
      vec4 ground = satellite(vec4(terrain, 0.0), uv, regionMap, regionBounds, detailBlend.x, 0.06);
      ground = satellite(ground, uv, previousMap, previousBounds, detailBlend.y, 0.07);
      ground = satellite(ground, uv, detailMap, detailBounds, detailBlend.z, 0.08);
      ground = satellite(ground, uv, extraMap, extraBounds, detailBlend.w, 0.075);
      float light = sqrt(max(0.0, incidence));
      vec3 daylight = ground.rgb * mix(0.56 + 0.54 * light, 0.74 + 0.34 * light, ground.a);
      vec3 lights = night * vec3(1.76, 1.28, 0.84) + vec3(0.0, 0.022, 0.067);
      lights += cloud * vec3(0.052, 0.084, 0.12);
      float luminance = dot(ground.rgb, vec3(0.213, 0.715, 0.072));
      vec3 nightDetail = vec3(0.008, 0.025, 0.065) + luminance * vec3(0.26, 0.48, 0.74);
      nightDetail += vec3(1.0, 0.66, 0.28) * pow(night.r, 1.55) *
        (0.08 + 0.97 * smoothstep(0.09, 0.68, luminance));
      vec3 earth = mix(mix(lights, nightDetail, ground.a), daylight, day);
      earth += vec3(0.105, 0.04, 0.008) * (4.0 * day * (1.0 - day));
      float limb = 1.0 - normal.z;
      earth = mix(earth, vec3(0.20, 0.58, 1.0), pow(limb, 2.3) * (0.13 + 0.74 * day));
      earth += vec3(0.56, 0.88, 1.0) * pow(limb, 9.0) * rimLight;
      color = vec4(mix(sky, earth, smoothstep(0.0, 1.0, (1.0 - distanceToCenter) * radius)), 1.0);
    }`;

  async function makeRenderer() {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!gl) throw new Error("WebGL 2 unavailable");
    const program = gl.createProgram();
    function attachShader(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attachShader(gl.VERTEX_SHADER, vertexSource);
    attachShader(gl.FRAGMENT_SHADER, fragmentSource);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform = (name) => gl.getUniformLocation(program, name);

    // NASA Earth Observatory: Blue Marble (August 2004), Black Marble (2016),
    // and Blue Marble cloud cover (2002). These remain available offline.
    const filtering = gl.getExtension("EXT_texture_filter_anisotropic");
    const sources = { dayMap: "day", nightMap: "night", clouds: "clouds" };
    await Promise.all(Object.entries(sources).map(async ([name, file], unit) => {
      const image = new Image();
      image.src = `assets/globe-${file}.webp`;
      await image.decode();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (filtering) gl.texParameterf(gl.TEXTURE_2D, filtering.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(uniform(name), unit);
    }));

    const rotation = uniform("rotation");
    const sun = uniform("sun");
    const radius = uniform("radius");
    const center = uniform("center");
    const pixelRatio = uniform("pixelRatio");
    const detail = createGlobeDetail(gl, uniform, stage, schedule);
    function render(view, size, time) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(rotation, view.lon * radians, view.lat * radians);
      const tilt = view.lat * radians;
      const direction = project(sunlight, sunlight.longitude - view.lon * radians, Math.sin(tilt), Math.cos(tilt));
      gl.uniform3fv(sun, direction);
      gl.uniform1f(radius, size.radius * size.ratio);
      gl.uniform2f(center, size.x * size.ratio, canvas.height - size.y * size.ratio);
      gl.uniform1f(pixelRatio, size.ratio);
      const settled = !flight && !zoomMotion && (!pointers.size || !dragged) && (!spinning || activePin);
      detail.update(view, size, time, settled, reducedMotion.matches);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    render.dispose = detail.dispose;
    return render;
  }

  const markers = stage.querySelector(".globe-markers");
  const note = stage.querySelector(".globe-note");
  const showPlace = createPlaceCard(note, schedule);
  const picker = stage.querySelector("select");
  const button = (action) => stage.querySelector(`[data-action="${action}"]`);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const initial = { lon: 110, lat: 28, zoom: 1 };
  const minZoom = 0.75;
  const maxZoom = 120;
  const zoomStep = 1.5;
  const view = { ...initial };
  const size = {};
  let renderer;
  let inView = false;
  let spinning = !reducedMotion.matches;
  let activePin;
  let flight;
  let zoomMotion;
  let frame;
  let lastTime;
  let sunlight;
  let solarTimer;

  const pins = visitedCities.map((city) => {
    const dot = document.createElement("span");
    dot.className = "globe-pin";
    dot.dataset.color = city.color;
    dot.setAttribute("aria-hidden", "true");
    dot.hidden = true;
    const label = document.createElement("span");
    label.className = "globe-pin-name";
    label.textContent = city.name;
    dot.append(label);
    const latitude = city.lat * radians;
    return { city, dot, label, north: Math.sin(latitude), parallel: Math.cos(latitude) };
  });
  pins.sort((a, b) => cityColorPriority[a.city.color] - cityColorPriority[b.city.color]);
  markers.append(...pins.map((pin) => pin.dot));

  const countries = [...new Set(visitedCities.map((city) => city.country))].sort();
  stage.querySelector(".globe-count").textContent = `${pins.length} places · ${countries.length} countries`;
  for (const country of countries) {
    const group = document.createElement("optgroup");
    group.label = countryName[country];
    const places = pins.filter((pin) => pin.city.country === country);
    places.sort((a, b) => a.city.name.localeCompare(b.city.name));
    for (const pin of places) group.append(new Option(pin.city.name, pins.indexOf(pin)));
    picker.append(group);
  }

  function highlight(pin) {
    if (pin === activePin) return;
    activePin?.dot.classList.remove("highlighted");
    activePin = pin;
    note.hidden = !pin;
    if (pin) {
      pin.dot.classList.add("highlighted");
      const summary = showPlace(pin.city);
      surface.setAttribute("aria-label", `${summary}. Press Enter for the country map.`);
    } else {
      surface.setAttribute("aria-label", "Interactive 3D globe");
    }
    schedule();
  }

  function positionNote(x, y) {
    const w = note.offsetWidth;
    const h = note.offsetHeight;
    const gap = 18;
    const margin = 8;
    const right = size.width - w - margin;
    const bottom = size.height - h - margin;
    const header = size.header;
    const footer = size.height - 94;
    const left = clamp(x - w / 2, margin, right);
    const top = clamp(y - h / 2, Math.min(header, bottom), Math.max(header, footer - h));
    const placements = [];
    if (x - w - gap >= margin) placements.push([x - w - gap, top]);
    if (x + gap <= right) placements.push([x + gap, top]);
    if (y - h - gap >= margin) placements.push([left, y - h - gap]);
    if (y + gap <= bottom) placements.push([left, y + gap]);
    // On phones the card spans nearly the entire width. It can also sit
    // just inside the toolbars if a neighbouring city needs the extra room.
    if (size.width <= 540) {
      if (y - gap >= header + h) placements.push([left, header]);
      if (y + gap <= footer - h) placements.push([left, footer - h]);
    }

    // Leave adjacent pins exposed, especially the closest neighbours in a cluster.
    let best = [left, top];
    let lowestCost = Infinity;
    for (const [l, t] of placements) {
      let cost = t < header ? 2 : (t + h > footer ? 0.1 : 0);
      for (const pin of pins) {
        if (pin === activePin || pin.dot.hidden) continue;
        if (pin.x < l - 9 || pin.x > l + w + 9 || pin.y < t - 9 || pin.y > t + h + 9) continue;
        cost += 1 / Math.max(1, Math.hypot(pin.x - x, pin.y - y));
      }
      if (cost < lowestCost) {
        best = [l, t];
        lowestCost = cost;
      }
      if (!cost) break;
    }
    note.style.left = `${best[0]}px`;
    note.style.top = `${best[1]}px`;
    return { x: best[0], y: best[1], w, h };
  }

  // At close range, show names where they fit without covering another marker.
  function positionLabels(card) {
    const visible = pins.filter(pin => !pin.dot.hidden);
    for (const pin of visible) pin.labelWidth = pin.label.offsetWidth;
    const occupied = visible.map(({ x, y }) => ({ x: x - 10, y: y - 10, w: 20, h: 20 }));
    if (card) occupied.push(card);
    for (const pin of visible) {
      const { x, y, label } = pin;
      label.style.visibility = "hidden";
      if (pin === activePin || y < size.header + 10 || y > size.height - 98) continue;
      const w = pin.labelWidth;
      const top = y - 10;
      for (const left of [x + 12, x - w - 12]) {
        if (left < 6 || left + w > size.width - 6) continue;
        if (occupied.some(b => left < b.x + b.w && left + w > b.x && top < b.y + b.h && top + 20 > b.y)) continue;
        label.style.left = `${left - x + 8}px`;
        label.style.visibility = "visible";
        occupied.push({ x: left, y: top, w, h: 20 });
        break;
      }
    }
  }

  function positionPins() {
    const tilt = view.lat * radians;
    const sinTilt = Math.sin(tilt);
    const cosTilt = Math.cos(tilt);
    for (const pin of pins) {
      const longitude = (pin.city.lon - view.lon) * radians;
      const [east, north, depth] = project(pin, longitude, sinTilt, cosTilt);
      const x = size.x + size.radius * east;
      const y = size.y - size.radius * north;
      pin.dot.hidden = depth <= 0 || x < 0 || y < 0 || x > size.width || y > size.height;
      if (pin.dot.hidden) continue;
      pin.x = x;
      pin.y = y;
      pin.dot.style.transform = `translate(${x}px, ${y}px)`;
      pin.dot.style.opacity = Math.min(1, depth * 7);
    }
    note.hidden = !activePin || activePin.dot.hidden;
    const card = note.hidden ? null : positionNote(activePin.x, activePin.y);
    markers.classList.toggle("close-up", view.zoom >= 18);
    if (view.zoom >= 18) positionLabels(card);
  }

  function schedule() {
    if (renderer && inView && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }

  // The Sun keeps moving with the clock even when rotation is paused.
  // Resync on return from a background tab, sleep or an offscreen section.
  function refreshSunlight() {
    clearTimeout(solarTimer);
    if (!renderer || !inView || document.hidden) return;
    const now = Date.now();
    sunlight = subsolarPoint(now);
    const iso = new Date(now).toISOString();
    clock.dateTime = iso;
    clock.textContent = iso.slice(11, 16) + " UTC";
    clock.setAttribute("aria-label", "Sunlight at " + clock.textContent);
    solarTimer = setTimeout(refreshSunlight, 60000 - now % 60000);
    schedule();
  }

  function draw(time) {
    frame = null;
    const dt = Math.min(50, time - (lastTime ?? time));
    lastTime = time;
    if (flight) {
      const progress = reducedMotion.matches ? 1 : clamp((time - flight.start) / 900, 0, 1);
      const ease = (1 - Math.cos(Math.PI * progress)) / 2;
      for (const key of ["lat", "lon"]) {
        view[key] = flight.from[key] + ease * (flight.to[key] - flight.from[key]);
      }
      view.zoom = flight.from.zoom * (flight.to.zoom / flight.from.zoom) ** ease;
      if (progress >= 1) {
        view.zoom = flight.to.zoom;
        highlight(flight.pin);
        flight = null;
      }
    } else if (zoomMotion) {
      advanceZoom(time);
    } else if (spinning && !activePin) {
      view.lon = (view.lon - dt * 0.0028 / Math.max(1, view.zoom)) % 360;
    }
    size.radius = size.baseRadius * view.zoom;
    renderer(view, size, time);
    positionPins();
    button("in").disabled = view.zoom >= maxZoom;
    button("out").disabled = view.zoom <= minZoom;
    if (flight || zoomMotion || (spinning && !activePin)) schedule();
  }

  function resize() {
    size.width = surface.clientWidth;
    size.height = surface.clientHeight;
    size.header = Math.max(clock.offsetTop + clock.offsetHeight, heading.offsetTop + heading.offsetHeight) + 6;
    size.ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(size.width * size.ratio);
    canvas.height = Math.round(size.height * size.ratio);
    const narrow = size.width <= 700;
    size.x = size.width / 2;
    size.y = size.height / 2 - (narrow ? 13 : 6);
    const spaceForControls = Math.min(size.height * 0.4, narrow ? 169 : 134);
    size.baseRadius = Math.min(size.width * 0.445, (size.height - spaceForControls) / 2);
    size.radius = size.baseRadius * view.zoom;
    schedule();
  }

  function setSpin(enabled) {
    spinning = enabled;
    const toggle = button("spin");
    toggle.classList.toggle("paused", !enabled);
    toggle.title = enabled ? "Pause rotation" : "Start rotation";
    toggle.setAttribute("aria-label", toggle.title);
    schedule();
  }

  function stopMotion() {
    zoomMotion = null;
    flight = null;
    setSpin(false);
    highlight(null);
  }

  function flyTo(target, pin) {
    stopMotion();
    const delta = (target.lon - view.lon) * radians;
    const lon = view.lon + Math.atan2(Math.sin(delta), Math.cos(delta)) / radians;
    flight = { from: { ...view }, to: { ...target, lon }, start: performance.now(), pin };
    schedule();
  }

  function anchorZoom({ x, y }, nextZoom) {
    const r = size.baseRadius * view.zoom;
    const nextR = size.baseRadius * nextZoom;
    const d2 = x * x + y * y;
    if (d2 >= Math.min(r, nextR) ** 2) return;

    // Invert the sphere projection at the pointer, then solve for the rotation
    // that keeps that same latitude and longitude at (x, y) after zooming.
    const z = Math.sqrt(r * r - d2);
    const nextZ = Math.sqrt(nextR * nextR - d2);
    const tilt = view.lat * radians;
    const north = (y * Math.cos(tilt) + z * Math.sin(tilt)) / r;
    const nextTilt = Math.asin(clamp(north * nextR / Math.hypot(y, nextZ), -1, 1)) - Math.atan2(y, nextZ);
    const offset = (depth, angle) => Math.atan2(x, depth * Math.cos(angle) - y * Math.sin(angle));
    view.lat = clamp(nextTilt / radians, -90, 90);
    view.lon += (offset(z, tilt) - offset(nextZ, view.lat * radians)) / radians;
  }

  function applyZoom(zoom, anchor) {
    if (anchor) anchorZoom(anchor, zoom);
    view.zoom = zoom;
  }

  // A critically damped spring in log scale makes the same gesture feel
  // equally fast at 1x and 100x. Integrate once per frame, not once per event.
  function advanceZoom(time) {
    const motion = zoomMotion;
    const dt = clamp(time - motion.time, 0, 34);
    motion.time = time;
    const delta = Math.log(view.zoom / motion.target);
    const k = motion.speed;
    const decay = Math.exp(-k * dt);
    const slope = motion.velocity + k * delta;
    const next = (delta + slope * dt) * decay;
    motion.velocity = (motion.velocity - k * slope * dt) * decay;
    if (Math.abs(next) < 0.00015 || next * delta <= 0 || reducedMotion.matches) {
      applyZoom(motion.target, motion.anchor);
      zoomMotion = null;
    } else {
      applyZoom(motion.target * Math.exp(next), motion.anchor);
    }
  }

  function zoomBy(factor, clientX, clientY) {
    if (factor === 1) return;
    flight = null;
    if (spinning) setSpin(false);
    const target = clamp((zoomMotion?.target ?? view.zoom) * factor, minZoom, maxZoom);
    let anchor;
    if (clientX !== undefined) {
      const rect = surface.getBoundingClientRect();
      anchor = { x: clientX - rect.left - size.x, y: size.y - (clientY - rect.top) };
    }
    if (reducedMotion.matches || pointers.size === 2) {
      // Pinch events already provide a continuous scale directly under the fingers.
      zoomMotion = null;
      applyZoom(target, anchor);
    } else {
      const velocity = zoomMotion?.velocity ?? 0;
      zoomMotion = {
        target, anchor,
        speed: anchor ? 0.048 : 0.032,
        velocity: velocity * (target - view.zoom) > 0 ? velocity : 0,
        time: zoomMotion?.time ?? performance.now(),
      };
    }
    schedule();
  }

  function openCountry(pin) {
    zoomMotion = null;
    setSpin(false);
    highlight(pin);
    openCountryMap(pin.city, surface);
  }

  function expand() {
    const expanded = stage.classList.toggle("is-expanded");
    document.body.classList.toggle("globe-expanded", expanded);
    const toggle = button("expand");
    toggle.setAttribute("aria-expanded", expanded);
    toggle.title = expanded ? "Exit expanded view" : "Expand globe";
    toggle.setAttribute("aria-label", toggle.title);
    if (expanded) surface.focus({ preventScroll: true });
    if (!expanded) stage.scrollIntoView({ block: "center", behavior: "instant" });
  }

  button("expand").addEventListener("click", expand);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && stage.classList.contains("is-expanded") && !document.body.classList.contains("modal-open")) {
      expand();
    }
  }, true);
  button("spin").addEventListener("click", () => {
    zoomMotion = null;
    flight = null;
    highlight(null);
    setSpin(!spinning);
  });
  button("reset").addEventListener("click", () => flyTo(initial));
  button("in").addEventListener("click", () => zoomBy(zoomStep));
  button("out").addEventListener("click", () => zoomBy(1 / zoomStep));
  picker.addEventListener("change", () => {
    const pin = pins[Number(picker.value)];
    picker.selectedIndex = 0;
    if (!renderer) return openCountryMap(pin.city, picker);
    surface.focus({ preventScroll: true });
    flyTo({ lat: pin.city.lat, lon: pin.city.lon, zoom: 1.8 }, pin);
  });

  const pointers = new Map();
  let pinchCenter;
  let tappedPin;
  let pendingOpen;
  let previewTap;
  let dragged;
  let hoveredPin;
  function pinAt(event) {
    if (!event.target.classList.contains("globe-pin")) return;
    // Hit areas can overlap. Pick the closest centre regardless of stacking order.
    const bounds = surface.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    let closest;
    let distance = Infinity;
    for (const pin of pins) {
      if (pin.dot.hidden) continue;
      const d = Math.hypot(pin.x - x, pin.y - y);
      if (d < distance) {
        closest = pin;
        distance = d;
      }
    }
    return closest;
  }

  surface.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    pendingOpen = null;
    tappedPin = pinAt(event);
    previewTap = event.pointerType === "touch" && tappedPin !== activePin;
    stopMotion();
    surface.focus({ preventScroll: true });
    surface.setPointerCapture(event.pointerId);
    dragged = pointers.size > 0;
    pointers.set(event.pointerId, event);
    if (pointers.size === 2) {
      // Touch points move in separate events. Lock the initial midpoint so
      // alternating finger updates don't pull the target off screen.
      const [a, b] = pointers.values();
      pinchCenter = { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 };
    }
  });

  surface.addEventListener("pointermove", (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) {
      if (!flight && event.pointerType === "mouse") {
        const pin = pinAt(event);
        if (pin || hoveredPin) highlight(pin);
        hoveredPin = pin;
      }
      return;
    }
    const dx = event.clientX - previous.clientX;
    const dy = event.clientY - previous.clientY;
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    dragged = true;
    pointers.set(event.pointerId, event);
    if (pointers.size === 2) {
      const other = [...pointers.values()].find((p) => p.pointerId !== event.pointerId);
      const distance = (p) => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
      zoomBy(distance(event) / Math.max(1, distance(previous)), pinchCenter.x, pinchCenter.y);
    } else {
      const degreesPerPixel = 1 / (size.radius * radians);
      view.lon -= dx * degreesPerPixel / Math.max(0.25, Math.cos(view.lat * radians));
      view.lat = clamp(view.lat + dy * degreesPerPixel, -90, 90);
      schedule();
    }
  });

  surface.addEventListener("pointerup", (event) => {
    if (!dragged && tappedPin) {
      if (previewTap) highlight(tappedPin);
      else pendingOpen = tappedPin;
    }
    pointers.delete(event.pointerId);
    tappedPin = null;
    schedule();
  });
  // On touch screens the browser sends a click after pointerup. Opening the
  // dialog earlier can send that same tap to a different marker under it.
  surface.addEventListener("click", () => {
    if (pendingOpen) openCountry(pendingOpen);
    pendingOpen = null;
  });
  surface.addEventListener("pointercancel", (event) => {
    pointers.delete(event.pointerId);
    tappedPin = null;
    schedule();
  });
  surface.addEventListener("pointerleave", () => {
    if (hoveredPin) highlight(null);
    hoveredPin = null;
  });
  surface.addEventListener("wheel", (event) => {
    const pin = pinAt(event);
    if (pin) surface.focus({ preventScroll: true });
    if (document.activeElement !== surface && !stage.classList.contains("is-expanded")) return;
    event.preventDefault();
    const pixels = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * size.height : event.deltaY;
    // Keep the city under the pointer even when the cursor is on the edge of the dot.
    const rect = pin?.dot.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : event.clientX;
    const y = rect ? rect.top + rect.height / 2 : event.clientY;
    zoomBy(Math.exp(clamp(-pixels * 0.002, -0.65, 0.65)), x, y);
  }, { passive: false });
  surface.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && activePin && !activePin.dot.hidden) {
      event.preventDefault();
      openCountry(activePin);
      return;
    }
    if (event.key === "+" || event.key === "=") return zoomBy(zoomStep);
    if (event.key === "-") return zoomBy(1 / zoomStep);
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
    stopMotion();
    const step = 12 / view.zoom;
    if (event.key === "ArrowLeft") view.lon -= step;
    if (event.key === "ArrowRight") view.lon += step;
    if (event.key === "ArrowUp") view.lat = Math.min(90, view.lat + step);
    if (event.key === "ArrowDown") view.lat = Math.max(-90, view.lat - step);
    schedule();
  });

  async function loadGlobe() {
    try {
      renderer = await makeRenderer();
      stage.classList.remove("unavailable");
      stage.classList.add("ready");
      status.hidden = true;
      refreshSunlight();
      resize();
    } catch (error) {
      console.error("Globe unavailable", error);
      stage.classList.add("unavailable");
      status.textContent = "The 3D globe couldn’t load. Pick a place to open its country map.";
    }
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    renderer?.dispose();
    renderer = null;
    clearTimeout(solarTimer);
    cancelAnimationFrame(frame);
    frame = null;
    stage.classList.remove("ready");
    status.hidden = false;
  });
  canvas.addEventListener("webglcontextrestored", loadGlobe);
  new ResizeObserver(resize).observe(stage);
  const preload = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    preload.disconnect();
    loadGlobe();
  }, { rootMargin: "600px" });
  preload.observe(stage);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    refreshSunlight();
  }).observe(stage);
  document.addEventListener("visibilitychange", refreshSunlight);
  window.addEventListener("pageshow", refreshSunlight);
  reducedMotion.addEventListener("change", () => setSpin(!reducedMotion.matches));
  setSpin(spinning);
})();
