// EOxCloudless 2024, EPSG:4326. Keep the two most recent geographic images
// on the GPU so a new view can fade in without blanking the previous one.
function createGlobeDetail(gl, uniform, stage, redraw) {
  const credit = stage.querySelector(".globe-imagery");
  const status = stage.querySelector(".globe-resolution");
  const blend = uniform("detailBlend");
  const bounds = uniform("detailBounds");
  const previousBounds = uniform("previousBounds");
  const regionBounds = uniform("regionBounds");
  const regionBlend = uniform("regionBlend");
  const endpoint = "https://tiles.maps.eox.at/map?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap" +
    "&LAYERS=s2cloudless-2024&STYLES=&SRS=EPSG:4326&FORMAT=image/jpeg";
  const wrap = (n, period) => ((n % period) + period) % period;
  let timer, pending, target, loadedAt;

  function layer(unit, sampler) {
    gl.uniform1i(uniform(sampler), unit);
    gl.activeTexture(gl.TEXTURE0 + unit);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return { texture, rect: [0, 0, 0, 0] };
  }
  let current = layer(3, "detailMap");
  let previous = layer(4, "previousMap");
  const preview = layer(5, "regionMap");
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
    preview.rect = area.rect;
    preview.resolution = image.width / area.rect[2];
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
    const scale = size.ratio > 1 ? 1.6 : 1.15;
    const cols = 2 ** Math.round(Math.log2(2 * Math.PI * size.radius * scale / 128));
    const rows = cols / 2;
    const u = wrap(0.5 + view.lon / 360, 1);
    const v = 0.5 - view.lat / 180;
    const left = Math.floor((u - dx) * cols - 0.5);
    const top = Math.max(0, Math.floor((v - dy) * rows - 0.5));
    const width = Math.min(cols, Math.ceil((u + dx) * cols + 0.5) - left);
    const height = Math.min(rows, Math.ceil((v + dy) * rows + 0.5)) - top;
    const maxWidth = Math.min(2048, size.width * scale * 1.4);
    const maxHeight = Math.min(1536, size.height * scale * 1.4);
    const pixels = Math.floor(Math.min(128, maxWidth / width, maxHeight / height));
    if (pixels < 8) return null;
    const rect = [left / cols, top / rows, width / cols, height / rows];
    return { key: [cols, left, top, width, height, pixels].join("/"), rect, cols, left, top, width, height, pixels };
  }

  async function load(area) {
    const { cols, left, top, width, height, pixels } = area;
    const controller = new AbortController();
    pending = controller;
    const timeout = setTimeout(() => controller.abort(), 40000);
    const images = [];
    status.textContent = "Loading satellite imagery…";
    try {
      // Only a view straddling ±180° needs a second request.
      for (let offset = 0; offset < width;) {
        const col = wrap(left + offset, cols);
        const count = Math.min(cols - col, width - offset);
        const step = 360 / cols;
        const box = [col * step - 180, 90 - (top + height) * step,
          (col + count) * step - 180, 90 - top * step];
        const url = endpoint + `&BBOX=${box.join(",")}&WIDTH=${count * pixels}&HEIGHT=${height * pixels}`;
        const response = await fetch(url, { signal: controller.signal, referrerPolicy: "no-referrer" });
        if (!response.ok) throw new Error("Imagery unavailable");
        const image = await createImageBitmap(await response.blob());
        images.push({ image, offset: offset * pixels });
        if (image.width !== count * pixels || image.height !== height * pixels) throw new Error("Invalid map size");
        offset += count;
      }
      if (pending !== controller) return;
      if (controller.signal.aborted) throw new Error("Imagery timed out");
      [current, previous] = [previous, current];
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, previous.texture);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, current.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width * pixels, height * pixels, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const { image, offset } of images) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, offset, 0, gl.RGBA, gl.UNSIGNED_BYTE, image);
      }
      current.rect = area.rect;
      current.resolution = cols * pixels;
      current.key = area.key;
      loadedAt = performance.now();
      status.textContent = "";
      redraw();
    } catch {
      if (pending === controller) status.textContent = "Showing local imagery";
    } finally {
      clearTimeout(timeout);
      for (const { image } of images) image.close();
      if (pending === controller) pending = null;
    }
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

  function visibility(layer, view, size) {
    return Math.min(1, Math.max(0, (coverage(layer, view, size) - 0.18) / 0.32));
  }

  function update(view, size, time, settled, reducedMotion) {
    const amount = Math.min(1, Math.max(0, (view.zoom - 2.2) / 1.8)) *
      Math.min(1, Math.max(0, (83 - Math.abs(view.lat)) / 4));
    if (amount && settled && coverage(preview, view, size) < 0.55) {
      let best, space = 0.35;
      for (const candidate of regions) {
        const margin = coverage(candidate, view, size);
        if (margin > space) {
          best = candidate;
          space = margin;
        }
      }
      if (best && best !== previewTarget && best.rect !== preview.rect) loadPreview(best);
    }
    const localMix = amount * visibility(preview, view, size);
    const enoughDetail = coverage(preview, view, size) >= 0.58 &&
      preview.resolution >= 2 * Math.PI * size.radius * Math.min(size.ratio, 1.5);
    const area = amount > 0 && settled && !enoughDetail ? region(view, size) : null;
    if (area?.key !== target) {
      cancel();
      target = area?.key;
      if (target && target !== current.key) timer = setTimeout(() => load(area), 220);
    }
    const fade = reducedMotion || !loadedAt ? 1 : Math.min(1, Math.max(0, (time - loadedAt) / 260));
    gl.uniform4fv(regionBounds, preview.rect);
    gl.uniform1f(regionBlend, localMix);
    gl.uniform4fv(bounds, current.rect);
    gl.uniform4fv(previousBounds, previous.rect);
    // A cached wide view can be coarser than the local preview after zooming in.
    const weight = layer => amount * visibility(layer, view, size) *
      (preview.resolution > layer.resolution ? 1 - localMix : 1);
    const oldMix = fade < 1 ? weight(previous) : 0;
    const newMix = fade * weight(current);
    gl.uniform2f(blend, oldMix, newMix);
    credit.hidden = !(localMix || oldMix || newMix);
    if (fade < 1) redraw();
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
