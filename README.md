# Quan (Ethan) Yuan's Homepage

A static personal website for Quan (Ethan) Yuan, built for GitHub Pages. The site presents an academic and engineering profile with an introduction, research interests, experience, selected projects, news, a CV page, and a More About Me page with sports, travel, and an interactive visited-cities map.

Live site:

```text
https://quany05.github.io/
```

## Pages

- `index.html` - homepage with the Evanston horizon, Travel Globe viewer, intro, research, experience, projects, news, and contact links.
- `cv.html` - web version of the CV, with education, experience, projects, skills, and honors.
- `more-about-me.html` - personal interests, sports, travel photos, and the interactive Travel Globe.

## Project Structure

```text
quanyuan_personal_website/
├── index.html
├── cv.html
├── more-about-me.html
├── styles.css
├── script.js
├── assets/
│   ├── quan-yuan-photo.jpg
│   ├── quan-yuan-cv.pdf
│   ├── project and travel images
│   └── map assets
└── scripts/
    └── helper scripts for generated assets
```

The root-level HTML files are intentional. GitHub Pages can serve this site directly from the repository root without any build step.

## Run Locally

From this folder:

```sh
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Deploy To GitHub Pages

Create a public GitHub repository named:

```text
quany05.github.io
```

Then push this folder to the repository:

```sh
git init
git add .
git commit -m "Publish personal homepage"
git branch -M main
git remote add origin https://github.com/quany05/quany05.github.io.git
git push -u origin main
```

In GitHub, go to `Settings > Pages`, then choose:

- Source: `Deploy from a branch`
- Branch: `main`
- Folder: `/root`

The site will be available at `https://quany05.github.io/` after GitHub Pages finishes deploying.

## Update Content

- Edit `index.html` for homepage content, project cards, and news.
- Edit `cv.html` for the web CV.
- Edit `more-about-me.html` for sports, travel photos, and the Travel Globe section. The optional flat world map is stored in `#world-map-template`.
- Edit `styles.css` for layout and visual design.
- Edit `script.js` for navigation, project dialogs and the visited cities. The homepage and More About Me share the markup in `globe-view.js`. The globe and country views use `globe.js`, `globe-detail.js`, `country-map.js`, and `landmarks.js`.
- Replace files in `assets/` when updating photos, project images, maps, or the PDF CV.

## Daylight and the Travel Globe

Each visit starts in Auto mode. The site follows daylight in Evanston, Illinois. Choosing Day or Night overrides the site appearance during internal navigation in the same tab. Reloading the page or entering the site again resets the choice to Auto.

The globe, photo previews and country maps always use live sunlight. `daylight.js` calculates the Sun's position from UTC. Each city preview and country dialog uses the coordinates of the place on display. The view updates on a city change, every minute while visible and when the visitor returns to the tab.

The homepage shows a fixed view of North America. Its Evanston marker links to Google Maps. Explore Travel Globe opens the interactive viewer on demand. The checked-in files `assets/horizon.webp`, `assets/horizon-day.webp`, `assets/stars.webp` and `assets/globe-preview.webp` work directly on GitHub Pages. To regenerate the artwork from the globe's local NASA textures, run `node scripts/render-horizon.js` with the optional Node package `sharp` available. The pin in `styles.css` uses the artwork coordinates documented in the script.

The globe uses small WebP previews from `assets/landmarks/`. All current locations have `hd: true` in `landmarks.js`. The country dialog loads the matching file from `assets/landmarks/hd/` after the selection settles. Both views fill the photo area. Use `position` to set the crop focus and `portrait: true` for a taller desktop preview. When replacing a photo, update both sizes, the version in its image URL and the photo credits.

The globe uses local EOxCloudless 2024 previews at two resolutions. The files follow `assets/globe-tiles/{columns}/{row}-{column}.webp`, numbered from the northwest corner of the world. Each 1024-pixel tile spans 360° divided by the column count in both directions. The 8 × 4 and 32 × 16 grids cover the entire globe independently of the travel pins. At closer zoom levels, the browser requests additional EOX WGS84 tiles from the center out. Missing tiles leave the underlying view visible.

To rebuild the previews, run `node scripts/build-globe-tiles.js <source-directory>` with `sharp` available. The source directory contains a 16 × 8 grid of 2048 × 2048 JPEGs named `{column}-{row}.jpg` from the EOX WMS layer `s2cloudless-2024` in EPSG:4326. Column 0 starts at 180° W, row 0 starts at 90° N, and each square spans 22.5°. See [imagery credits](assets/landmarks/credits.html) for the source and license.

## Notes

This site is intentionally dependency-free: plain HTML, CSS, and JavaScript. That keeps it simple to preview locally and easy to publish on GitHub Pages.
