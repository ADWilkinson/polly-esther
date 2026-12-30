const SVG = 'http://www.w3.org/2000/svg';
const make = (name, attributes = {}, ...children) => {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.append(...children);
  return element;
};
const WOOL = { red: '#d61f33', deep: '#a80f24', green: '#0d8044', cream: '#fff3da', gold: '#ffc52e', pink: '#ff5fa8', blue: '#1f9bd8' };
const GAUDY = ['#ff3ea5', '#19c6ff', '#ffd21f', '#8b45ff', '#ff7a1a', '#26d07c', '#ff2f45', '#f7f7ff'];

const BODY = 'M326 312 C262 318 208 362 192 452 C172 566 184 690 244 786 L556 786 C616 690 628 566 608 452 C592 362 538 318 474 312 Z';
const LEFT = 'M238 346 C156 378 92 482 84 604 C112 622 146 628 176 622 C184 560 200 512 224 474 Z';
const RIGHT = 'M562 346 C644 378 708 482 716 604 C688 622 654 628 624 622 C616 560 600 512 576 474 Z';

/** The pattern, a row of knitting to a line. `.` is whatever the row is knitted in. */
const SHIP = ['......#......', '......##.....', '....#.###....', '...##.####...', '..###.#####..', '......#......', '.###########.', '..#########..', '...#######...'];
const ANCHOR = ['...###...', '...#.#...', '...###...', '.#######.', '....#....', '#...#...#', '##..#..##', '.#######.', '...###...'];
const at = (picture, row, column, gap) => picture[row]?.[((column % (picture[0].length + gap)) + picture[0].length + gap) % (picture[0].length + gap)] === '#';
function wool(row, column) {
  const band = row % 44;
  if (band < 2) return WOOL.cream;
  if (band < 7) return Math.abs((column % 8) - 4) === band - 2 ? WOOL.cream : WOOL.green;
  if (band < 9) return WOOL.gold;
  if (band < 20) return at(ANCHOR, band - 10, column + 3, 4) ? WOOL.cream : WOOL.red;
  if (band < 22) return column % 2 ? WOOL.cream : WOOL.green;
  if (band < 24) return WOOL.pink;
  if (band < 35) return at(SHIP, band - 25, column, 5) ? WOOL.gold : WOOL.green;
  if (band < 37) return column % 2 ? WOOL.pink : WOOL.cream;
  if (band < 42) return (column + band) % 6 < 2 || (column - band + 600) % 6 < 2 ? WOOL.cream : WOOL.red;
  return WOOL.blue;
}
/** Real stitches, each a little V, because a flat print is not a jumper. */
function knitting(width, height, pattern) {
  const canvas = Object.assign(document.createElement('canvas'), { width: width * 2, height: height * 2 });
  const pen = canvas.getContext('2d');
  pen.scale(2, 2);
  const [w, h] = [10, 8];
  for (let row = 0; row * h < height + h; row++) for (let column = 0; column * w < width + w; column++) {
    const [x, y] = [column * w, row * h];
    pen.fillStyle = pattern(row, column);
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.ellipse(x + w / 2 + side * w * 0.23, y + h / 2, w * 0.27, h * 0.72, side * -0.5, 0, Math.PI * 2);
      pen.fill();
    }
    pen.fillStyle = '#0000001f';
    pen.fillRect(x + w / 2 - 0.6, y, 1.2, h);
    pen.fillStyle = '#ffffff24';
    pen.fillRect(x + 1.4, y + 1, 1.6, 2.4);
  }
  return canvas.toDataURL();
}

