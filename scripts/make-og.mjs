// One-off: renders public/og.png (1200x630 social preview). Run: node scripts/make-og.mjs
import sharp from 'sharp';

const grid = [];
for (let x = 0; x <= 1200; x += 30) grid.push(`<line x1="${x}" y1="0" x2="${x}" y2="630"/>`);
for (let y = 0; y <= 630; y += 30) grid.push(`<line x1="0" y1="${y}" x2="1200" y2="${y}"/>`);

// clipped-sine trace on the right
let d = '';
for (let x = 0; x <= 420; x += 3) {
  const s = 1.2 * Math.sin((x / 420) * Math.PI * 2 * 2.5);
  const v = 2.2 * (Math.tanh(2.8 * s + 0.3) - Math.tanh(0.3));
  d += `${x ? 'L' : 'M'}${730 + x},${330 - v * 55}`;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#0c0f11"/>
  <g stroke="#e9e6df" stroke-opacity="0.05">${grid.join('')}</g>
  <rect x="0" y="0" width="12" height="630" fill="#f0904f"/>
  <text x="80" y="150" font-family="Consolas, Menlo, monospace" font-size="24" letter-spacing="5" fill="#f0904f">ELECTRICAL ENGINEERING @ UT ARLINGTON</text>
  <text x="76" y="270" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-weight="600" font-size="92" fill="#e9e6df">Jose Perez</text>
  <text x="76" y="370" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-weight="600" font-size="92" fill="#e9e6df">Flores</text>
  <text x="80" y="450" font-family="Consolas, Menlo, monospace" font-size="26" fill="#9ea5aa">Semiconductors · Power electronics · Embedded</text>
  <text x="80" y="550" font-family="Consolas, Menlo, monospace" font-size="24" fill="#f0904f">josemflores.github.io</text>
  <rect x="700" y="180" width="460" height="300" rx="16" fill="#070a09" stroke="#283137"/>
  <g stroke="#7cf0b5" stroke-opacity="0.12">
    ${Array.from({ length: 9 }, (_, i) => `<line x1="${700 + 23 + i * 46}" y1="200" x2="${700 + 23 + i * 46}" y2="460"/>`).join('')}
    ${Array.from({ length: 6 }, (_, i) => `<line x1="720" y1="${200 + i * 52}" x2="1140" y2="${200 + i * 52}"/>`).join('')}
  </g>
  <path d="${d}" fill="none" stroke="#7cf0b5" stroke-width="4" stroke-linejoin="round"/>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile('public/og.png');
console.log('wrote public/og.png');
