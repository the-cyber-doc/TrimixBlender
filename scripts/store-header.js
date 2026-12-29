// The App Store's header artwork, drawn here and rendered by Playwright's Chromium (no image tool
// to install), into fastlane/artwork/ (generated, committed; uploaded by hand: APPSTORE.md):
//   npm run header
// Apple's sizes and art safe areas (App Store Connect > creative assets specifications):
// - the Universal asset, 5244 × 2950 (16:9, PNG only; also the Today and Games tabs' hero),
// - the product page header, 3840 × 1646 (21:9).
// Opaque PNG (no alpha channel), no text (nothing to translate, nothing cut by a crop): the
// sea's blue across the whole canvas (Apple's "auxiliary art area"), and in the safe area a
// single idea, a trimix fill by partial pressure: oxygen, then helium, then the top-up, in the
// app's gas colours (src/lib/bottle.ts) and its icon's bottle (static/favicon.svg).
import { chromium } from '@playwright/test';

/** @typedef {{ x: number, y: number, width: number, height: number }} Rect */
/** @typedef {{ file: string, width: number, height: number, safe: Rect }} Asset */

/** @type {Asset[]} */
export const ASSETS = [
	{
		file: 'fastlane/artwork/app-store-universal.png',
		width: 5244,
		height: 2950,
		safe: { x: 1921, y: 660, width: 1402, height: 962 }
	},
	{
		file: 'fastlane/artwork/app-store-header.png',
		width: 3840,
		height: 1646,
		safe: { x: 1097, y: 493, width: 1646, height: 661 }
	}
];

// Same values as src/lib/bottle.ts (GAS_COLORS) and static/favicon.svg.
const O2 = '#2f9e44';
const HE = '#8b5a2b';
const AIR = '#1c6dd0';
const EMPTY = '#ffffff';
const VALVE = '#dfe6ec';
const OUTLINE = '#1b1f24';
const BLUE = '#0b6e99'; // the icon's square

// The icon's bottle, in its 64-unit grid: 28 wide (x 18..46), 52 tall (y 6..58); its inside
// runs from y 15 (top of the dome) to 58.
const BODY = 'M18 27 Q18 16 32 15 Q46 16 46 27 L46 53 Q46 58 41 58 L23 58 Q18 58 18 53 Z';
const BOTTLE = { x: 18, y: 6, width: 28, height: 52, inside: 15, bottom: 58 };

/** The three stages of the fill: each band is [colour, top], as a share of the inside (from the bottom).
 * @type {[string, number][][]} */
const STAGES = [
	[[O2, 0.17]],
	[
		[O2, 0.17],
		[HE, 0.52]
	],
	[
		[O2, 0.17],
		[HE, 0.52],
		[AIR, 1]
	]
];

/** Space between two bottles, as a share of a bottle's width (an arrow sits in it). */
const GAP = 0.45;
/** The share of the safe area the artwork may fill, each way. */
const FILL = 0.9;

/**
 * Where the bottles go: as large as fits in the safe area (FILL of it), centred in it.
 * @param {Rect} safe
 */
export function layout(safe) {
	const n = STAGES.length;
	const ratio = BOTTLE.width / BOTTLE.height;
	const height = Math.min(safe.height * FILL, (safe.width * FILL) / ((n + (n - 1) * GAP) * ratio));
	const width = height * ratio;
	const total = n * width + (n - 1) * GAP * width;
	const x = safe.x + (safe.width - total) / 2;
	const y = safe.y + (safe.height - height) / 2;
	return {
		bottles: STAGES.map((_, i) => ({ x: x + i * (1 + GAP) * width, y, width, height })),
		total: { x, y, width: total, height }
	};
}

/** A fixed series of numbers in 0..1 (the bubbles are the same at every run).
 * @param {number} seed */
function random(seed) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2147483648;
		return s / 2147483648;
	};
}

/**
 * The artwork, as an SVG document.
 * @param {Asset} asset
 */