export function drawPolly(svg) {
  const cloth = knitting(660, 500, wool);
  const rib = knitting(660, 40, (_, column) => (column % 3 ? WOOL.green : WOOL.deep));
  svg.innerHTML = `
    <defs>
      <clipPath id="body"><path d="${BODY}"/></clipPath><clipPath id="left"><path d="${LEFT}"/></clipPath><clipPath id="right"><path d="${RIGHT}"/></clipPath>
      <clipPath id="hem"><path d="M236 764 Q400 794 564 764 L556 806 Q400 834 244 806 Z"/></clipPath><clipPath id="neck"><path d="M318 292 Q400 330 482 292 L488 334 Q400 376 312 334 Z"/></clipPath>
      <clipPath id="cuffs"><path d="M80 588 Q124 616 180 606 L174 642 Q120 650 74 622 Z M720 588 Q676 616 620 606 L626 642 Q680 650 726 622 Z"/></clipPath>
      <radialGradient id="round" cx="42%" cy="32%" r="78%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#1b0212" stop-opacity=".5"/></radialGradient>
      <linearGradient id="horn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6de"/><stop offset=".55" stop-color="#f0cf8f"/><stop offset="1" stop-color="#3a2a22"/></linearGradient>
    </defs>
    <g class="tail"><path d="M352 760 L330 896 L372 872 Z" fill="#1f6fe0"/><path d="M392 770 L392 900 L430 876 Z" fill="#e0202f"/><path d="M430 760 L470 896 L432 876 Z" fill="#ffc52e"/></g>
    <g class="feathers left"><path d="M96 610 L40 706 L92 676 Z" fill="#ffc52e"/><path d="M118 616 L82 736 L128 690 Z" fill="#1f9bd8"/><path d="M148 616 L130 742 L168 684 Z" fill="#1450b8"/></g>
    <g class="feathers right"><path d="M704 610 L760 706 L708 676 Z" fill="#ffc52e"/><path d="M682 616 L718 736 L672 690 Z" fill="#1f9bd8"/><path d="M652 616 L670 742 L632 684 Z" fill="#1450b8"/></g>
    <g clip-path="url(#left)"><image href="${cloth}" x="70" y="330" width="660" height="500" transform="rotate(16 150 480)"/><path d="${LEFT}" fill="url(#round)"/></g>
    <g clip-path="url(#right)"><image href="${cloth}" x="70" y="330" width="660" height="500" transform="rotate(-16 650 480)"/><path d="${RIGHT}" fill="url(#round)"/></g>
    <g clip-path="url(#cuffs)"><image href="${rib}" x="70" y="584" width="660" height="70" preserveAspectRatio="none"/></g>
    <g clip-path="url(#body)"><image href="${cloth}" x="150" y="306" width="660" height="500"/><path d="${BODY}" fill="url(#round)"/></g>
    <g clip-path="url(#hem)"><image href="${rib}" x="180" y="758" width="660" height="80" preserveAspectRatio="none"/></g>
    <g id="wire"></g><g id="stitches"></g>
    <g class="feet" fill="#5b4a55"><path d="M322 806 q-14 28 -34 34 q22 8 34 -6 q4 22 14 22 q8 -4 6 -22 q14 12 32 4 q-20 -8 -26 -32 Z"/><path d="M448 806 q-14 28 -34 34 q22 8 34 -6 q4 22 14 22 q8 -4 6 -22 q14 12 32 4 q-20 -8 -26 -32 Z"/></g>
    <g class="perch"><rect x="24" y="838" width="752" height="24" rx="8" fill="#7a4a24"/><rect x="24" y="838" width="752" height="8" rx="4" fill="#a86a38"/><path d="M60 838 v24 M96 838 v24 M700 838 v24 M738 838 v24" stroke="#e8d3a2" stroke-width="9"/></g>
    <g class="head">
      <path d="M300 312 C268 250 262 160 318 104 C372 54 470 62 506 128 C528 176 512 262 486 316 Q400 352 300 312 Z" fill="#e0202f"/>
      <path d="M300 312 C290 284 284 260 284 232 q14 26 34 30 q-6 -20 0 -34 q20 34 52 36 q-8 -14 -4 -26 q30 30 66 24 q24 26 54 28 L486 316 Q400 352 300 312 Z" fill="#b51024"/>
      <path d="M430 116 C482 104 516 138 510 186 C504 226 462 240 432 222 C400 202 392 130 430 116 Z" fill="#fffaf0"/>
      <path d="M418 196 q20 14 44 16 M414 180 q22 14 54 16 M420 210 q14 10 32 12" stroke="#1a1020" stroke-width="3" fill="none" stroke-dasharray="6 5"/>
      <g class="beak-low"><path d="M486 214 C520 214 546 232 548 254 C530 280 486 270 474 236 Z" fill="#2a1d22"/><path d="M494 226 q24 2 36 18 q-20 8 -38 -8 Z" fill="#ff7f95"/></g>
      <path d="M486 118 C572 92 640 166 594 270 C586 238 562 222 526 220 C488 216 466 168 486 118 Z" fill="url(#horn)" stroke="#2a1d22" stroke-width="4"/>
      <ellipse cx="510" cy="150" rx="7" ry="5" fill="#2a1d22"/>
      <g class="eye"><circle cx="452" cy="160" r="25" fill="#ffd83a" stroke="#1a1020" stroke-width="4"/><circle class="pupil" cx="458" cy="162" r="12" fill="#1a1020"/><circle cx="463" cy="156" r="4" fill="#fff"/><path class="lid" d="M424 160 a28 28 0 0 1 56 0 Z" fill="#c4182b"/></g>
      <path d="M414 120 q34 -30 78 -10" stroke="#7d0b1a" stroke-width="9" stroke-linecap="round" fill="none"/>
    </g>
    <g class="hat"><path d="M508 116 C492 34 384 -6 296 40 C240 70 212 128 214 196 C236 158 268 138 304 144 Z" fill="#0d8044"/><path d="M262 74 l24 24 M306 40 l18 32 M360 22 l8 38 M416 26 l-4 38 M466 52 l-14 32" stroke="#ff5fa8" stroke-width="10" stroke-linecap="round"/><path d="M302 146 Q392 74 508 118" fill="none" stroke="#fff" stroke-width="38" stroke-linecap="round"/><path d="M302 146 Q392 74 508 118" fill="none" stroke="#d3e2ea" stroke-width="26" stroke-dasharray="3 9"/><circle cx="216" cy="206" r="25" fill="#fff"/><circle cx="208" cy="198" r="9" fill="#e3edf2"/></g>
    <g clip-path="url(#neck)"><image href="${rib}" x="180" y="286" width="660" height="96" preserveAspectRatio="none"/></g>`;
  const low = svg.querySelector('.beak-low');
  return { beak: open => low.setAttribute('transform', `rotate(${open * 20} 486 222)`) };
}

