// Manual regeneration only. Normal builds serve the committed SVG without a map API.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const company = JSON.parse(await fs.readFile(path.join(root, 'src/data/global/company.json'), 'utf8'));
const { geo, serviceRadiusMiles: miles } = company;
if (!Number.isFinite(geo?.lat) || !Number.isFinite(geo?.lng) || !(miles > 0)) {
  throw new Error('Set valid shop coordinates and serviceRadiusMiles in company.json first.');
}
const width = 800;
const height = 760;
const earthRadius = 6371008.8;
const mercatorRadius = 6378137;
const radius = miles * 1609.344;
const radians = (degrees) => degrees * Math.PI / 180;
const centerLat = radians(geo.lat);
const centerLng = radians(geo.lng);
const mercatorY = (latitude) => Math.log(Math.tan(Math.PI / 4 + latitude / 2));
const centerX = mercatorRadius * centerLng;
const centerY = mercatorRadius * mercatorY(centerLat);
const scale = 300 * Math.cos(centerLat) * earthRadius / (radius * mercatorRadius);
const bounds = [
  centerX - width / 2 / scale, centerY - height / 2 / scale,
  centerX + width / 2 / scale, centerY + height / 2 / scale,
];

// USGS The National Map is public-domain cartography. Cache each exact extent.
const cache = path.join(root, `node_modules/.cache/service-area/usgs-${geo.lat}-${geo.lng}-${miles}.jpg`);
let basemap;
try {
  basemap = await fs.readFile(cache);
} catch {
  const url = new URL('https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/export');
  url.search = new URLSearchParams({
    bbox: bounds.join(','), bboxSR: '3857', imageSR: '3857',
    size: `${width},${height}`, dpi: '96', format: 'png32', f: 'image',
  });
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
    throw new Error(`USGS map request failed: ${response.status}`);
  }
  basemap = await sharp(Buffer.from(await response.arrayBuffer())).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
  await fs.mkdir(path.dirname(cache), { recursive: true });
  await fs.writeFile(cache, basemap);
}

// Geodesic destination points keep the 20-mile boundary correct in Web Mercator.
const boundary = Array.from({ length: 181 }, (_, index) => {
  const bearing = radians(index * 2);
  const distance = radius / earthRadius;
  const latitude = Math.asin(Math.sin(centerLat) * Math.cos(distance) + Math.cos(centerLat) * Math.sin(distance) * Math.cos(bearing));
  const longitude = centerLng + Math.atan2(Math.sin(bearing) * Math.sin(distance) * Math.cos(centerLat), Math.cos(distance) - Math.sin(centerLat) * Math.sin(latitude));
  const x = width / 2 + (mercatorRadius * longitude - centerX) * scale;
  const y = height / 2 - (mercatorRadius * mercatorY(latitude) - centerY) * scale;
  return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
}).join('') + 'Z';
const escape = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="760" viewBox="0 0 800 760" role="img" aria-labelledby="title desc">
<title id="title">Car Key Supply: ${miles}-mile mobile service area</title>
<desc id="desc">A ${miles}-mile straight-line radius centered on ${escape(company.address)}, Elbridge, NY. Basemap: USGS The National Map (public domain). Shop coordinates: US Census address geocoder. Driving distances vary.</desc>
<metadata>Center: ${geo.lat}, ${geo.lng}; radius: ${radius} meters; projection: EPSG:3857; basemap: https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer</metadata>
<defs><image id="basemap" href="data:image/jpeg;base64,${basemap.toString('base64')}" width="800" height="760"/><clipPath id="coverage"><path d="${boundary}"/></clipPath><style>text{font-family:Arial,sans-serif}</style></defs>
<use href="#basemap"/>
<rect width="800" height="760" fill="#fffdf9" fill-opacity=".35"/>
<g clip-path="url(#coverage)"><use href="#basemap"/><rect width="800" height="760" fill="#b98b6e" fill-opacity=".12"/></g>
<path d="${boundary}" fill="none" stroke="#fffdf9" stroke-width="6"/>
<path d="${boundary}" fill="none" stroke="#815139" stroke-width="3" stroke-dasharray="9 7"/>
<path d="M400 380L580 140" fill="none" stroke="#815139" stroke-width="2" stroke-dasharray="5 6"/>
<rect x="460" y="205" width="132" height="42" rx="21" fill="#fffdf9" stroke="#815139"/>
<text x="526" y="233" text-anchor="middle" font-size="22" font-weight="700" fill="#70412b">${miles} miles</text>
<circle cx="400" cy="380" r="17" fill="#815139" stroke="#fffdf9" stroke-width="5"/>
<circle cx="400" cy="380" r="5" fill="#fffdf9"/>
<rect x="294" y="404" width="212" height="72" rx="12" fill="#161616"/>
<text x="400" y="434" text-anchor="middle" font-size="23" font-weight="700" fill="#fffdf9">Car Key Supply</text>
<text x="400" y="459" text-anchor="middle" font-size="20" fill="#fffdf9">Elbridge shop</text>
<g transform="translate(750 49)"><path d="M0 25V-10M-7 0L0-10L7 0" stroke="#4e514b" stroke-width="2" fill="none"/><text y="-18" text-anchor="middle" font-size="18" fill="#373b35">N</text></g>
<rect x="18" y="694" width="232" height="48" rx="12" fill="#fffdf9"/>
<circle cx="40" cy="718" r="9" fill="#b98b6e" fill-opacity=".3" stroke="#815139" stroke-width="2"/>
<text x="59" y="725" font-size="20" fill="#373b35">Mobile service area</text>
</svg>`;
const output = path.join(root, 'public/assets/maps/service-area.svg');
await fs.mkdir(path.dirname(output), { recursive: true });
await fs.writeFile(output, svg);
console.log(`Generated ${path.relative(root, output)} (${Math.round(Buffer.byteLength(svg) / 1024)} KB), ${miles}-mile radius.`);
