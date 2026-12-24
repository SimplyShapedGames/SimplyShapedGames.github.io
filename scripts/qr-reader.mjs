import assert from 'node:assert/strict';

// Reads the text held by one of our own QR code files, so a test can compare it with the address the page prints.
// It reads clean files written by segno (one stroked path of horizontal runs), and only what they use:
// versions 1 to 5 with a single data block, and text stored as bytes. It does not repair a damaged code.
const dataCodewords = { '1L': 19, '1M': 16, '1Q': 13, '1H': 9, '2L': 34, '2M': 28, '2Q': 22, '2H': 16, '3L': 55, '3M': 44, '4L': 80, '5L': 108 };
const masks = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
  (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0,
];

// The dark modules of the file, without its white border.
export function qrModules(svg) {
  const size = Number(svg.match(/\sd="M0 0h(\d+)v\1h-\1z"/)?.[1]);
  const path = svg.match(/class="qrline"[^>]*\sd="([^"]+)"/)?.[1];
  assert(size > 0 && path, 'Not a QR code file in the expected form');
  const cells = Array.from({ length: size }, () => Array(size).fill(false));
  let x = 0, y = 0;
  for (const [, command, first, second] of path.matchAll(/([Mmh])(-?[\d.]+)(?: (-?[\d.]+))?/g)) {
    if (command === 'M') { x = Number(first); y = Number(second); }
    else if (command === 'm') { x += Number(first); y += Number(second); }
    else { for (let run = 0; run < Number(first); run++) cells[Math.floor(y)][x + run] = true; x += Number(first); }
  }
  const border = cells.findIndex(row => row.some(Boolean));
  const modules = cells.slice(border, size - border).map(row => row.slice(border, size - border));
  return { modules, border, size };
}

export function readQrText(svg) {
  const { modules } = qrModules(svg);
  const count = modules.length, version = (count - 17) / 4;
  const dark = (x, y) => modules[y][x] ? 1 : 0;
  // The format bits next to the top-left corner give the error correction level and the mask.
  let format = 0;
  for (let bit = 0; bit <= 5; bit++) format |= dark(8, bit) << bit;
  format |= dark(8, 7) << 6 | dark(8, 8) << 7 | dark(7, 8) << 8;
  for (let bit = 9; bit < 15; bit++) format |= dark(14 - bit, 8) << bit;
  format ^= 0x5412;
  const level = 'MLHQ'[format >> 13], masked = masks[(format >> 10) & 7];
  const length = dataCodewords[`${version}${level}`];
  assert(length, `This reader does not cover a version ${version} code at level ${level}`);
  // Corner squares with their format bits, the two timing lines and the small alignment square hold no data.
  const reserved = (x, y) => (x < 9 && y < 9) || (x >= count - 8 && y < 9) || (x < 9 && y >= count - 8) || x === 6 || y === 6
    || (version > 1 && x >= count - 9 && x <= count - 5 && y >= count - 9 && y <= count - 5);
  const bits = [];
  for (let right = count - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < count; step++) for (const x of [right, right - 1]) {
      const y = ((right + 1) & 2) === 0 ? count - 1 - step : step;
      if (!reserved(x, y)) bits.push(dark(x, y) ^ (masked(x, y) ? 1 : 0));
    }
  }
  const take = (start, width) => bits.slice(start, start + width).reduce((value, bit) => value << 1 | bit, 0);
  assert.equal(take(0, 4), 0b0100, 'This reader covers text stored as bytes only');
  const bytes = take(4, 8);
  assert(bytes + 2 <= length, 'The text does not fit the data area of this code');
  return Buffer.from(Array.from({ length: bytes }, (_, index) => take(12 + index * 8, 8))).toString('utf8');
}
