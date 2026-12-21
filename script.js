const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const navLinks = [...document.querySelectorAll(".site-nav a[href^='#']")];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);
const year = document.querySelector("#year");

if (year) {
  year.textContent = new Date().getFullYear();
}

if (navToggle && siteNav) {
  const setNavigation = (isOpen) => {
    siteNav.classList.toggle("open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));
  };

  navToggle.addEventListener("click", () => setNavigation(!siteNav.classList.contains("open")));
  document.addEventListener("click", (event) => {
    if (!siteNav.classList.contains("open") || navToggle.contains(event.target)) return;
    if (!siteNav.contains(event.target) || event.target.closest("a")) setNavigation(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !siteNav.classList.contains("open")) return;
    setNavigation(false);
    navToggle.focus();
  });
  window.matchMedia("(max-width: 1000px)").addEventListener("change", () => setNavigation(false));
}

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      navLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${entry.target.id}`;
        link.classList.toggle("active", isActive);
      });
    });
  },
  {
    rootMargin: "-35% 0px -55% 0px",
    threshold: 0.01,
  },
);

sections.forEach((section) => observer.observe(section));

const visitedCities = [
  { name: "Champaign", lat: 40.1164, lon: -88.2434, country: "united-states", color: "red", note: "Lived here from Aug 2024 to May 2026" },
  { name: "Chicago", lat: 41.8781, lon: -87.6298, country: "united-states", color: "orange", note: "multiple times since 2024" },
  { name: "Evanston", lat: 42.0451, lon: -87.6877, country: "united-states", color: "red", note: "Lived here since Sept 2026" },
  { name: "Milwaukee", lat: 43.0389, lon: -87.9065, country: "united-states", color: "blue", note: "Oct 2026" },
  { name: "Buffalo", lat: 42.8864, lon: -78.8784, country: "united-states", color: "blue", note: "July 2016" },
  { name: "Boston", lat: 42.3601, lon: -71.0589, country: "united-states", color: "blue", note: "July 2016" },
  { name: "New Haven", lat: 41.3083, lon: -72.9279, country: "united-states", color: "blue", note: "July 2016" },
  { name: "New York", lat: 40.7128, lon: -74.0060, country: "united-states", color: "blue", note: "July 2016" },
  { name: "Philadelphia", lat: 39.9526, lon: -75.1652, country: "united-states", color: "blue", note: "July 2016" },
  { name: "Salt Lake City", lat: 40.7608, lon: -111.8910, country: "united-states", color: "blue", note: "July 2016" },
  { name: "Las Vegas", lat: 36.1716, lon: -115.1391, country: "united-states", color: "blue", note: "July 2016" },
  { name: "Los Angeles", lat: 34.0522, lon: -118.2437, country: "united-states", color: "orange", note: "Aug 2016, Mar 2026" },
  { name: "San Diego", lat: 32.7157, lon: -117.1611, country: "united-states", color: "orange", note: "Aug 2016, Mar 2026" },
  { name: "Yellowstone National Park", lat: 44.4280, lon: -110.5885, country: "united-states", color: "blue", note: "July 2016" },
  { name: "Grand Canyon National Park", lat: 36.0544, lon: -112.1401, country: "united-states", color: "blue", note: "July 2016" },
  { name: "Cincinnati", lat: 39.1031, lon: -84.5120, country: "united-states", color: "orange", note: "Jun 2025, Dec 2025" },
  { name: "Indianapolis", lat: 39.7684, lon: -86.1581, country: "united-states", color: "blue", note: "Dec 2025" },
  { name: "Gatlinburg", lat: 35.7143, lon: -83.5102, country: "united-states", color: "blue", note: "July 2025" },
  { name: "Nashville", lat: 36.1627, lon: -86.7816, country: "united-states", color: "blue", note: "July 2025" },
  { name: "Fresno", lat: 36.7378, lon: -119.7871, country: "united-states", color: "blue", note: "Nov 2025" },
  { name: "Great Smoky Mountains National Park", lat: 35.6118, lon: -83.4895, country: "united-states", color: "blue", note: "July 2025" },
  { name: "Yosemite National Park", lat: 37.8651, lon: -119.5383, country: "united-states", color: "blue", note: "Nov 2025" },
  { name: "Sequoia National Park", lat: 36.4864, lon: -118.5658, country: "united-states", color: "blue", note: "Nov 2025" },
  { name: "Toronto", lat: 43.6532, lon: -79.3832, country: "canada", color: "blue", note: "July 2017" },
  { name: "Kingston", lat: 44.2312, lon: -76.4860, country: "canada", color: "blue", note: "July 2017" },
  { name: "Calgary", lat: 51.0447, lon: -114.0719, country: "canada", color: "blue", note: "July 2017" },
  { name: "Edmonton", lat: 53.5461, lon: -113.4938, country: "canada", color: "blue", note: "July 2017" },
  { name: "Ottawa", lat: 45.4215, lon: -75.6972, country: "canada", color: "blue", note: "July 2017" },
  { name: "Vancouver", lat: 49.2827, lon: -123.1207, country: "canada", color: "blue", note: "Aug 2017" },
  { name: "Banff National Park", lat: 51.4968, lon: -115.9281, country: "canada", color: "blue", note: "July 2017" },
  { name: "Jasper National Park", lat: 52.8737, lon: -117.9543, country: "canada", color: "blue", note: "July 2017" },
  { name: "Yoho National Park", lat: 51.4993, lon: -116.4855, country: "canada", color: "blue", note: "July 2017" },
  { name: "Wuxi", lat: 31.4912, lon: 120.3119, country: "china", color: "red", note: "since Sept 2005 lived here" },
  { name: "Shanghai", lat: 31.2304, lon: 121.4737, country: "china", color: "orange", note: "multiple times since 2006" },
  { name: "Suzhou", lat: 31.2989, lon: 120.5853, country: "china", color: "orange", note: "multiple times since 2022" },
  { name: "Hangzhou", lat: 30.2741, lon: 120.1551, country: "china", color: "orange", note: "Aug 2012, Jun 2026, Jul 2026" },
  { name: "Wuhan", lat: 30.5928, lon: 114.3055, country: "china", color: "blue", note: "Jul 2009" },
  { name: "Changsha", lat: 28.2282, lon: 112.9388, country: "china", color: "blue", note: "Jul 2009" },
  { name: "Harbin", lat: 45.8038, lon: 126.5349, country: "china", color: "blue", note: "Jan 2013" },
  { name: "Sanya", lat: 18.2528, lon: 109.5119, country: "china", color: "blue", note: "Jul 2013" },
  { name: "Lijiang", lat: 26.8565, lon: 100.2279, country: "china", color: "blue", note: "Jul 2014" },
  { name: "Dali", lat: 25.6065, lon: 100.2676, country: "china", color: "blue", note: "Jul 2014" },
  { name: "Kunming", lat: 25.0389, lon: 102.7183, country: "china", color: "blue", note: "Jul 2014" },
  { name: "Guangzhou", lat: 23.1291, lon: 113.2644, country: "china", color: "orange", note: "Jan 2015, Jul 2026" },
  { name: "Huangshan", lat: 29.7147, lon: 118.3375, country: "china", color: "blue", note: "Jan 2016" },
  { name: "Dunhuang", lat: 40.1421, lon: 94.6619, country: "china", color: "blue", note: "Jul 2015" },
  { name: "Xining", lat: 36.6171, lon: 101.7781, country: "china", color: "blue", note: "Jul 2015" },
  { name: "Zhangye", lat: 38.9259, lon: 100.4498, country: "china", color: "blue", note: "Jul 2015" },
  { name: "Xi'an", lat: 34.3416, lon: 108.9398, country: "china", color: "blue", note: "Aug 2015" },
  { name: "Xiamen", lat: 24.4798, lon: 118.0894, country: "china", color: "blue", note: "Jan 2017" },
  { name: "Beijing", lat: 39.9042, lon: 116.4074, country: "china", color: "blue", note: "Jul 2010" },
  { name: "Shijiazhuang", lat: 38.0428, lon: 114.5149, country: "china", color: "blue", note: "Jul 2010" },
  { name: "Changzhou", lat: 31.8107, lon: 119.9741, country: "china", color: "blue", note: "Apr 2019" },
  { name: "Nanjing", lat: 32.0603, lon: 118.7969, country: "china", color: "blue", note: "Jun 2018" },
  { name: "Zhuhai", lat: 22.2707, lon: 113.5767, country: "china", color: "blue", note: "Jul 2026" },
  { name: "Zhongshan", lat: 22.5176, lon: 113.3928, country: "china", color: "blue", note: "Jul 2026" },
  { name: "Shunde", lat: 22.8058, lon: 113.2939, country: "china", color: "orange", note: "Aug 2024, Jul 2026" },
  { name: "Jiangmen", lat: 22.5787, lon: 113.0819, country: "china", color: "blue", note: "Jul 2026" },
  { name: "Shenzhen", lat: 22.5431, lon: 114.0579, country: "china", color: "blue", note: "Jul 2026" },
  { name: "Jieyang", lat: 23.5497, lon: 116.3727, country: "china", color: "blue", note: "Jul 2026" },
  { name: "Chaozhou", lat: 23.6567, lon: 116.6226, country: "china", color: "orange", note: "Aug 2024, Jul 2026" },
  { name: "Shantou", lat: 23.3541, lon: 116.6819, country: "china", color: "orange", note: "Aug 2024, Jul 2026" },
  { name: "Guilin", lat: 25.2736, lon: 110.2900, country: "china", color: "blue", note: "Aug 2023" },
  { name: "Hong Kong", lat: 22.3193, lon: 114.1694, country: "china", color: "orange", note: "multiple times since 2023" },
  { name: "Macau", lat: 22.1987, lon: 113.5439, country: "china", color: "orange", note: "Dec 2022, Jun 2023" },
  { name: "Kyoto", lat: 35.0116, lon: 135.7681, country: "japan", color: "blue", note: "Aug 2026" },
  { name: "Nara", lat: 34.6851, lon: 135.8048, country: "japan", color: "blue", note: "Aug 2026" },
  { name: "Tokyo", lat: 35.6762, lon: 139.6503, country: "japan", color: "blue", note: "Aug 2026" },
  { name: "Kamakura", lat: 35.3192, lon: 139.5467, country: "japan", color: "blue", note: "Aug 2026" },
  { name: "Heidelberg", lat: 49.3988, lon: 8.6724, country: "germany", color: "blue", note: "July 2019" },
  { name: "Frankfurt", lat: 50.1109, lon: 8.6821, country: "germany", color: "blue", note: "July 2019" },
  { name: "Stuttgart", lat: 48.7758, lon: 9.1829, country: "germany", color: "blue", note: "July 2019" },
  { name: "Munich", lat: 48.1351, lon: 11.5820, country: "germany", color: "blue", note: "July 2019" },
  { name: "Nice", lat: 43.7102, lon: 7.2620, country: "france", color: "blue", note: "July 2019" },
  { name: "Paris", lat: 48.8566, lon: 2.3522, country: "france", color: "blue", note: "July 2019" },
  { name: "Provence", lat: 43.9493, lon: 4.8055, country: "france", color: "blue", note: "July 2019" },
  { name: "Monaco", lat: 43.7384, lon: 7.4246, country: "monaco", color: "blue", note: "July 2019" },
  { name: "Venice", lat: 45.4408, lon: 12.3155, country: "italy", color: "blue", note: "July 2019" },
  { name: "Florence", lat: 43.7696, lon: 11.2558, country: "italy", color: "blue", note: "July 2019" },
  { name: "Rome", lat: 41.9028, lon: 12.4964, country: "italy", color: "blue", note: "July 2019" },
];

const modals = [...document.querySelectorAll(".modal-backdrop")];
const backgroundContent = document.querySelectorAll("body > header, body > main, body > footer");
let activeModalTrigger = null;

const openModal = (modal, trigger) => {
  if (!modal) return;

  activeModalTrigger = trigger;
  backgroundContent.forEach((element) => { element.inert = true; });
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  modal.querySelector(".modal-close")?.focus();
};

const closeModal = (modal) => {
  if (!modal) return;

  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  backgroundContent.forEach((element) => { element.inert = false; });
  activeModalTrigger?.focus();
};

const modalTriggerFor = (target) => {
  if (!(target instanceof Element)) return null;
  if (target.closest("a[href]")) return null;
  return target.closest("[data-modal-target]");
};

document.addEventListener("click", (event) => {
  const trigger = modalTriggerFor(event.target);
  if (!trigger) return;

  const modal = document.querySelector(`#${trigger.dataset.modalTarget}`);
  openModal(modal, trigger);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;

  const trigger = modalTriggerFor(event.target);
  if (!trigger) return;

  event.preventDefault();
  const modal = document.querySelector(`#${trigger.dataset.modalTarget}`);
  openModal(modal, trigger);
});

modals.forEach((modal) => {
  modal.querySelector(".modal-close")?.addEventListener("click", () => closeModal(modal));
  modal.addEventListener("click", (event) => {
    if (event.target !== modal) return;
    closeModal(modal);
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;

  const openModalElement = modals.find((modal) => modal.classList.contains("open"));
  closeModal(openModalElement);
});
