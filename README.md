# Chez Nous

Sample website for Chez Nous, the French café at 157 Haverstock Hill, Belsize Park, London NW3 4QT.

A static site with no build step: `index.html`, `styles.css`, `main.js` and `scene.js`. The whole page sits over a three.js model of the café's shopfront (vendored in `vendor/`): the slate "Chez Nous" fascia, the pale yellow awning, the varnished timber doors with the gold swirl, the "Coffee" and "We are open" neons, the black lanterns, red brick and white sash windows above, and the pavement terrace with red tablecloths, wicker and black rattan chairs, the folded parasol and the hedge planters. Scrolling moves the camera along the terrace and the time of day from 8am to late evening (the header clock follows). All textures are drawn on canvas, so there are no image files. Static meshes are merged by material to keep draw calls low, and the scene drops its resolution if frames run slow. Without WebGL a flat colour backdrop shows instead.

Fonts are self-hosted in `fonts/` (Young Serif, Yellowtail, Albert Sans; all SIL Open Font License, Latin subsets from Fontsource).

Run locally:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

Facts on the page, checked 11 December 2026 against at least two of SquareMeal, Time Out, Intravel, TripAligner and the Food Standards Agency register: name, address, phone (020 7483 3373), French café with pavement seating, a daily special and a set menu, private parties on request, vegetarian/vegan/gluten-free options.

Confirmed 11 December 2026 from the Google listing Jaden shared (Chez Nous Café, 4.1 from 271 reviews, £10–20): closes 11pm, Instagram @cheznousbelsizepark. The dish list on the page comes from the Google listing's menu highlights; eggs Benedict and the full English are also praised in its review summary.

Before launch:
- Confirm full opening hours, especially Sunday (Intravel says Sun 9am–10pm) and opening time (8am in two listings).
- Get the real menu and prices (Google menu highlights only; it's also on Uber Eats).
- Confirm "Belsize Park station" wording (TripAligner and Tripadvisor say it is opposite the station).
- Add the café's own photos if wanted.
