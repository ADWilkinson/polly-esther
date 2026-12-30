import { drawPolly, dress } from './jumper.js';
import { snowfall, squawkNoise, tune } from './noises.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const count = value => Number(value).toLocaleString('en-GB');
const clock = at => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const LABELS = { rum: 'Bring me rum', fight: 'Pick a fight', quiet: 'Stay out of trouble', fish: 'Go fishing', pirate: 'Hunt a named pirate' };
let book = null;

const bird = drawPolly($('polly'));
if (!calm) snowfall($('snow'));

function show(next) {
  const { state, since, now, totals, stitches, wish, squawk, said, watch, wishes } = book = next;
  const sailing = state === 'sailing';
  document.body.classList.toggle('sailing', sailing);
  $('where').textContent = sailing ? 'At sea, right now' : 'Asleep';
  const line = said.at(-1);
  $('doing').textContent = sailing
    ? [now?.doing && `${now.doing[0].toUpperCase()}${now.doing.slice(1)}.`, now?.waters && `Waters: ${now.waters}.`, now?.hull != null && `Hull ${now.hull}%.`, line && line.at > since && `“${line.text}”`].filter(Boolean).join(' ')
    : `Since ${clock(since)}. She goes out every hour through the night, London time, and squawks at half past seven.`;
  $('watch').hidden = !watch;
  if (watch) $('watch').href = watch;
  $('sail').disabled = sailing;
  for (const [id, value] of Object.entries({ sunk: totals.sunk, sold: totals.sold, docked: totals.docked, lost: totals.lost, level: totals.level, voyages: totals.voyages })) $(id).textContent = count(value);
  $('squawk').textContent = squawk?.text ?? (totals.voyages ? 'Squawk. You get the news at half past seven and not before. Look at the jumper.' : 'Squawk. I have not been out yet. Look at this jumper. Not a thing on it.');
  $('when').textContent = squawk ? `Squawked ${new Date(squawk.at).toLocaleDateString('en-GB', { weekday: 'long' })} at ${clock(squawk.at)}, after ${squawk.stitches} new ${squawk.stitches === 1 ? 'thing' : 'things'} on the jumper.` : '';
  $('wish').textContent = wish ? `Last wish, from ${wish.by} at ${clock(wish.at)}: “${wish.text}”` : 'Nobody has asked her for anything yet.';
  if (!$('wishes').childElementCount) $('wishes').append(...wishes.map(id => Object.assign(document.createElement('button'), { type: 'button', textContent: LABELS[id] ?? id, onclick: () => whisper(id) })));
  dress($('polly'), stitches, stitch => {
    $('tag').textContent = `${stitch.text} ${new Date(stitch.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, ${clock(stitch.at)}.`;
  });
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
  $('sailed').textContent = error ?? 'She is putting on her hat. The jumper will grow as things happen.';
  setTimeout(look, 4_000);
};

let speaking = null;
$('speak').onclick = async () => {
  if (speaking) return speaking.stop();
  await squawkNoise();
  const text = $('squawk').textContent;
  const over = () => {
    speaking = null;
    bird.beak(0);
    $('speak').textContent = 'What happened last night?';
  };
  $('speak').textContent = 'That will do, Polly';
  if (book?.squawk?.voiced) {
    const audio = new Audio(`/squawk.mp3?at=${book.squawk.at}`);
    const context = new AudioContext();
    const ear = context.createAnalyser();
    ear.fftSize = 256;
    context.createMediaElementSource(audio).connect(ear).connect(context.destination);
    const heard = new Uint8Array(ear.fftSize);
    const mouth = () => {
      if (!speaking) return;
      ear.getByteTimeDomainData(heard);
      bird.beak(Math.min(1, Math.max(...heard.map(each => Math.abs(each - 128))) / 42));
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
  line.onboundary = () => { bird.beak(1); setTimeout(() => bird.beak(0.15), 110); };
  line.onend = line.onerror = over;
  speaking = { stop: () => { speechSynthesis.cancel(); over(); } };
  speechSynthesis.speak(line);
};
$('tune').onclick = () => {
  const on = tune();
  $('tune').setAttribute('aria-pressed', String(on));
  $('tune').textContent = on ? 'Make it stop' : 'Press the musical button on her jumper';
};

await look();
post('/hello').then(({ visitors }) => { $('visitors').textContent = String(visitors).padStart(6, '0'); }, () => {});
setInterval(() => { if (!document.hidden) void look(); }, 5_000);
