// Local thumbnails for the travel globe and country maps. See assets/landmarks/credits.html for sources.
const globeLandmarks = {
  "Champaign": { name: "UIUC Main Quad & Foellinger Auditorium", image: "champaign.webp?v=3", hd: true },
  "Chicago": { name: "Chicago Skyline & Adler Planetarium", image: "chicago.webp?v=3", hd: true, position: "57% 40%" },
  "Evanston": { name: "Kellogg Global Hub, Northwestern University", image: "evanston.webp?v=3", hd: true },
  "Milwaukee": { name: "Milwaukee Art Museum", image: "milwaukee.webp?v=2", hd: true },
  "Buffalo": { name: "Niagara Falls", image: "buffalo.webp?v=2", hd: true, position: "12% 50%" },
  "Boston": { name: "Harvard University", image: "boston.webp?v=4", hd: true, position: "70% 50%" },
  "New Haven": { name: "Harkness Tower, Yale University", image: "new-haven.webp?v=3", hd: true, portrait: true, position: "50% 10%" },
  "New York": { name: "Statue of Liberty", image: "new-york.webp?v=2", hd: true, portrait: true, position: "0% 27%" },
  "Philadelphia": { name: "Independence Hall", image: "philadelphia.webp?v=1", hd: true, portrait: true, position: "50% 8%" },
  "Salt Lake City": { name: "Salt Lake Temple", image: "salt-lake-city.webp?v=2", hd: true, portrait: true, position: "53% 5%" },
  "Las Vegas": { name: "Las Vegas Strip", image: "las-vegas.webp?v=2", hd: true, position: "78% 50%" },
  "Los Angeles": { name: "Griffith Observatory", image: "los-angeles.webp?v=5", hd: true, wide: true, position: "45% 50%" },
  "San Diego": { name: "Balboa Park Botanical Building", image: "san-diego.webp?v=2", hd: true },
  "Yellowstone National Park": { name: "Old Faithful", image: "yellowstone-national-park.webp?v=2", hd: true, portrait: true, position: "37% 10%" },
  "Grand Canyon National Park": { name: "Grand Canyon", image: "grand-canyon-national-park.webp?v=2", hd: true },
  "Cincinnati": { name: "Roebling Suspension Bridge", image: "cincinnati.webp?v=2", hd: true, position: "80% 22%" },
  "Indianapolis": { name: "Soldiers and Sailors Monument", image: "indianapolis.webp?v=2", hd: true, portrait: true, position: "50% 22%" },
  "Gatlinburg": { name: "Gatlinburg Space Needle", image: "gatlinburg.webp?v=3", hd: true, portrait: true, position: "50% 72%" },
  "Nashville": { name: "Lower Broadway", image: "nashville.webp?v=2", hd: true, position: "40% 50%" },
  "Fresno": { name: "Tower Theatre", image: "fresno.webp?v=2", hd: true, portrait: true, position: "35% 0%" },
  "Great Smoky Mountains National Park": { name: "Kuwohi Observation Tower", image: "great-smoky-mountains-national-park.webp?v=2", hd: true, position: "30% 10%" },
  "Yosemite National Park": { name: "Tunnel View", image: "yosemite-national-park.webp?v=2", hd: true, position: "64% 50%" },
  "Sequoia National Park": { name: "General Sherman Tree", image: "sequoia-national-park.webp?v=2", hd: true, portrait: true, position: "50% 96%" },
  "Toronto": { name: "Toronto Skyline & CN Tower", image: "toronto.webp?v=2", hd: true, position: "29% 24%" },
  "Kingston": { name: "Kingston City Hall", image: "kingston.webp?v=2", hd: true, portrait: true, position: "50% 12%" },
  "Calgary": { name: "Calgary Tower", image: "calgary.webp?v=3", hd: true, portrait: true, position: "50% 30%" },
  "Edmonton": { name: "Alberta Legislature Building", image: "edmonton.webp?v=2", hd: true, portrait: true, position: "50% 6%" },
  "Ottawa": { name: "Parliament Hill", image: "ottawa.webp?v=2", hd: true, position: "48% 50%" },
  "Vancouver": { name: "Canada Place", image: "vancouver.webp?v=2", hd: true },
  "Banff National Park": { name: "Moraine Lake", image: "banff-national-park.webp?v=2", hd: true },
  "Jasper National Park": { name: "Spirit Island, Maligne Lake", image: "jasper-national-park.webp?v=2", hd: true },
  "Yoho National Park": { name: "Emerald Lake", image: "yoho-national-park.webp?v=2", hd: true, position: "15% 50%" },
  "Wuxi": { name: "Nanchang Street", image: "wuxi.webp?v=3", hd: true },
  "Shanghai": { name: "Lujiazui & Oriental Pearl Tower", image: "shanghai.webp?v=3", hd: true, portrait: true, position: "41% 41%" },
  "Suzhou": { name: "Humble Administrator’s Garden", image: "suzhou.webp?v=2", hd: true, position: "47% 60%" },
  "Hangzhou": { name: "West Lake", image: "hangzhou.webp?v=2", hd: true, position: "25% 50%" },
  "Wuhan": { name: "Yellow Crane Tower", image: "wuhan.webp?v=2", hd: true, portrait: true, position: "50% 5%" },
  "Changsha": { name: "Orange Isle", image: "changsha.webp?v=2", hd: true, position: "15% 50%" },
  "Harbin": { name: "Saint Sophia Cathedral", image: "harbin.webp?v=2", hd: true, position: "50% 6%" },
  "Sanya": { name: "Guanyin of Nanshan", image: "sanya.webp?v=2", hd: true, portrait: true, position: "50% 0%" },
  "Lijiang": { name: "Old Town of Lijiang", image: "lijiang.webp?v=2", hd: true, position: "72% 10%" },
  "Dali": { name: "Three Pagodas", image: "dali.webp?v=2", hd: true, portrait: true, position: "50% 20%" },
  "Kunming": { name: "Stone Forest", image: "kunming.webp?v=2", hd: true },
  "Guangzhou": { name: "Pearl River & Canton Tower", image: "guangzhou.webp?v=2", hd: true, portrait: true, position: "50% 35%" },
  "Huangshan": { name: "Yellow Mountains", image: "huangshan.webp?v=2", hd: true },
  "Dunhuang": { name: "Mogao Caves", image: "dunhuang.webp?v=2", hd: true, portrait: true, position: "50% 20%" },
  "Xining": { name: "Chaka Salt Lake, Qinghai", image: "xining.webp?v=4", hd: true, position: "17% 50%" },
  "Zhangye": { name: "Rainbow Mountains", image: "zhangye.webp?v=2", hd: true },
  "Xi'an": { name: "Terracotta Army", image: "xian.webp?v=2", hd: true, position: "50% 44%" },
  "Xiamen": { name: "Gulangyu Island", image: "xiamen.webp?v=2", hd: true, position: "44% 50%" },
  "Beijing": { name: "Forbidden City", image: "beijing.webp?v=2", hd: true },
  "Shijiazhuang": { name: "Longxing Temple, Zhengding", image: "shijiazhuang.webp?v=3", hd: true, position: "50% 54%" },
  "Changzhou": { name: "Tianning Pagoda", image: "changzhou.webp?v=2", hd: true, position: "89% 18%" },
  "Nanjing": { name: "Xuanwu Lake", image: "nanjing.webp?v=4", hd: true, portrait: true },
  "Zhuhai": { name: "Fisher Girl Statue", image: "zhuhai.webp?v=2", hd: true, position: "100% 50%" },
  "Zhongshan": { name: "Sun Yat-sen Memorial Museum", image: "zhongshan.webp?v=2", hd: true },
  "Shunde": { name: "Qinghui Garden", image: "shunde.webp?v=2", hd: true, position: "46% 50%" },
  "Jiangmen": { name: "Chikan Overseas Chinese Ancient Town", image: "jiangmen.webp?v=4", hd: true, position: "26% 50%" },
  "Shenzhen": { name: "Futian Skyline & Ping An Finance Center", image: "shenzhen.webp?v=2", hd: true, position: "53% 14%" },
  "Jieyang": { name: "Jinxian Gate", image: "jieyang.webp?v=2", hd: true, portrait: true, position: "50% 18%" },
  "Chaozhou": { name: "Guangji Bridge", image: "chaozhou.webp?v=3", hd: true, position: "90% 50%" },
  "Shantou": { name: "Queshi Bridge", image: "shantou.webp?v=2", hd: true, portrait: true, position: "42% 16%" },
  "Guilin": { name: "Elephant Trunk Hill", image: "guilin.webp?v=2", hd: true, position: "46% 50%" },
  "Hong Kong": { name: "Victoria Harbour", image: "hong-kong.webp?v=2", hd: true },
  "Macau": { name: "Ruins of St. Paul’s", image: "macau.webp?v=2", hd: true, portrait: true, position: "50% 9%" },
  "Kyoto": { name: "Kinkaku-ji", image: "kyoto.webp?v=2", hd: true, portrait: true, position: "50% 53%" },
  "Nara": { name: "Sika Deer in Nara Park", image: "nara.webp?v=3", hd: true },
  "Tokyo": { name: "Tokyo Tower", image: "tokyo.webp?v=3", hd: true, portrait: true, position: "97% 40%" },
  "Kamakura": { name: "Enoshima Sea Candle from Shichirigahama Beach", image: "kamakura.webp?v=3", hd: true, position: "30% 46%" },
  "Heidelberg": { name: "Heidelberg Castle", image: "heidelberg.webp?v=2", hd: true },
  "Frankfurt": { name: "Römer", image: "frankfurt.webp?v=2", hd: true, position: "45% 10%" },
  "Stuttgart": { name: "Mercedes-Benz Museum", image: "stuttgart.webp?v=2", hd: true },
  "Munich": { name: "Marienplatz", image: "munich.webp?v=2", hd: true, portrait: true, position: "33% 5%" },
  "Nice": { name: "Promenade des Anglais", image: "nice.webp?v=2", hd: true },
  "Paris": { name: "Eiffel Tower", image: "paris.webp?v=3", hd: true, portrait: true, position: "50% 8%" },
  "Provence": { name: "Sénanque Abbey", image: "provence.webp?v=2", hd: true, position: "29% 50%" },
  "Monaco": { name: "Monte Carlo Casino", image: "monaco.webp?v=2", hd: true },
  "Venice": { name: "Rialto Bridge", image: "venice.webp?v=2", hd: true },
  "Florence": { name: "Florence Cathedral", image: "florence.webp?v=2", hd: true, portrait: true, position: "65% 8%" },
  "Rome": { name: "Colosseum", image: "rome.webp?v=2", hd: true, portrait: true, position: "38% 5%" },
};

