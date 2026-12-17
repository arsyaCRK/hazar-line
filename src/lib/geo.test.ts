import { describe, expect, it } from 'vitest';
import { isLand } from '../data/earthMask';
import {
  createArcCurve,
  generateFibonacciLandPoints,
  latLonToVector3,
} from './geo';

describe('geo math', () => {
  it('converts equator prime meridian (0, 0) to (+R, 0, 0)', () => {
    const v = latLonToVector3(0, 0, 2.2);
    expect(v.length()).toBeCloseTo(2.2, 5);
    expect(v.x).toBeCloseTo(2.2, 5);
    expect(v.y).toBeCloseTo(0, 5);
    expect(v.z).toBeCloseTo(0, 5);
  });

  it('converts north pole (90, 0) to (0, +R, 0) and south pole (-90, 0) to (0, -R, 0)', () => {
    const north = latLonToVector3(90, 0, 2.2);
    expect(north.x).toBeCloseTo(0, 5);
    expect(north.y).toBeCloseTo(2.2, 5);
    expect(north.z).toBeCloseTo(0, 5);

    const south = latLonToVector3(-90, 0, 2.2);
    expect(south.x).toBeCloseTo(0, 5);
    expect(south.y).toBeCloseTo(-2.2, 5);
    expect(south.z).toBeCloseTo(0, 5);
  });

  it('places Turkmenbashy on sphere of radius R (default 2.2)', () => {
    const v = latLonToVector3(40.0221, 52.9552);
    expect(v.length()).toBeCloseTo(2.2, 5);
  });

  it('creates an elevated arc curve whose midpoint rises above R + 0.15', () => {
    const from = { lat: 40.0221, lon: 52.9552 }; // Turkmenbashy
    const to = { lat: 51.9244, lon: 4.4777 }; // Rotterdam
    const curve = createArcCurve(from, to, 2.2);

    const start = curve.getPoint(0);
    const mid = curve.getPoint(0.5);
    const end = curve.getPoint(1);

    expect(start.distanceTo(latLonToVector3(from.lat, from.lon, 2.2))).toBeCloseTo(0, 5);
    expect(end.distanceTo(latLonToVector3(to.lat, to.lon, 2.2))).toBeCloseTo(0, 5);
    expect(mid.length()).toBeGreaterThan(2.2 + 0.15);
  });

  it('generates Fibonacci land points on the sphere surface', () => {
    const pts = generateFibonacciLandPoints(4500, 2.2);
    expect(pts).toBeInstanceOf(Float32Array);
    expect(pts.length % 3).toBe(0);
    // Earth land is ~29% of surface, so out of 4500 points expect ~800..2200 points
    const pointCount = pts.length / 3;
    expect(pointCount).toBeGreaterThan(800);
    expect(pointCount).toBeLessThan(2400);

    for (let i = 0; i < Math.min(30, pointCount); i++) {
      const x = pts[i * 3];
      const y = pts[i * 3 + 1];
      const z = pts[i * 3 + 2];
      const len = Math.hypot(x, y, z);
      expect(len).toBeCloseTo(2.2, 4);
    }
  });
});

describe('earthMask isLand', () => {
  it('identifies key hubs and continents as land', () => {
    expect(isLand(37.9601, 58.3261)).toBe(true); // Ashgabat
    expect(isLand(51.9244, 4.4777)).toBe(true); // Rotterdam
    expect(isLand(31.2304, 121.4737)).toBe(true); // Shanghai
    expect(isLand(40.97, 28.69)).toBe(true); // Istanbul
    expect(isLand(41.2995, 69.2401)).toBe(true); // Tashkent
    expect(isLand(40, -100)).toBe(true); // North America
    expect(isLand(-15, -55)).toBe(true); // South America
    expect(isLand(5, 20)).toBe(true); // Africa
    expect(isLand(-25, 135)).toBe(true); // Australia
    expect(isLand(72, -40)).toBe(true); // Greenland
  });

  it('identifies Caspian Sea center and major oceans as water', () => {
    expect(isLand(40.5, 51.0)).toBe(false); // Caspian Sea center (between Baku and Turkmenbashy)
    expect(isLand(0, -140)).toBe(false); // Pacific Ocean
    expect(isLand(25, -40)).toBe(false); // Atlantic Ocean
    expect(isLand(-20, 75)).toBe(false); // Indian Ocean
  });
});
