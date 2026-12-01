# Asset sources

The original Nova template license and WebScale attribution are retained in `LICENSE.md` and the site footer.

- Photos: the user supplied `hero.png`, `two-key-fobs.png`, `right-car-keys.png` and `shop.webp`. Responsive WebP/AVIF versions are generated beside the originals; shop variants include an explicit width suffix. Template demonstration photos have been removed.
- Branding: the user supplied `public/assets/images/logo.jpeg`, displayed in the header. `public/icon.svg` and `public/og-image.svg` are the editable Car Key Supply source graphics. The favicon and sharing PNG files are generated from them.
- Fonts: Satoshi font files were included with the original template and remain self-hosted in `public/fonts/`.
- Icons: the Phosphor font and generated CSS come from `@phosphor-icons/web`; its license is retained in `public/licenses/phosphor.txt`.
- Smooth scrolling: `public/js/lenis-lib.min.js` is a vendored Lenis library. Its license is retained in `public/licenses/lenis.txt`.
- Service-area map: `public/assets/maps/service-area.svg` uses the public-domain [USGS Topo basemap](https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer) from USGS The National Map with a geodesic 20-mile coverage overlay. The source is credited beside the map. Shop coordinates were verified with the [US Census address geocoder](https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address=598%20State%20Route%205%2C%20Elbridge%2C%20NY%2013060&benchmark=Public_AR_Current&format=json). Regenerate with `npm run assets:map`; normal builds and page views use the committed local SVG without contacting a map provider.

Retain upstream notices when redistributing these assets, and use replacement photos and branding for which the business has permission.