const hash = text => [...String(text)].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
const halton = (index, base) => {
  let [result, part] = [0, 1];
  for (let left = index; left > 0; left = Math.floor(left / base)) result += (part /= base) * (left % base);
  return result;
};
let probe = null;
const inside = (x, y) => (probe ??= { path: new Path2D(BODY), pen: document.createElement('canvas').getContext('2d') }).pen.isPointInPath(probe.path, x, y);
/** Where each thing hangs. The first ones have room, and the rest squeeze in, as on any jumper of this kind. */
function places(count) {
  const taken = [];
  let index = 1;
  for (let gap = 46; taken.length < count && gap > 8; gap *= 0.86) {
    for (let tries = 0; tries < 700 && taken.length < count; tries++, index++) {
      const [x, y] = [196 + halton(index, 2) * 408, 372 + halton(index, 3) * 376];
      if (inside(x - 14, y) && inside(x + 14, y) && inside(x, y + 16) && taken.every(other => Math.hypot(other.x - x, other.y - y) > gap)) taken.push({ x, y });
    }
  }
  return taken;
}
const SHAPES = {
  bauble: (colour, seed) => `<path d="M-3 -17 h6 v6 h-6 Z" fill="#d9b84a"/><circle r="13" fill="${colour}" stroke="#0006" stroke-width="1.5"/>${seed % 2 ? '<path d="M-12.4 -3 Q0 4 12.4 -3 M-12 4 Q0 11 12 4" stroke="#fff" stroke-width="2.6" fill="none"/>' : '<path d="M-9 0 l4.500 -5 4.500 5 4.500 -5 4.500 5" stroke="#fff" stroke-width="2.6" fill="none"/>'}<ellipse cx="-5" cy="-6" rx="3.600" ry="2.400" fill="#fffc"/>`,
  light: (colour, seed) => `<rect x="-4" y="-13" width="8" height="8" rx="2" fill="#14532d"/><path class="bulb" style="animation-delay:-${(seed % 20) / 10}s" d="M-6 -6 h12 q4 9 -6 19 q-10 -10 -6 -19 Z" fill="${colour}"/><circle class="glow" style="animation-delay:-${(seed % 20) / 10}s" r="17" fill="${colour}"/>`,
  sequin: (_, seed, of) => { const r = 6 + Math.min(9, Math.log10(Math.max(10, of)) * 2.4); return `<circle r="${r}" fill="#ffcf33" stroke="#9a6400" stroke-width="2"/><circle r="${r * 0.6}" fill="none" stroke="#fff3b0" stroke-width="1.800"/><path class="shine" style="animation-delay:-${(seed % 30) / 10}s" d="M0 -${r + 4} l2 ${r + 2} ${r + 2} 2 -${r + 2} 2 -2 ${r + 2} -2 -${r + 2} -${r + 2} -2 ${r + 2} -2 Z" fill="#fff"/>`; },
  star: (_, __, of) => `<path d="M0 -25 L7 -8 25 -7 11 5 16 23 0 13 -16 23 -11 5 -25 -7 -7 -8 Z" fill="#ffe14a" stroke="#c86f00" stroke-width="2.500"/><text y="7" text-anchor="middle" font-size="17" font-weight="900" fill="#7a2400">${of}</text>`,
  skull: () => '<circle r="19" fill="#fff"/><path d="M-9 13 h18 v8 h-18 Z" fill="#fff"/><circle cx="-7" cy="-1" r="5" fill="#1a1020"/><circle cx="7" cy="-1" r="5" fill="#1a1020"/><path d="M0 5 l-3 5 h6 Z M-5 14 v7 M0 14 v7 M5 14 v7" stroke="#1a1020" stroke-width="1.800" fill="#1a1020"/>',
  patch: (colour, seed) => `<g transform="rotate(${(seed % 40) - 20})"><rect x="-17" y="-15" width="34" height="30" fill="#6b4a8c"/><path d="M-17 -5 h34 M-17 5 h34 M-7 -15 v30 M5 -15 v30" stroke="${colour}88" stroke-width="4"/><path d="M-19 -17 l5 5 m0 -5 l-5 5 M14 -17 l5 5 m0 -5 l-5 5 M-19 12 l5 5 m0 -5 l-5 5 M14 12 l5 5 m0 -5 l-5 5 M-3 -18 v7 M-3 11 v7" stroke="#fff3da" stroke-width="2.400"/></g>`,
};
let worn = '';
/** Puts everything that has happened on the jumper. Each piece can be pressed, and says what it is for. */
export function dress(svg, stitches, told) {
  const now = stitches.map(({ at, of, kind }) => `${kind}${of}${at}`).join();
  if (now === worn) return;
  const before = worn ? new Set(worn.split(',')) : null;
  worn = now;
  const spots = places(stitches.length);
  const layer = svg.querySelector('#stitches');
  layer.replaceChildren(...stitches.slice(0, spots.length).map((stitch, index) => {
    const { x, y } = spots[index];
    const seed = hash(`${stitch.of}${stitch.at}`);
    const piece = make('g', { class: `piece ${stitch.kind}${before && !before.has(`${stitch.kind}${stitch.of}${stitch.at}`) ? ' new' : ''}`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, tabindex: 0, role: 'button', 'aria-label': stitch.text });
    piece.innerHTML = `<circle r="20" fill="transparent"/><g class="shape">${(SHAPES[stitch.kind] ?? SHAPES.bauble)(GAUDY[seed % GAUDY.length], seed, stitch.of)}</g>`;
    const tell = () => {
      layer.querySelector('.picked')?.classList.remove('picked');
      piece.classList.add('picked');
      told(stitch);
    };
    piece.addEventListener('click', tell);
    piece.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); tell(); } });
    return piece;
  }));
  const lights = spots.filter((_, index) => stitches[index]?.kind === 'light').sort((a, b) => Math.round(a.y / 70) - Math.round(b.y / 70) || a.x - b.x);
  svg.querySelector('#wire').innerHTML = lights.length > 1 ? `<path d="M${lights.map(({ x, y }, index) => (index ? `Q${(x + lights[index - 1].x) / 2} ${Math.max(y, lights[index - 1].y) + 26} ${x} ${y - 9}` : `${x} ${y - 9}`)).join(' ')}" fill="none" stroke="#0b3d22" stroke-width="3.500"/>` : '';
}
