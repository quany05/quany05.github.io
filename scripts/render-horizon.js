// Offline artwork for the portfolio. Run with Node and sharp to bake the
// travel globe's local NASA textures into both horizons and the globe preview.
const sharp = require("sharp");
const path = require("node:path");
const assets = path.join(__dirname, "../assets");
const pi = Math.PI;
const rad = pi / 180;
const clamp = t => Math.min(1, Math.max(0, t));
const byte = x => Math.round(clamp(x) * 255);

async function texture(file) {
  const { data, info: { width, height } } = await sharp(path.join(assets, file))
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return (u, v, channel = 0) => {
    const x = (u - Math.floor(u)) * width;
    const y = Math.min(height - 1.01, v * height);
    const a = x % 1, b = y % 1;
    const i = (Math.floor(y) * width + Math.floor(x)) * 3 + channel;
    const j = i + (Math.floor(x) === width - 1 ? 1 - width : 1) * 3;
    return ((data[i] * (1-a) + data[j] * a) * (1-b)
      + (data[i+3*width] * (1-a) + data[j+3*width] * a) * b) / 255;
  };
}

// 1140 × 655 artwork coordinates. The homepage pin is fixed at (665, 350).
const scale = 2, width = 1140 * scale, height = 655 * scale;
const radius = 1080, cx = 1020, cy = 1190;
const roll = Math.atan2(cx - 665, cy - 350);
const tilt = 42.0451 * rad - Math.asin(Math.hypot(cx - 665, cy - 350) / radius);
const cos = Math.cos(tilt), sin = Math.sin(tilt);
const rollCos = Math.cos(roll), rollSin = Math.sin(roll);

