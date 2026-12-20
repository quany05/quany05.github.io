// Local thumbnails for the travel globe and country maps. See assets/landmarks/credits.html for sources.
const globeLandmarks = {
  "Champaign": { name: "UIUC Main Quad & Foellinger Auditorium", image: "champaign.webp?v=2" },
  "Chicago": { name: "Chicago Skyline & Adler Planetarium", image: "chicago.webp?v=2" },
  "Evanston": { name: "Kellogg Global Hub, Northwestern University", image: "evanston.webp?v=2" },
  "Milwaukee": { name: "Milwaukee Art Museum", image: "milwaukee.webp" },
  "Buffalo": { name: "Buffalo City Hall", image: "buffalo.webp", portrait: true },
  "Boston": { name: "Faneuil Hall", image: "boston.webp" },
  "New Haven": { name: "Harkness Tower", image: "new-haven.webp", portrait: true },
  "New York": { name: "Statue of Liberty", image: "new-york.webp", portrait: true },
  "Salt Lake City": { name: "Salt Lake Temple", image: "salt-lake-city.webp", portrait: true },
  "Las Vegas": { name: "Las Vegas Strip", image: "las-vegas.webp" },
  "Los Angeles": { name: "Hollywood Sign", image: "los-angeles.webp" },
  "San Diego": { name: "Balboa Park Botanical Building", image: "san-diego.webp" },
  "Yellowstone National Park": { name: "Old Faithful", image: "yellowstone-national-park.webp" },
  "Grand Canyon National Park": { name: "Grand Canyon", image: "grand-canyon-national-park.webp" },
  "Cincinnati": { name: "Roebling Suspension Bridge", image: "cincinnati.webp" },
  "Indianapolis": { name: "Soldiers and Sailors Monument", image: "indianapolis.webp", portrait: true },
  "Gatlinburg": { name: "Gatlinburg Space Needle", image: "gatlinburg.webp", portrait: true },
  "Nashville": { name: "Ryman Auditorium", image: "nashville.webp" },
  "Fresno": { name: "Tower Theatre", image: "fresno.webp" },
  "Great Smoky Mountains National Park": { name: "Kuwohi Observation Tower", image: "great-smoky-mountains-national-park.webp" },
  "Yosemite National Park": { name: "Tunnel View", image: "yosemite-national-park.webp" },
  "Sequoia National Park": { name: "General Sherman Tree", image: "sequoia-national-park.webp", portrait: true },
  "Toronto": { name: "CN Tower", image: "toronto.webp", portrait: true },
  "Kingston": { name: "Kingston City Hall", image: "kingston.webp" },
  "Calgary": { name: "Calgary Tower", image: "calgary.webp", portrait: true },
  "Edmonton": { name: "Alberta Legislature Building", image: "edmonton.webp" },
  "Ottawa": { name: "Parliament Hill", image: "ottawa.webp" },
  "Vancouver": { name: "Canada Place", image: "vancouver.webp" },
  "Banff National Park": { name: "Moraine Lake", image: "banff-national-park.webp" },
  "Jasper National Park": { name: "Spirit Island, Maligne Lake", image: "jasper-national-park.webp" },
  "Yoho National Park": { name: "Emerald Lake", image: "yoho-national-park.webp" },
  "Wuxi": { name: "Changchun Bridge, Yuantouzhu", image: "wuxi.webp?v=2" },
  "Shanghai": { name: "Oriental Pearl Tower", image: "shanghai.webp", portrait: true },
  "Suzhou": { name: "Humble Administrator’s Garden", image: "suzhou.webp" },
  "Hangzhou": { name: "West Lake", image: "hangzhou.webp" },
  "Wuhan": { name: "Yellow Crane Tower", image: "wuhan.webp", portrait: true },
  "Changsha": { name: "Orange Isle", image: "changsha.webp" },
  "Harbin": { name: "Saint Sophia Cathedral", image: "harbin.webp" },
  "Sanya": { name: "Guanyin of Nanshan", image: "sanya.webp", portrait: true },
  "Lijiang": { name: "Old Town of Lijiang", image: "lijiang.webp" },
  "Dali": { name: "Three Pagodas", image: "dali.webp" },
  "Kunming": { name: "Stone Forest", image: "kunming.webp" },
  "Guangzhou": { name: "Canton Tower", image: "guangzhou.webp", portrait: true },
  "Huangshan": { name: "Yellow Mountains", image: "huangshan.webp" },
  "Dunhuang": { name: "Mogao Caves", image: "dunhuang.webp" },
  "Xining": { name: "Kumbum Monastery", image: "xining.webp" },
  "Zhangye": { name: "Rainbow Mountains", image: "zhangye.webp" },
  "Xi'an": { name: "Terracotta Army", image: "xian.webp" },
  "Xiamen": { name: "Gulangyu Island", image: "xiamen.webp" },
  "Beijing": { name: "Forbidden City", image: "beijing.webp" },
  "Shijiazhuang": { name: "Hebei Museum", image: "shijiazhuang.webp?v=2" },
  "Changzhou": { name: "Tianning Pagoda", image: "changzhou.webp" },
  "Nanjing": { name: "Sun Yat-sen Mausoleum", image: "nanjing.webp" },
  "Zhuhai": { name: "Fisher Girl Statue", image: "zhuhai.webp" },
  "Zhongshan": { name: "Sun Yat-sen Memorial Museum", image: "zhongshan.webp" },
  "Shunde": { name: "Qinghui Garden", image: "shunde.webp" },
  "Jiangmen": { name: "Kaiping Diaolou", image: "jiangmen.webp" },
  "Shenzhen": { name: "Ping An Finance Center", image: "shenzhen.webp", portrait: true },
  "Jieyang": { name: "Jinxian Gate", image: "jieyang.webp" },
  "Chaozhou": { name: "Guangji Bridge", image: "chaozhou.webp?v=2", position: "90% 50%" },
  "Shantou": { name: "Queshi Bridge", image: "shantou.webp" },
  "Guilin": { name: "Elephant Trunk Hill", image: "guilin.webp" },
  "Hong Kong": { name: "Victoria Harbour", image: "hong-kong.webp" },
  "Macau": { name: "Ruins of St. Paul’s", image: "macau.webp" },
  "Kyoto": { name: "Kinkaku-ji", image: "kyoto.webp", portrait: true },
  "Nara": { name: "Sika Deer in Nara Park", image: "nara.webp?v=2" },
  "Tokyo": { name: "Tokyo Tower", image: "tokyo.webp", portrait: true },
  "Kamakura": { name: "Enoshima Sea Candle from Shichirigahama Beach", image: "kamakura.webp?v=2", position: "35% 50%" },
  "Heidelberg": { name: "Heidelberg Castle", image: "heidelberg.webp" },
  "Frankfurt": { name: "Römer", image: "frankfurt.webp" },
  "Stuttgart": { name: "Mercedes-Benz Museum", image: "stuttgart.webp" },
  "Munich": { name: "Marienplatz", image: "munich.webp" },
  "Nice": { name: "Promenade des Anglais", image: "nice.webp" },
  "Paris": { name: "Eiffel Tower", image: "paris.webp", portrait: true },
  "Provence": { name: "Sénanque Abbey", image: "provence.webp" },
  "Monaco": { name: "Monte Carlo Casino", image: "monaco.webp" },
  "Venice": { name: "Rialto Bridge", image: "venice.webp" },
  "Florence": { name: "Florence Cathedral", image: "florence.webp" },
  "Rome": { name: "Colosseum", image: "rome.webp" },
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
  photo.addEventListener("load", () => {
    photo.style.visibility = "visible";
  });
  photo.addEventListener("error", () => {
    photo.parentElement.hidden = true;
    note.classList.remove("portrait");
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
    photo.parentElement.hidden = !landmark;
    if (landmark) {
      const src = `assets/landmarks/${landmark.image}`;
      photo.alt = landmark.name;
      photo.style.objectPosition = landmark.position || "";
      if (photo.getAttribute("src") !== src || !photo.naturalWidth) {
        photo.style.visibility = "hidden";
        photo.src = src;
        note.style.setProperty("--photo", `url("${src}")`);
      }
    }
    return [city.name, landmark?.name, frequency, dates].filter(Boolean).join(", ");
  };
}
