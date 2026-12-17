import * as THREE from 'three';
import { isLand } from '../data/earthMask';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export const DEFAULT_GLOBE_RADIUS = 2.2;

export function latLonToVector3(
  lat: number,
  lon: number,
  radius: number = DEFAULT_GLOBE_RADIUS,
): THREE.Vector3 {
  const phi = (90 - lat) * DEG2RAD;
  const theta = (lon + 180) * DEG2RAD;
  const sinPhi = Math.sin(phi);

  const x = -radius * sinPhi * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * sinPhi * Math.sin(theta);

  return new THREE.Vector3(x, y, z);
}

export function createArcCurve(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number },
  radius: number = DEFAULT_GLOBE_RADIUS,
): THREE.QuadraticBezierCurve3 {
  const start = latLonToVector3(from.lat, from.lon, radius);
  const end = latLonToVector3(to.lat, to.lon, radius);
  const distance = start.distanceTo(end);

  const mid = start.clone().add(end).multiplyScalar(0.5);
  if (mid.lengthSq() < 1e-6) {
    // Antipodal fallback: lift along an arbitrary perpendicular vector
    mid.set(0, 1, 0);
  }
  const controlHeight = radius + 0.15 + distance * 0.28;
  mid.normalize().multiplyScalar(controlHeight);

  return new THREE.QuadraticBezierCurve3(start, mid, end);
}

export function generateFibonacciLandPoints(
  count: number,
  radius: number = DEFAULT_GLOBE_RADIUS,
): Float32Array {
  const safeCount = Math.max(1, Math.floor(count));
  const coords: number[] = [];

  for (let i = 0; i < safeCount; i++) {
    const unitY = 1 - ((i + 0.5) / safeCount) * 2;
    const lat = Math.asin(Math.max(-1, Math.min(1, unitY))) * RAD2DEG;
    const rawLon = (i * GOLDEN_ANGLE * RAD2DEG) % 360;
    const lon = ((rawLon + 540) % 360) - 180;

    if (isLand(lat, lon)) {
      const v = latLonToVector3(lat, lon, radius);
      coords.push(v.x, v.y, v.z);
    }
  }

  return new Float32Array(coords);
}
