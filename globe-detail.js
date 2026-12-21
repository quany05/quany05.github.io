// All levels use the same north-to-south, equirectangular grid. The first two
// are local EOxCloudless previews. Only close-ups need the online WMTS.
function createGlobeDetail(gl, uniform, stage, redraw) {
  const credit = stage.querySelector(".globe-imagery");
  const status = stage.querySelector(".globe-resolution");
  const endpoint = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024/default/WGS84";
  const slots = ["region", "previous", "detail", "extra"].map(name => ({
    sampler: uniform(name + "Map"), bounds: uniform(name + "Bounds"),
  }));
  const blend = uniform("detailBlend");
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const filtering = gl.getExtension("EXT_texture_filter_anisotropic");
  const wrap = (n, period) => ((n % period) + period) % period;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const ramp = value => {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  };

  function layer(unit) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (filtering) gl.texParameterf(gl.TEXTURE_2D, filtering.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return { unit, texture, rect: [0, 0, 0, 0], resolution: 0, weight: 0 };
  }

  const overview = layer(3);
  const regional = layer(4);
  let current = layer(5);
  let previous = layer(6);
  const layers = [overview, regional, current, previous];
  const overviewJob = {}, regionalJob = {}, detailJob = {};

  // Snap to tile edges, wrapping the column only when building the URL.
  // Keeping the texture contiguous across ±180° avoids a seam at the date line.
  function grid(view, cols, tile, width = 2, height = 2) {
    const rows = cols / 2;
    const u = wrap(0.5 + view.lon / 360, 1) * cols;
    const v = (0.5 - view.lat / 180) * rows;
    const left = width === cols ? 0 : Math.round(u - width / 2);
    const top = clamp(Math.round(v - height / 2), 0, rows - height);
    return {
      key: [cols, wrap(left, cols), top, width, height].join("/"),
      rect: [left / cols, top / rows, width / cols, height / rows],
      resolution: cols * tile,
      width, height, cols, tile, left, top, u, v
    };
  }

  function localGrid(view, size, cols) {
    // The eight overview columns form a continuous cap around either pole.
    if (cols === 8 && Math.abs(view.lat) > 73 && maxTextureSize >= 8192) {
      return grid(view, cols, 1024, cols, 1);
    }
    // Deep zooms often lie well inside one tile. Leave a margin for
    // panning, but avoid downloading three neighbours we won't see.
    const single = grid(view, cols, 1024, 1, 1);
    return coverage(single.rect, view, size) >= 0.74 ? single : grid(view, cols, 1024);
  }

  function closeUp(view, size) {
    // Match the globe's screen density to a standard WGS84 zoom level.
    // Stable URLs let the browser reuse tiles across pans and zoom reversals.
    const density = 2 * Math.PI * size.radius * size.ratio;
    const cols = 2 ** Math.round(Math.log2(density / 256));
    if (cols <= 32) return null;
    const cos = Math.max(0.1, Math.cos(view.lat * Math.PI / 180));
    const across = cols / (2 * Math.PI * size.radius);
    const width = clamp(Math.ceil(size.width * across / cos) + 2, 3, 10);
    const height = clamp(Math.ceil(size.height * across) + 2, 3, 8);
    return grid(view, cols, 256, width, height);
  }

  function tiles(area) {
    const { width, height, cols, tile, left, top, u, v } = area;
    const queue = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const col = wrap(left + x, cols);
        const row = top + y;
        const url = tile === 1024
          ? `assets/globe-tiles/${cols}/${row}-${col}.webp`
          : `${endpoint}/${Math.log2(cols) - 1}/${row}/${col}.jpg`;
        const distance = Math.hypot(left + x + 0.5 - u, top + y + 0.5 - v);
        queue.push({ url, distance, x: x * tile, y: y * tile });
      }
    }
    return queue.sort((a, b) => a.distance - b.distance);
  }

  function bind(layer) {
    gl.activeTexture(gl.TEXTURE0 + layer.unit);
    gl.bindTexture(gl.TEXTURE_2D, layer.texture);
  }

  function begin(layer, area) {
    const { tile, width, height } = area;
    bind(layer);
    // Empty pixels are transparent, so each newly arrived tile reveals
    // detail immediately without waiting for the slowest corner.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width * tile, height * tile,
      0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    layer.key = area.key;
    layer.rect = area.rect;
    layer.resolution = area.resolution;
    layer.loadedAt = performance.now();
    layer.complete = false;
    layers.sort((a, b) => a.resolution - b.resolution);
  }

  async function load(job, area, local) {
    const controller = new AbortController();
    const { signal } = controller;
    job.controller = controller;
    const queue = tiles(area);
    const count = queue.length;
    let destination, received = 0, failed = 0;
    // The local layers stay usable when the external service stalls.
    const deadline = setTimeout(() => controller.abort(), local ? 10000 : 8000);
    const hint = !local && setTimeout(() => {
      if (job.controller === controller && !received) status.textContent = "Refining satellite view…";
    }, 450);

    async function worker() {
      while (!signal.aborted && queue.length) {
        const { url, x, y } = queue.shift();
        let image;
        try {
          const response = await fetch(url, { signal, cache: "force-cache", referrerPolicy: "no-referrer" });
          if (!response.ok) throw new Error("Tile unavailable");
          image = await createImageBitmap(await response.blob());
          if (signal.aborted) return;
          if (image.width !== area.tile || image.height !== area.tile) throw new Error("Invalid tile size");
          if (!destination) {
            if (!local) {
              [current, previous] = [previous, current];
              status.textContent = "";
            }
            destination = local || current;
            begin(destination, area);
          }
          bind(destination);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, image);
          received++;
          redraw();
        } catch {
          // Do not send a full screen of requests to an unreachable server.
          if (!signal.aborted && !received && ++failed >= 4) controller.abort();
        } finally {
          image?.close();
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(count, 6) }, worker));
    clearTimeout(deadline);
    clearTimeout(hint);
    if (job.controller !== controller) return;
    job.controller = null;
    if (!local) status.textContent = "";
    job.incomplete = received !== count;
    if (job.incomplete && local) redraw();
    if (destination) {
      destination.complete = received === count;
      bind(destination);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      redraw();
    }
  }

  function cancel(job) {
    clearTimeout(job.timer);
    job.controller?.abort();
    job.controller = null;
    job.key = null;
    if (job === detailJob) status.textContent = "";
  }

  function request(job, area, local) {
    const key = area?.key ?? null;
    if (job.key === key) return;
    cancel(job);
    if (!area) return;
    job.key = key;
    job.incomplete = false;
    if (local?.complete && local.rect[2] > area.rect[2]) {
      // The larger texture already covers this tile.
      const [left, top, width, height] = local.rect;
      const [x, y, w, h] = area.rect;
      if (wrap(x - left, 1) + w <= width && y >= top && y + h <= top + height) return;
    }
    if (!local && previous.key === key && previous.complete) [current, previous] = [previous, current];
    const cached = local || current;
    if (cached.key === key && cached.complete) return;
    job.timer = setTimeout(() => load(job, area, local), local ? 35 : 90);
  }

  function coverage(rect, view, size) {
    const [left, top, width, height] = rect;
    if (!width) return 0;
    const x = wrap(0.5 + view.lon / 360 - left, 1);
    const y = 0.5 - view.lat / 180 - top;
    const cos = Math.max(0.1, Math.cos(view.lat * Math.PI / 180));
    const horizontal = width === 1 ? Infinity : Math.min(x, width - x) * 2 * cos;
    const vertical = Math.min(top === 0 ? Infinity : y, top + height === 1 ? Infinity : height - y);
    return Math.min(horizontal / size.width, vertical / size.height) * Math.PI * size.radius;
  }

  function update(view, size, time, settled, reducedMotion) {
    const amount = ramp((view.zoom - 1.8) / 1.5);
    const region = view.zoom > 3.8 ? localGrid(view, size, 32) : null;
    const fills = region && coverage(region.rect, view, size) >= 0.62;
    request(overviewJob, amount && !fills ? localGrid(view, size, 8) : null, overview);
    request(regionalJob, region, regional);

    // Local previews can follow the gesture. Only ask for remote detail
    // once the camera stops, and only if it can add visible information.
    const area = settled && amount ? closeUp(view, size) : null;
    const enough = fills && area && !regionalJob.incomplete && area.resolution <= region.resolution;
    request(detailJob, enough ? null : area);

    for (const [i, layer] of layers.entries()) {
      const fade = reducedMotion || layer.loadedAt == null ? 1 : ramp((time - layer.loadedAt) / 170);
      const margin = coverage(layer.rect, view, size);
      layer.weight = amount * fade * ramp((margin - 0.015) / 0.19);
      gl.uniform1i(slots[i].sampler, layer.unit);
      gl.uniform4fv(slots[i].bounds, layer.rect);
      if (fade < 1) redraw();
    }
    gl.uniform4f(blend, layers[0].weight, layers[1].weight, layers[2].weight, layers[3].weight);
    credit.hidden = !layers.some(layer => layer.weight > 0);
  }

  function retry() {
    for (const job of [overviewJob, regionalJob, detailJob]) cancel(job);
    redraw();
  }
  window.addEventListener("online", retry);
  return {
    update,
    dispose() {
      for (const job of [overviewJob, regionalJob, detailJob]) cancel(job);
      credit.hidden = true;
      window.removeEventListener("online", retry);
    }
  };
}
