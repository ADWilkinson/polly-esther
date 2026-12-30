let context = null;
const awake = async () => {
  context ??= new AudioContext();
  await context.resume();
  return context;
};
/** Two rough bursts, the second one ruder. */
export async function squawkNoise() {
  const audio = await awake();
  for (const [at, from, to] of [[0, 900, 1500], [0.2, 1500, 700]]) {
    const start = audio.currentTime + at;
    const [voice, rasp, depth, gain] = [audio.createOscillator(), audio.createOscillator(), audio.createGain(), audio.createGain()];
    voice.type = 'sawtooth';
    rasp.type = 'square';
    rasp.frequency.value = 62;
    depth.gain.value = 340;
    rasp.connect(depth).connect(voice.frequency);
    voice.frequency.setValueAtTime(from, start);
    voice.frequency.exponentialRampToValueAtTime(to, start + 0.16);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
    voice.connect(gain).connect(audio.destination);
    for (const each of [voice, rasp]) { each.start(start); each.stop(start + 0.2); }
  }
  await new Promise(resolve => setTimeout(resolve, 480));
}

/** Jingle Bells (1857, nobody's any more), as a flat battery plays it. */
const BELLS = 'E4 E4 E4- E4 E4 E4- E4 G4 C4. D4 E4-- F4 F4 F4. F4 F4 E4 E4. E4 D4 D4 E4 D4- G4-';
const HZ = { C4: 523, D4: 587, E4: 659, F4: 698, G4: 784 };
let playing = null;
export function tune() {
  if (playing) {
    clearTimeout(playing.timer);
    playing = null;
    return false;
  }
  playing = {};
  void awake().then(audio => {
    const round = () => {
      if (!playing) return;
      let at = audio.currentTime + 0.05;
      const begun = at;
      for (const note of BELLS.split(' ')) {
        const length = 0.24 * (1 + (note.match(/-/g)?.length ?? 0) + (note.endsWith('.') ? 0.5 : 0));
        const [voice, gain] = [audio.createOscillator(), audio.createGain()];
        voice.type = 'square';
        voice.frequency.value = HZ[note.slice(0, 2)] * 2 * (0.985 + Math.random() * 0.018);
        gain.gain.setValueAtTime(0.035, at);
        gain.gain.setValueAtTime(0.0001, at + length * 0.82);
        voice.connect(gain).connect(audio.destination);
        voice.start(at);
        voice.stop(at + length);
        at += length;
      }
      playing.timer = setTimeout(round, (at - begun) * 1_000 + 500);
    };
    round();
  });
  return true;
}

export function snowfall(canvas) {
  const pen = canvas.getContext('2d');
  const flakes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), size: 2 + Math.random() * 4, fall: 0.03 + Math.random() * 0.06, sway: Math.random() * 6 }));
  const fit = () => Object.assign(canvas, { width: innerWidth, height: innerHeight });
  addEventListener('resize', fit);
  fit();
  let last = performance.now();
  const step = now => {
    const passed = Math.min(0.1, (now - last) / 1_000);
    last = now;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = '#ffffffcc';
    for (const flake of flakes) {
      flake.y = (flake.y + flake.fall * passed) % 1;
      const x = flake.x * canvas.width + Math.sin(now / 1_400 + flake.sway) * 14;
      pen.fillRect(Math.round(x), Math.round(flake.y * canvas.height), flake.size, flake.size);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
