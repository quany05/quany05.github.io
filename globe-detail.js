// EOxCloudless 2024, EPSG:4326. Keep the two most recent geographic images
// on the GPU so a new view can fade in without blanking the previous one.
function createGlobeDetail(gl, uniform, stage, redraw) {
  const credit = stage.querySelector(".globe-imagery");
  const status = stage.querySelector(".globe-resolution");
  const slots = ["region", "previous", "detail", "extra"].map(name => ({
    sampler: uniform(name + "Map"), bounds: uniform(name + "Bounds"),
  }));
  const blend = uniform("detailBlend");
  const endpoint = "https://tiles.maps.eox.at/map?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap" +
    "&LAYERS=s2cloudless-2024&STYLES=&SRS=EPSG:4326&FORMAT=image/jpeg";
  const wrap = (n, period) => ((n % period) + period) % period;
  const filtering = gl.getExtension("EXT_texture_filter_anisotropic");
  const maxWidth = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 2560);
  const maxHeight = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 2048);
  const ramp = value => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  };
  let timer, pending, target;

  function layer(unit) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (filtering) gl.texParameterf(gl.TEXTURE_2D, filtering.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return { unit, texture, rect: [0, 0, 0, 0], resolution: 0, weight: 0 };
  }
  let current = layer(3);
  let previous = layer(4);
  const preview = layer(5);
  // A quick network preview must not evict the last full-resolution view.
  const quick = layer(6);
  const layers = [current, previous, preview, quick];
  let previewTarget;

  // Local EOxCloudless previews cover the travel pins. Bounds are west, south,
  // east, north in degrees, matching the WMS layer used for closer views.
  const regions = [
    ["western-america", -129, 29, -105, 57],
    ["eastern-america", -95, 31, -67, 51],
    ["europe", -2, 38, 18, 54],
    ["western-china", 90, 20, 115, 45],
    ["eastern-china", 106, 15, 126, 44],
    ["northeast-asia", 122, 28, 145, 51]
  ].map(([name, w, s, e, n]) => ({
    name, rect: [(w + 180) / 360, (90 - n) / 180, (e - w) / 360, (n - s) / 180]
  }));

  async function loadPreview(area) {
    previewTarget = area;
    const image = new Image();
    image.src = `assets/globe-regions/${area.name}.jpg`;
    try {
      await image.decode();
    } catch {
      return; // The global textures and online detail work independently.
    }
    if (previewTarget !== area) return;
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, preview.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    preview.loadedAt = performance.now();
    preview.rect = area.rect;
    preview.resolution = image.width / area.rect[2];
    layers.sort((a, b) => a.resolution - b.resolution);
    redraw();
  }

  function region(view, size) {
    // Invert the orthographic projection at the edges of the viewport.
    // The corner towards the nearest pole spans the most longitude.
    const tilt = Math.abs(view.lat) * Math.PI / 180;
    const x = size.x / size.radius;
    const y = Math.max(size.y, size.height - size.y) / size.radius;
    const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    const dx = Math.atan2(x, z * Math.cos(tilt) - y * Math.sin(tilt)) / (2 * Math.PI);
    const dy = (tilt - Math.asin(z * Math.sin(tilt) - y * Math.cos(tilt))) / Math.PI;

    // Round outwards on a reusable geographic grid. Request a little beyond
    // the screen so small pans can keep using the same cached image.
    const density = 2 * Math.PI * size.radius * size.ratio;
    const cols = 2 ** Math.round(Math.log2(density / 128));
    const rows = cols / 2;
    const u = wrap(0.5 + view.lon / 360, 1);
    const v = 0.5 - view.lat / 180;
    const left = Math.floor((u - dx) * cols - 0.5);
    const top = Math.max(0, Math.floor((v - dy) * rows - 0.5));
    const width = Math.min(cols, Math.ceil((u + dx) * cols + 0.5) - left);
    const height = Math.min(rows, Math.ceil((v + dy) * rows + 0.5)) - top;
    // Size the two axes independently. A wide view at high latitude must not
    // reduce the vertical resolution, especially on a Retina display.
    const pixels = Math.ceil(density / cols / 8) * 8;
    const px = Math.min(Math.ceil(pixels * Math.cos(tilt)), Math.floor(maxWidth / width));
    const py = Math.min(pixels, Math.floor(maxHeight / height));
    const resolution = cols * Math.min(px / Math.cos(tilt), py);
    if (px < 8 || py < 8 || resolution < 4400) return null;
    const rect = [left / cols, top / rows, width / cols, height / rows];
    const key = [cols, left, top, width, height, px, py].join("/");
    return { key, rect, cols, left, top, width, height, px, py, resolution };
  }

  async function load(area, pass = "full") {
    const small = pass !== "full";
    const { cols, left, top, width, height } = area;
    const px = small ? Math.ceil(area.px / 2) : area.px;
    const py = small ? Math.ceil(area.py / 2) : area.py;
    const controller = new AbortController();
    pending = controller;
    let timeout;
    const images = [];
    status.textContent = "Loading satellite imagery…";
    try {
      // The server can take much longer to deliver one large Retina image
      // than a few smaller pieces. Split on grid lines and at the date line,
      // and keep the preview on screen until the whole texture is ready.
      const large = width * px * height * py > 1800000;
      const tileWidth = large && width * px > 1400 ? Math.ceil(width / 2) : width;
      const tileHeight = large && height * py > 1100 ? Math.ceil(height / 2) : height;
      const step = 360 / cols;
      const tiles = [];
      for (let y = 0; y < height; y += tileHeight) {
        const h = Math.min(tileHeight, height - y);
        for (let x = 0; x < width;) {
          const col = wrap(left + x, cols);
          const w = Math.min(tileWidth, cols - col, width - x);
          const box = [col * step - 180, 90 - (top + y + h) * step,
            (col + w) * step - 180, 90 - (top + y) * step];
          tiles.push({ box, x: x * px, y: y * py, w: w * px, h: h * py });
          x += w;
        }
      }
      async function fetchTile({ box, x, y, w, h }) {
        const url = endpoint + `&BBOX=${box.join(",")}&WIDTH=${w}&HEIGHT=${h}`;
        const response = await fetch(url, { signal: controller.signal, referrerPolicy: "no-referrer", cache: "force-cache" });
        if (!response.ok) throw new Error("Imagery unavailable");
        const image = await createImageBitmap(await response.blob());
        images.push({ image, x, y });
        if (image.width !== w || image.height !== h) throw new Error("Invalid map size");
      }
      for (let i = 0; i < tiles.length; i += 2) {
        timeout = setTimeout(() => controller.abort(), small ? 12000 : 30000);
        const pair = await Promise.allSettled(tiles.slice(i, i + 2).map(fetchTile));
        clearTimeout(timeout);
        if (pair.some(tile => tile.status === "rejected")) throw new Error("Incomplete map");
      }
      if (pending !== controller) return;
      if (controller.signal.aborted) throw new Error("Imagery timed out");
      if (!small) [current, previous] = [previous, current];
      const layer = small ? quick : current;
      gl.activeTexture(gl.TEXTURE0 + layer.unit);
      gl.bindTexture(gl.TEXTURE_2D, layer.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width * px, height * py, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const { image, x, y } of images) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, image);
      }
      gl.generateMipmap(gl.TEXTURE_2D);
      layer.rect = area.rect;
      layer.resolution = area.resolution * px / area.px;
      layer.key = area.key;
      layer.loadedAt = performance.now();
      layers.sort((a, b) => a.resolution - b.resolution);
      if (pass !== "preview") status.textContent = "";
      redraw();
    } catch {
      if (pending !== controller || pass === "preview") return;
      // A slower connection can still provide finer detail than the regional
      // image. Retry the same extent with one quarter of the pixels, once.
      if (!small && navigator.onLine && area.resolution > 9000 && quick.key !== area.key) {
        timer = setTimeout(() => load(area, "fallback"), 250);
      } else {
        status.textContent = "Showing available imagery";
      }
    } finally {
      clearTimeout(timeout);
      for (const { image } of images) image.close();
      if (pending === controller) pending = null;
    }
  }

  async function refine(area) {
    // For large jumps, get a screen-sized pass first instead of waiting for
    // a multi-megapixel Retina image while a city fills the screen.
    const { width, height, px, py, resolution } = area;
    const covered = layers.some(layer => layer.weight > 0.85 && layer.resolution >= resolution * 0.4);
    if (!covered && quick.key !== area.key && resolution > 11000 && width * height * px * py > 1800000) {
      await load(area, "preview");
      if (target !== area.key) return;
    }
    await load(area);
  }

  function cancel() {
    clearTimeout(timer);
    pending?.abort();
    pending = null;
    target = null;
    status.textContent = "";
  }

  function coverage(layer, view, size) {
    const [left, top, width, height] = layer.rect;
    if (!width) return 0;
    const x = wrap(0.5 + view.lon / 360 - left, 1);
    const y = 0.5 - view.lat / 180 - top;
    // Don't leave a small sharp rectangle floating on the globe after zooming out.
    return Math.min(Math.min(x, width - x) * 2 * Math.cos(view.lat * Math.PI / 180) / size.width,
      Math.min(y, height - y) / size.height) * Math.PI * size.radius;
  }

  function update(view, size, time, settled, reducedMotion) {
    const circumference = 2 * Math.PI * size.radius * size.ratio;
    const amount = ramp((view.zoom - 1.8) / 1.5) * ramp((83 - Math.abs(view.lat)) / 4);
    // Start decoding a local region while zooming. A partial region can
    // already sharpen the centre before the full viewport arrives.
    const margin = coverage(preview, view, size);
    if (amount && margin < 0.5) {
      let best, space = Math.max(0.045, margin * 1.2);
      for (const candidate of regions) {
        const distance = coverage(candidate, view, size);
        if (distance > space) {
          best = candidate;
          space = distance;
        }
      }
      if (best && best !== previewTarget) loadPreview(best);
    }
    const fade = (start, duration) => reducedMotion || start == null ? 1 : ramp((time - start) / duration);
    const localFade = fade(preview.loadedAt, 180);
    const localMix = amount * localFade * ramp((margin - 0.025) / 0.22);
    const enoughDetail = margin >= 0.6 && preview.resolution >= circumference;

    // Keep the last useful image in flight while the camera is moving.
    // Reversing the last zoom can often be served from GPU memory alone.
    if (settled || !amount) {
      const area = amount && !enoughDetail ? region(view, size) : null;
      const key = area?.key ?? null;
      if (key !== target) {
        cancel();
        target = key;
        if (key && key === previous.key) {
          [current, previous] = [previous, current];
        } else if (key && key !== current.key) {
          timer = setTimeout(() => refine(area), 110);
        }
      }
    }
    const detailFade = fade(current.loadedAt, 210);
    const quickFade = fade(quick.loadedAt, 160);
    // Composite from coarsest to finest. Keep the wider map under a sharp
    // local image, so its feathered edges never expose blurry global pixels.
    const weight = layer => amount * ramp((coverage(layer, view, size) - 0.09) / 0.40);
    preview.weight = localMix;
    quick.weight = quick.key === current.key && detailFade === 1 ? 0 : quickFade * weight(quick);
    previous.weight = weight(previous);
    current.weight = detailFade * weight(current);
    for (const [i, layer] of layers.entries()) {
      gl.uniform1i(slots[i].sampler, layer.unit);
      gl.uniform4fv(slots[i].bounds, layer.rect);
    }
    gl.uniform4f(blend, layers[0].weight, layers[1].weight, layers[2].weight, layers[3].weight);
    credit.hidden = !layers.some(layer => layer.weight > 0);
    if (detailFade < 1 || localFade < 1 || quickFade < 1) redraw();
  }

  function retry() {
    cancel();
    redraw();
  }
  window.addEventListener("online", retry);
  return {
    update,
    dispose() {
      cancel();
      previewTarget = null;
      credit.hidden = true;
      window.removeEventListener("online", retry);
    }
  };
}