function visitDetails({ color, note }) {
  if (color === "red") {
    const dates = note.replace(/^Lived here from /, "").replace(" to ", " – ")
      .replace(/^(Lived here )?since /, "Since ").replace(/ lived here$/, "");
    return ["Lived here", dates];
  }
  if (note.startsWith("multiple times since ")) {
    return ["2+ visits", note.replace("multiple times since ", "Since ")];
  }
  return [color === "orange" ? `${note.split(", ").length} visits` : "1 visit", note];
}

// Both views use the same photo framing, visit counts and residence dates.
function createPlaceCard(note, onPhotoError) {
  const photo = note.querySelector("img");
  const view = note.closest(".country-map-dialog") || note;
  let upgradeTimer;
  let activeImage;
  if (view !== note) view.addEventListener("close", () => {
    if (view.open) return;
    clearTimeout(upgradeTimer);
    activeImage = null;
  });
  photo.addEventListener("load", () => {
    photo.style.visibility = "visible";
  });
  photo.addEventListener("error", () => {
    photo.parentElement.hidden = true;
    note.classList.remove("portrait", "wide");
    onPhotoError?.();
  });

  return (city) => {
    daylight.lightPlace(view, city);
    const landmark = globeLandmarks[city.name];
    const [frequency, dates] = visitDetails(city);
    note.dataset.color = city.color;
    note.querySelector("strong").textContent = city.name;
    note.querySelector(".globe-landmark").textContent = landmark?.name || "";
    note.querySelector(".globe-frequency").textContent = frequency;
    note.querySelector(".globe-date").textContent = dates;
    note.classList.toggle("portrait", Boolean(landmark?.portrait));
    note.classList.toggle("wide", Boolean(landmark?.wide));
    photo.parentElement.hidden = !landmark;
    if (landmark !== activeImage || !photo.naturalWidth) {
      clearTimeout(upgradeTimer);
      activeImage = landmark;
      if (!landmark) return [city.name, frequency, dates].join(", ");
      const src = `assets/landmarks/${landmark.image}`;
      photo.alt = landmark.name;
      photo.style.objectPosition = landmark.position || "";
      photo.style.visibility = "hidden";
      photo.src = src;
      note.style.setProperty("--photo", `url("${src}")`);
      // A brief hover only needs the thumbnail. Keep it visible until the
      // matching dialog image is decoded, including on slow connections.
      if (landmark.hd && view !== note) {
        upgradeTimer = setTimeout(async () => {
          const full = new Image();
          full.src = `assets/landmarks/hd/${landmark.image}`;
          try {
            await full.decode();
          } catch {
            return;
          }
          if (activeImage !== landmark || !view.open) return;
          photo.src = full.src;
          photo.parentElement.hidden = false;
        }, 90);
      }
    }
    return [city.name, landmark?.name, frequency, dates].filter(Boolean).join(", ");
  };
}
