// 180x90 equirectangular world land bitmask (2° x 2° resolution, 2025 bytes packed in base64).
// Covers Eurasia (with realistic Caspian Sea, Black Sea, Mediterranean, Red Sea, Persian Gulf cutouts),
// Europe, Africa, Americas, Australia, Greenland, UK, Japan, Indonesia, and New Zealand.

const MASK_WIDTH = 180;
const MASK_HEIGHT = 90;

const EARTH_MASK_BASE64 =
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
  'APD/fwAAAAAAAAAAAAAAAAAAAAAAAADA//8PAAAAAAAAAAAAAAAAAAAAAAAAAP///wEAAAAAAAAAAAAAAAAAAAAAAADw//8PAAAAAAAA8D8AAAAAAAAAgP8HAPj//wAA' +
  'AAAAAPj//wEAAAAAAADw//AP/v8HAAAAAMD/////fwAAAP//fwAA/sH/HwAA+AeA////////BwD4/////8M/+D8AAOD///////////8PwP//////+YN/wAcA////////' +
  '/////wP8/////z8A+AMAAPz8//////////8fgP////8HeAAfAADwh////////////wD4Af7/f4A/AAAAAD78//////////8DAAeA//8P/AcAAIAB4P////////+AHwAA' +
  'APD//8H/AAAAOAz/////////B3AAAAAA/v9//x8AAODn/////////z8AAwAAAMD/////AwAA+P//////////BwAAAAAA+P///x8AAAD+//////////8AAAAAAAD/////' +
  'AAAA8P//////////DwAAAAAA8P///wAAAAD+//Hj/////38AAAAAAAD///8HAAAA4PkPPP//////MQAAAAAA8P//fwAAAOAH///3/////58BAAAAAAD+//8DAAAAPgD/' +
  'f//////xGAAAAAAA4P//HwAAAOABgP//////f84BAAAAAAD8//8AAAAA/AcA//////9jBwAAAAAAgP//BwAAAOB/APD/////PxgAAAAAAADg/x8AAAAA/v+///////8H' +
  'AAAAAAAAAPwfAwAAAPD///v7////fwAAAAAAAADAfyAAAAAA//9/f/z///8DAAAAAAAAAPgBAgAAAPj//+c//v//XwAAAAAAAACAHwAAAACA/////gf///8EAAAAAAAA' +
  'APABHAAAAPz//89/4B//AAAAAAAAAAAA/gMAAADA/////QP84A8AAAAAAAAAAAA/AAAAAPz//98fgAf8AAAAAAAAAAAAgA8AAADg////ewA4gA8EAAAAAAAAAADgAAAA' +
  'APz//38BgAP4wAAAAAAAAAAAAAgOAADA////DwAQgA4cAAAAAAAAAAAA+w8AAPj///8HAAUQgAEAAAAAAAAAAID/AQAA////fwBAAAEYAAAAAAAAAAAA/H8AAADg//8D' +
  'AAAQEAAAAAAAAAAAAMD/DwAAAPz/HwAAQMABAAAAAAAAAAAA/P8DAADA//8AAAAIHgAAAAAAAAAAAMD//wAAAPz/BwAAAOEBAAAAAAAAAAAA/P8/AACA/z8AAAAgHvAA' +
  'AAAAAAAAAOD//w8AAPj/AwAAAAwAPAAAAAAAAAAA/P//AACA/z8AAAAABgAHAAAAAAAAAID//w8AAPj/AwAAAAAAwAAAAAAAAAAA8P//AACA/z8AAAAAAAAAAAAAAAAA' +
  'AAD+/wcAAPD/QQAAAACAMwAAAAAAAAAA4P9/AAAA/x8GAAAAAP4DAAAAAAAAAAD8/wcAAPD/MAAAAADwfwAAAAAAAAAAwP8/AAAA/w8DAAAAwP8HAAAAAAAAAAD8/wMA' +
  'AOB/MAAAAAD//wAAAAAAAAAAwP8fAAAA/gcDAAAA+P8fAAAAAAAAAAD8fwAAAOB/EAAAAID//wMAAAAAAAAAwP8DAAAA/AMAAAAA+P8/AAAAAAAAAAD8HwAAAMAfAAAA' +
  'AID//wMAAAAAAAAAwP8AAAAA/AAAAAAA+P8/AAAAAAAAAAD8BwAAAIAHAAAAAIAH/wMAAAAAAAAAwD8AAAAAAAAAAAAAAMAfAAAAAAAAAAD+AQAAAAAAAAAAAAAA+AEw' +
  'AAAAAAAA4A8AAAAAAAAAAAAAAAAAAAMAAAAAAAA+AAAAAAAAAAAAAAAAAAAYAAAAAAAA4AEAAAAAAAAAAAAAAAAMwAAAAAAAAAAeAAAAAAAAAAAAAAAAAAACAAAAAAAA' +
  '4AEAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

function decodeBase64(b64: string): Uint8Array {
  if (typeof atob === 'function') {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  const alphabet =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(128);
  for (let i = 0; i < alphabet.length; i++) {
    lookup[alphabet.charCodeAt(i)] = i;
  }

  const clean = b64.replace(/=+$/, '');
  const outLen = Math.floor((clean.length * 3) / 4);
  const bytes = new Uint8Array(outLen);
  let outIdx = 0;

  for (let i = 0; i < clean.length; i += 4) {
    const a = lookup[clean.charCodeAt(i)];
    const b = lookup[clean.charCodeAt(i + 1)];
    const c = i + 2 < clean.length ? lookup[clean.charCodeAt(i + 2)] : 0;
    const d = i + 3 < clean.length ? lookup[clean.charCodeAt(i + 3)] : 0;

    const triple = (a << 18) | (b << 12) | (c << 6) | d;
    if (outIdx < outLen) bytes[outIdx++] = (triple >> 16) & 0xff;
    if (outIdx < outLen) bytes[outIdx++] = (triple >> 8) & 0xff;
    if (outIdx < outLen) bytes[outIdx++] = triple & 0xff;
  }

  return bytes;
}

const MASK_BYTES = decodeBase64(EARTH_MASK_BASE64);

export function isLand(lat: number, lon: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return false;
  }
  const clampedLat = Math.max(-90, Math.min(90, lat));
  const normLon = (((lon + 180) % 360) + 360) % 360;
  const col = Math.min(MASK_WIDTH - 1, Math.max(0, Math.floor(normLon / 2)));
  const row = Math.min(
    MASK_HEIGHT - 1,
    Math.max(0, Math.floor((90 - clampedLat) / 2)),
  );
  const bitIdx = row * MASK_WIDTH + col;
  return (MASK_BYTES[bitIdx >> 3] & (1 << (bitIdx & 7))) !== 0;
}
