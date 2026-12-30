import { snowfall, squawkNoise, tune } from '/noises.js';

const $ = id => document.getElementById(id);
const count = number => Number(number).toLocaleString('en-GB');
const clock = at => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const WISHES = { rum: ['Bring me rum', 'rum'], fight: ['Pick a fight', 'cutlasses'], quiet: ['Avoid trouble', 'anchor'], fish: ['Go fishing', 'fish'], pirate: ['Hunt a named pirate', 'skull'] };

/** Polly herself: a worker knits her, and this shows whichever face she is pulling. */
const canvas = $('polly');
const pen = canvas.getContext('2d');
const knitter = new Worker('/knitter.js', { type: 'module' });
const faces = {};
let made = null;
let order = 0;
let stitches = [];
let face = 'plain';
let mouth = 0;
function pull(next) {
  if (!faces.plain || (face === next && canvas.dataset.id === String(order))) return;
  face = next;
  canvas.dataset.id = order;
  pen.putImageData(faces.plain.picture, 0, 0);
  const other = faces[next];
  if (other && other !== faces.plain) pen.putImageData(other.picture, 0, 0);
}
knitter.onmessage = ({ data }) => {
  if (data.id !== order) return;
  const picture = new ImageData(data.image, data.width, data.height);
  if (data.face === 'plain') {
    for (const key of Object.keys(faces)) delete faces[key];
    Object.assign(canvas, { width: data.width, height: data.height });
  }
  faces[data.face] = { picture, whose: data.whose, width: data.width };
  if (data.face === 'plain') { canvas.dataset.id = ''; pull('plain'); canvas.dataset.ready = 'yes'; }
};
function knit(next = stitches) {
  stitches = next;
  const height = Math.round(Math.min(1_400, canvas.clientHeight * Math.min(2, devicePixelRatio || 1)));
  const wanted = `${height}:${stitches.length}:${stitches.at(-1)?.at}`;
  if (height < 100 || wanted === made) return;
  made = wanted;
  knitter.postMessage({ id: ++order, height, stitches });
}
let resizing = 0;
addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(knit, 250); });
const under = ({ clientX, clientY }) => {
  const box = canvas.getBoundingClientRect();
  if (!faces.plain) return null;
  const { whose, width } = faces.plain;
  const [x, y] = [Math.floor((clientX - box.left) / box.width * canvas.width), Math.floor((clientY - box.top) / box.height * canvas.height)];
  return stitches[whose[y * width + x] - 1] ?? null;
};
canvas.onpointermove = event => { canvas.style.cursor = under(event) ? 'pointer' : 'default'; };
canvas.onclick = event => { const stitch = under(event); if (stitch) tell(stitch); else void squawkNoise(); };
const tell = stitch => { $('tag').textContent = `${stitch.text} ${new Date(stitch.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, ${clock(stitch.at)}.`; };
setInterval(() => { if (!mouth && !document.hidden) { pull('shut'); setTimeout(() => { if (!mouth) pull('plain'); }, 130); } }, 4_300);
const beak = open => { mouth = open; pull(open > 0.3 ? 'open' : 'plain'); };