export function artwork({ width, height, safe }) {
	const { bottles } = layout(safe);
	const unit = bottles[0].height / BOTTLE.height; // one unit of the icon's grid, in px
	const rand = random(width + height);
	const bubbles = Array.from({ length: 70 }, () => {
		const r = unit * (0.4 + rand() * 1.6);
		return `<circle cx="${(rand() * width).toFixed(1)}" cy="${(rand() * height).toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke="#ffffff" stroke-opacity="${(0.08 + rand() * 0.17).toFixed(2)}" stroke-width="${(r / 6).toFixed(1)}"/>`;
	});
	const rays = Array.from({ length: 7 }, (_, i) => {
		const top = width * (0.1 + i * 0.13);
		const spread = width * 0.04;
		return `<polygon points="${top - spread},0 ${top + spread},0 ${top + spread * 6 - width * 0.12},${height} ${top - spread * 4 - width * 0.12},${height}" fill="#ffffff" fill-opacity="0.025"/>`;
	});
	const cx = safe.x + safe.width / 2;
	const cy = safe.y + safe.height / 2;
	const glow = `<ellipse cx="${cx}" cy="${cy}" rx="${safe.width * 0.75}" ry="${safe.height * 0.75}" fill="url(#glow)"/>`;

	const drawn = bottles.map((b, i) => {
		const inside = BOTTLE.bottom - BOTTLE.inside;
		const bands = STAGES[i].map(([color, top], j) => {
			const from = j ? STAGES[i][j - 1][1] : 0;
			const y = BOTTLE.bottom - top * inside;
			return `<rect x="${BOTTLE.x}" y="${y}" width="${BOTTLE.width}" height="${(top - from) * inside}" fill="${color}"/>`;
		});
		return (
			`<g transform="translate(${b.x - BOTTLE.x * unit} ${b.y - BOTTLE.y * unit}) scale(${unit})">` +
			`<ellipse cx="32" cy="59" rx="16" ry="2.2" fill="#000000" fill-opacity="0.25"/>` +
			`<rect x="24" y="6" width="16" height="5" rx="2" fill="${VALVE}"/>` +
			`<rect x="28" y="10" width="8" height="6" fill="${VALVE}"/>` +
			`<path d="${BODY}" fill="${EMPTY}"/>` +
			`<g clip-path="url(#body)">${bands.join('')}</g>` +
			`<path d="${BODY}" fill="none" stroke="${OUTLINE}" stroke-width="2.5"/>` +
			'</g>'
		);
	});
	const arrows = bottles.slice(1).map((b) => {
		const x = b.x - (GAP * b.width) / 2;
		const y = b.y + b.height * 0.55;
		const s = b.width * GAP * 0.3;
		return `<polyline points="${x - s / 2},${y - s} ${x + s / 2},${y} ${x - s / 2},${y + s}" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="${s * 0.35}" stroke-linecap="round" stroke-linejoin="round"/>`;
	});

	return (
		`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
		'<defs>' +
		'<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">' +
		`<stop offset="0" stop-color="#1d93c4"/><stop offset="0.45" stop-color="${BLUE}"/><stop offset="1" stop-color="#042436"/>` +
		'</linearGradient>' +
		'<radialGradient id="glow"><stop offset="0" stop-color="#ffffff" stop-opacity="0.16"/>' +
		'<stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>' +
		`<clipPath id="body"><path d="${BODY}"/></clipPath>` +
		'</defs>' +
		`<rect width="${width}" height="${height}" fill="url(#sea)"/>` +
		rays.join('') +
		bubbles.join('') +
		glow +
		drawn.join('') +
		arrows.join('') +
		'</svg>'
	);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const { mkdirSync } = await import('node:fs');
	const browser = await chromium.launch();
	for (const asset of ASSETS) {
		const page = await browser.newPage({ viewport: { width: asset.width, height: asset.height } });
		await page.setContent(`<body style="margin:0">${artwork(asset)}</body>`);
		const path = new URL(`../${asset.file}`, import.meta.url).pathname;
		mkdirSync(new URL('.', `file://${path}`).pathname, { recursive: true });
		await page.screenshot({ path });
		await page.close();
		console.log(asset.file);
	}
	await browser.close();
}
