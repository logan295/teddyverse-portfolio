// Centreline pen strokes rather than a font outline: the aircraft writes each word.
// Each segment is sampled once, outside the render loop.
export const writingPaths = [
  'M 39 51 C 14 61 5 44 13 23 C 23 -3 49 -2 51 17 C 53 35 30 59 17 50 C 8 43 22 20 41 17',
  'M 48 42 C 58 30 62 25 61 31 C 59 39 50 53 58 54 C 68 56 76 34 77 30 C 74 43 69 54 78 53 C 85 51 91 43 98 35 C 105 25 112 8 107 7 C 99 9 90 49 97 53 C 103 57 112 48 119 40',
  'M 91 28 C 102 27 110 27 119 25',
  'M 154 37 C 145 29 133 34 130 44 C 125 60 144 54 154 35 C 149 45 146 55 155 54 C 163 52 172 34 174 33 C 169 43 166 54 169 54 C 179 32 187 28 187 37 C 182 48 181 54 186 53 C 197 32 205 29 207 35 C 209 41 199 53 206 55 C 214 55 220 44 226 39 C 240 28 248 34 243 45 C 239 56 224 57 223 48 C 222 41 231 35 238 36 C 246 35 252 35 256 32 C 252 42 247 54 251 54 C 262 31 274 31 273 39 C 272 47 266 55 273 54 C 282 52 292 38 298 34 C 287 28 276 43 280 50 C 286 61 301 40 301 34 C 296 55 291 79 280 81 C 268 83 276 67 292 62 C 311 54 319 44 326 33 C 318 37 312 39 313 43 C 316 48 332 44 329 52 C 324 60 310 53 316 49 C 326 46 340 31 347 17 C 354 1 348 5 343 18 C 337 33 332 52 340 54 C 348 55 355 47 362 40',
  'M 332 28 C 344 27 353 27 362 25',
  'M 385 35 C 380 45 376 55 383 54 C 392 51 401 36 409 18 C 416 1 410 4 405 18 C 399 35 394 51 401 54 C 408 57 417 49 425 41',
  'M 396 28 C 406 27 415 27 425 25',
  'M 386 23 L 387 21',
  'M 433 52 L 434 51',
];
export type FlightPoint = { x: number; y: number; smoke: boolean };
export function sampleWriting(): FlightPoint[] {
  const route: FlightPoint[] = [];
  for (const d of writingPaths) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    const first = path.getPointAtLength(0);
    const previous = route.at(-1);
    if (previous) {
      const count = Math.ceil(Math.hypot(first.x - previous.x, first.y - previous.y));
      for (let k = 1; k < count; k++)
        route.push({
          x: previous.x + ((first.x - previous.x) * k) / count,
          y: previous.y + ((first.y - previous.y) * k) / count,
          smoke: false,
        });
    }
    for (let k = 0; k <= Math.ceil(length * 1.4); k++) {
      const point = path.getPointAtLength(Math.min(length, k / 1.4));
      route.push({ x: point.x, y: point.y, smoke: true });
    }
  }
  return route;
}
