import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ASSETS, artwork, layout } from './store-header.js';

describe('App Store header artwork', () => {
	it('keeps the bottles inside the safe area', () => {
		for (const { safe } of ASSETS) {
			const { total } = layout(safe);
			expect(total.x).toBeGreaterThanOrEqual(safe.x);
			expect(total.y).toBeGreaterThanOrEqual(safe.y);
			expect(total.x + total.width).toBeLessThanOrEqual(safe.x + safe.width);
			expect(total.y + total.height).toBeLessThanOrEqual(safe.y + safe.height);
		}
	});

	it('draws the whole canvas, without text', () => {
		for (const asset of ASSETS) {
			const svg = artwork(asset);
			expect(svg).toContain(`width="${asset.width}" height="${asset.height}"`);
			expect(svg).not.toContain('<text');
			expect(artwork(asset)).toBe(svg); // the same at every run
		}
	});

	it('has committed images at Apple’s size, opaque (npm run header)', () => {
		for (const { file, width, height } of ASSETS) {
			const png = readFileSync(new URL(`../${file}`, import.meta.url));
			expect([png.readUInt32BE(16), png.readUInt32BE(20)], file).toEqual([width, height]);
			expect(png[25], `${file}: colour type 2, RGB without alpha`).toBe(2);
		}
	});
});