let book = null;
function show(next) {
  book = next;
  const { state, since, now, totals, wish, squawk, watch, wishes } = book;
  const sailing = state === 'sailing';
  $('where').textContent = sailing ? 'At sea' : 'Asleep';
  $('doing').textContent = sailing
    ? [/^docked/.test(now?.waters) ? `Tied up at ${book.stitches.findLast(({ kind }) => kind === 'light')?.of ?? 'a port'}.` : now?.waters ? `In ${now.waters}.` : 'Casting off.', now?.doing ? `${now.doing[0].toUpperCase()}${now.doing.slice(1)}.` : ''].join(' ')
    : `Since ${clock(since)}. She goes out every hour through the night, London time, and squawks at half past seven.`;
  $('watch').hidden = !watch;
  if (watch) $('watch').href = watch;
  $('sail').disabled = sailing;
  for (const id of ['sunk', 'sold', 'docked', 'lost', 'level', 'voyages']) $(id).textContent = count(totals[id]);
  $('squawk').textContent = squawk?.text ?? (totals.voyages ? 'Squawk. You get the news at half past seven and not before. Look at the jumper.' : 'Squawk. I have not been out yet. Look at this jumper. Not a thing on it.');
  $('when').textContent = squawk ? `Squawked ${new Date(squawk.at).toLocaleDateString('en-GB', { weekday: 'long' })} at ${clock(squawk.at)}, after ${squawk.stitches} new ${squawk.stitches === 1 ? 'thing' : 'things'} on the jumper.` : '';
  $('wish').textContent = wish ? `Last wish, from ${wish.by} at ${clock(wish.at)}: “${wish.text}”` : 'Nobody has asked her for anything yet.';
  $('latest').replaceChildren(...book.stitches.slice(-4).reverse().map(({ text, at }) => { const row = document.createElement('li'); row.append(Object.assign(document.createElement('span'), { textContent: text }), Object.assign(document.createElement('time'), { textContent: clock(at) })); return row; }));
  if (!book.stitches.length) $('latest').replaceChildren(Object.assign(document.createElement('li'), { textContent: 'Bare wool. Give her a night.' }));
  if (!$('wishes').childElementCount) $('wishes').append(...wishes.map(id => {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'plank', onclick: () => whisper(id) });
    const [label, picture] = WISHES[id] ?? [id, 'helm'];
    button.append(Object.assign(new Image(), { src: `/broadside/${picture}.webp`, alt: '' }), label);
    return button;
  }));
  knit(book.stitches);
}
const post = (path, body = {}) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(answer => answer.json());
async function whisper(wish) {
  const { error } = await post('/wish', { wish });
  if (error) $('wish').textContent = error;
  else await look();
}
async function look() {
  try {
    show(await fetch('/state').then(answer => answer.json()));
  } catch {
    $('doing').textContent = 'She is not answering. Give her a moment to wake up.';
  }
}

$('sail').onclick = async () => {
  $('sailed').textContent = 'Shaking the perch.';
  const { error } = await post('/sail');
  $('sailed').textContent = error ?? 'She is straightening her hat. The jumper grows as things happen.';
  setTimeout(look, 4_000);
};

let speaking = null;
$('speak').onclick = async () => {
  if (speaking) return speaking.stop();
  await squawkNoise();
  const text = $('squawk').textContent;
  const over = () => {
    speaking = null;
    beak(0);
    $('speak').textContent = 'Hear the news';
  };
  $('speak').textContent = 'That will do, Polly';
  if (book?.squawk?.voiced) {
    const audio = new Audio(`/squawk.mp3?at=${book.squawk.at}`);
    // A person's voice, wound up a little until it is a parrot's.
    Object.assign(audio, { playbackRate: 1.14, preservesPitch: false });
    const context = new AudioContext();
    const ear = context.createAnalyser();
    ear.fftSize = 256;
    context.createMediaElementSource(audio).connect(ear).connect(context.destination);
    const heard = new Uint8Array(ear.fftSize);
    const mouth = () => {
      if (!speaking) return;
      ear.getByteTimeDomainData(heard);
      beak(Math.min(1, Math.max(...heard.map(each => Math.abs(each - 128))) / 42));
      requestAnimationFrame(mouth);
    };
    speaking = { stop: () => { audio.pause(); void context.close(); over(); } };
    audio.onended = () => speaking?.stop();
    await audio.play();
    mouth();
    return;
  }
  // No recording: the browser reads it out, and the beak goes with the words.
  const line = Object.assign(new SpeechSynthesisUtterance(text), { rate: 1.08, pitch: 1.7, lang: 'en-GB' });
  line.onboundary = () => { beak(1); setTimeout(() => beak(0.15), 110); };
  line.onend = line.onerror = over;
  speaking = { stop: () => { speechSynthesis.cancel(); over(); } };
  speechSynthesis.speak(line);
};
$('tune').onclick = () => {
  const on = tune();
  $('tune').setAttribute('aria-pressed', String(on));
  $('tune').textContent = on ? 'Make it stop' : 'Press the musical button';
};

snowfall($('snow'));
await look();
post('/hello').then(({ visitors }) => { $('visitors').textContent = String(visitors).padStart(6, '0'); }, () => {});
setInterval(() => { if (!document.hidden) void look(); }, 5_000);