async function renderViews() {
  const [day, night, clouds] = await Promise.all(["day","night","clouds"].map(
    name => texture("globe-" + name + ".webp")
  ));
  const pixels = Buffer.alloc(width * height * 4);
  const daylight = Buffer.alloc(pixels.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (x/scale - cx) / radius, dy = (cy - y/scale) / radius;
      const distance = Math.hypot(dx,dy);
      const h = (distance - 1) * radius;
      const light = 0.53 + 0.47 * Math.exp(-(((x/scale - 475)/260) ** 2));
      let red, green, blue, alpha = 1;
      const i = 4 * (y * width + x);
      if (h > 0) {
        const air = Math.exp(-h/16), rim = Math.exp(-h/3);
        alpha = light * (0.48 * Math.exp(-h/54) + 0.46 * air + 0.3 * rim);
        red = 0.04 + rim * 0.38;
        green = 0.23 + air * 0.32 + rim * 0.35;
        blue = 0.94;
        daylight[i] = 255;
        daylight[i+1] = 255;
        daylight[i+2] = 255;
      } else {
        // Ray/sphere intersection, roll the horizon, then rotate into the map.
        const z = Math.sqrt(1-distance*distance);
        const north = dy*rollCos - dx*rollSin;
        const east = dx*rollCos + dy*rollSin;
        const u = 0.5 + (Math.atan2(east,z*cos - north*sin) - 87.6877*rad)/(2*pi);
        const v = 0.5 - Math.asin(north*cos + z*sin)/pi;
        const cloud = clouds(u,v);
        const land = clamp((day(u,v,1) - day(u,v,2))*7 + 0.35);
        const relief = day(u,v,1) * (0.5 + 0.5 * land);
        const lamps = Math.max(0,night(u,v) - 0.016);
        const haze = Math.pow(1-z,3) * light;
        const rim = Math.exp(h/6) * light;
        const detail = (cloud * 0.55 + relief * 0.6) * (0.48 + 1.05*light*(1-z));
        red = 0.005 + detail*0.34 + 0.12*haze + 0.37*rim + lamps*2.34;
        green = 0.03 + detail*0.64 + 0.43*haze + 0.53*rim + lamps*1.32;
        blue = 0.089 + detail*1.07 + 0.98*haze + 0.6*rim + lamps*0.47;

        // Light the same terrain and cloud layer from above for the daytime sky.
        const atmosphere = 0.66 * Math.pow(1 - z, 2.2) + rim * 0.55;
        const sun = 0.78 + 0.36*z;
        const mist = clamp(0.84 * cloud);
        const terrain = (k, water) => sun * day(u,v,k) + (1-land)*water;
        daylight[i]   = byte(terrain(0,0.015)*(1-mist) + mist*0.97 + atmosphere*0.64);
        daylight[i+1] = byte(terrain(1,0.17)*(1-mist) + mist + atmosphere*0.94 + 0.035);
        daylight[i+2] = byte(terrain(2,0.31)*(1-mist) + mist + atmosphere + 0.092);
      }
      pixels[i] = byte(red);
      pixels[i+1] = byte(green);
      pixels[i+2] = byte(blue);
      pixels[i+3] = daylight[i+3] = byte(alpha * clamp(x / (170*scale)) * clamp(y / (70*scale)));
    }
  }
  await sharp(pixels, {raw:{width,height,channels:4}}).webp({quality:94})
    .toFile(path.join(assets,"horizon.webp"));
  await sharp(daylight, {raw:{width,height,channels:4}}).webp({quality:93})
    .toFile(path.join(assets,"horizon-day.webp"));

  // Small globe for the launcher, looking at East Asia around sunset.
  const size = 240, preview = Buffer.alloc(size*size*4);
  const tilt = 24*rad;
  for (let y=0; y<size; y++) {
    for (let x=0; x<size; x++) {
      const dx = (2*x+1)/size-1, dy = 1-(2*y+1)/size;
      const r2 = dx*dx+dy*dy;
      if (r2 > 1) continue;
      const z = Math.sqrt(1-r2);
      const u = 0.5 + (113*rad + Math.atan2(dx,z*Math.cos(tilt)-dy*Math.sin(tilt)))/(2*pi);
      const v = 0.5 - Math.asin(dy*Math.cos(tilt)+z*Math.sin(tilt))/pi;
      const light = clamp(0.76 - dx*1.25 + dy*0.46);
      const haze = Math.pow(1-z,2);
      const cloud = clouds(u,v);
      const lamps = night(u,v);
      const i = 4*(y*size+x);
      const terrain = (k,sea) => day(u,v,k) + sea*clamp((day(u,v,2)-day(u,v))*9);
      preview[i]   = byte((terrain(0,0) + cloud*0.66)*light + lamps*(1-light)*2 + 0.28*haze);
      preview[i+1] = byte((terrain(1,0.16) + cloud*0.71)*light + lamps*(1-light) + 0.78*haze + 0.07);
      preview[i+2] = byte((terrain(2,0.42) + cloud*0.67)*light + lamps*(1-light)*0.5 + haze + 0.18);
      preview[i+3] = byte((1-r2)*size/4);
    }
  }
  await sharp(preview, {raw:{width:size,height:size,channels:4}}).webp({quality:94})
    .toFile(path.join(assets,"globe-preview.webp"));
}

// Sparse, repeatable field, with more faint stars than bright ones.
async function stars() {
  const size = 1400;
  const dots = Buffer.alloc(size*size*4);
  let seed = 105;
  function random() {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for(let n=0; n<1450; n++) {
    const x=random()*size, y=random()*size;
    const power = random()**6;
    const tint = 0.59 + 0.41*random();
    for (let j = -12; j<=12; j++) {
      for (let k = -12; k<=12; k++) {
        const d=Math.hypot(j - x%1,k - y%1);
        const a=(0.26 + power)*Math.exp(-d*d/(0.72+power*1.64)) + 0.16*power*Math.exp(-d/4);
        if (a<0.005) continue;
        const i=4*(((Math.floor(y)+size+k)%size)*size + (Math.floor(x)+size+j)%size);
        dots[i]=byte(tint);
        dots[i+1]=byte(0.6 + 0.4*tint);
        dots[i+2]=255;
        dots[i+3]=Math.max(byte(a),dots[i+3]);
      }
    }
  }
  await sharp(dots,{raw:{width:size,height:size,channels:4}})
    .webp({lossless:true}).toFile(path.join(assets,'stars.webp'));
}

Promise.all([renderViews(), stars()]).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
