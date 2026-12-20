// Offline artwork for the portfolio. Run with Node and sharp to bake the
// travel globe's local NASA textures into a single, static view of the Midwest.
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

async function horizon() {
  const [day, night, clouds] = await Promise.all(["day","night","clouds"].map(
    name => texture("globe-" + name + ".webp")
  ));
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (x/scale - cx) / radius, dy = (cy - y/scale) / radius;
      const distance = Math.hypot(dx,dy);
      const h = (distance - 1) * radius;
      const light = 0.53 + 0.47 * Math.exp(-(((x/scale - 475)/260) ** 2));
      let red, green, blue, alpha = 1;
      if (h > 0) {
        const air = Math.exp(-h/16), rim = Math.exp(-h/3);
        alpha = light * (0.48 * Math.exp(-h/54) + 0.46 * air + 0.3 * rim);
        red = 0.04 + rim * 0.38;
        green = 0.23 + air * 0.32 + rim * 0.35;
        blue = 0.94;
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
      }
      const i = 4 * (y * width + x);
      pixels[i] = byte(red);
      pixels[i+1] = byte(green);
      pixels[i+2] = byte(blue);
      pixels[i+3] = byte(alpha * clamp(x / (170*scale)) * clamp(y / (70*scale)));
    }
  }
  await sharp(pixels, {raw:{width,height,channels:4}}).webp({quality:94})
    .toFile(path.join(assets,"horizon.webp"));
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

Promise.all([horizon(), stars()]).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
