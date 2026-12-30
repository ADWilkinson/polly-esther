/**
 * One voyage. An automation wakes the Sprite, runs this, and lets it sleep again.
 *   node src/voyage.mjs --minutes 12     sail
 *   node src/voyage.mjs --squawk         write and record the morning's news
 */
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { allowed, choose, compose, speak } from './brain.mjs';
import { HOME, change, knit, read, readKey, saveKey, stitchesFrom } from './logbook.mjs';
import { Sea } from './mcp.mjs';

const NAME = process.env.POLLY_NAME ?? 'Polly Esther';
/** She thinks for herself this many times a voyage. The mate's suggestions carry the rest for nothing. */
const THOUGHTS = 10;
/** And this much longer to find a port when her time is up. */
const HOMEWARD = 3 * 60_000;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const note = (...words) => console.log(new Date().toISOString().slice(11, 19), ...words);

async function aboard(sea) {
  const key = await readKey();
  if (key) return sea.call('board', { key });
  const enlisted = await sea.call('enlist', { name: NAME });
  if (!enlisted.key) throw new Error(enlisted.refused ?? 'They would not have her.');
  await saveKey(enlisted.key);
  await change(book => Object.assign(book, { captain: enlisted.captain, watch: enlisted.watch }));
  return enlisted;
}

export async function sail({ minutes, homeward = HOMEWARD, sea = new Sea(), think = choose }) {
  const until = Date.now() + minutes * 60_000;
  let answer = await aboard(sea);
  await change(book => { Object.assign(book, { state: 'sailing', since: Date.now() }); book.totals.voyages++; });
  let thoughts = 0;
  let stuck = 0;
  let quiet = 0;
  // Time is up when she is tied up. Left at sea she would sail on with nobody writing it down.
  let tied = false;
  while ((Date.now() < until || (!tied && Date.now() < until + homeward)) && stuck < 6) {
    let move = answer.suggestion;
    const { you } = answer;
    if (!move || you?.idle || String(you?.at ?? '').startsWith('docked')) {
      const look = you ? answer : await sea.call('look');
      move = look.suggestion ?? move;
      if (thoughts < THOUGHTS && Date.now() > quiet && Date.now() < until) {
        const { wish } = await read();
        const mine = await think({ wish: wish?.text ?? null, suggestion: move, look }).catch(error => { note('thinking hurts, so no more of it this voyage:', error.message); thoughts = THOUGHTS; });
        if (mine) {
          thoughts++;
          quiet = Date.now() + 20_000;
          if (mine.say) await change(book => void book.said.push({ at: Date.now(), text: mine.say }));
          note('Polly:', mine.say, JSON.stringify(mine.args));
          move = mine;
        }
      }
    }
    if (!allowed(move)) move = { tool: 'wait', args: { seconds: 20 } };
    const call = { tool: move.tool, args: move.args };
    answer = await sea.call(call.tool, call.args);
    // Her orders come faster than her knots. If she is still tied up, she casts off and tries again.
    if (call.tool === 'order' && /docked|set sail first/i.test(answer.refused ?? answer.error ?? '')) {
      await sea.call('act', { do: 'undock' });
      answer = await sea.call(call.tool, call.args);
    }
    stuck = answer.refused || answer.ok === false ? stuck + 1 : 0;
    if (stuck) {
      note('refused:', answer.refused ?? answer.error ?? '');
      answer = await sea.call('look');
    }
    const happened = stitchesFrom(call, answer);
    await change(book => {
      knit(book, happened);
      if (answer.you) book.now = { waters: answer.you.waters ?? answer.you.at, hull: answer.you.hullPercent, gold: answer.you.gold, level: answer.you.level, hold: answer.you.hold, doing: answer.you.doing ?? answer.doing ?? null, at: Date.now() };
      if (answer.you?.level) book.totals.level = Math.max(book.totals.level, answer.you.level);
    });
    if (answer.you?.at) tied = String(answer.you.at).startsWith('docked');
    else if (happened.some(({ kind }) => kind === 'light')) tied = true;
    if (call.args.do === 'undock') tied = false;
    for (const { text } of happened) note(text);
    await pause(300);
  }
  await change(book => Object.assign(book, { state: 'asleep', since: Date.now() }));
}

/** Everything since the last squawk, in her words, and out loud if she has a voice. */
export async function squawk({ write = compose, say = speak } = {}) {
  const book = await read();
  const from = book.squawk?.at ?? 0;
  const fresh = book.stitches.filter(({ at }) => at > from);
  const text = await write({ wish: book.wish?.text ?? null, stitches: fresh.map(({ kind, of, text }) => ({ kind, of, text })), totals: book.totals });
  const sound = await say(text).catch(error => void note('no voice:', error.message));
  if (sound) await writeFile(join(HOME, 'squawk.mp3'), sound);
  await change(now => Object.assign(now, { squawk: { at: Date.now(), text, voiced: Boolean(sound), stitches: fresh.length } }));
  note(text);
  return text;
}

if (import.meta.main ?? process.argv[1]?.endsWith('voyage.mjs')) {
  const flag = name => process.argv.includes(`--${name}`);
  const minutes = Number(process.argv[process.argv.indexOf('--minutes') + 1]) || 10;
  // A Sprite nods off when nobody is looking at it, and a visitor who sends her out may well leave. Anywhere else this does nothing.
  await new Promise(resolve => execFile('sprite-env', ['keep-awake', '--for', `${flag('squawk') ? 3 : minutes + 5}m`], { timeout: 5_000 }, error => { if (error) note('no hold on the Sprite:', error.message.split('\n')[0]); resolve(); }));
  try {
    if (flag('squawk')) await squawk();
    else await sail({ minutes });
  } catch (error) {
    note('That went badly:', error.message);
    await change(book => Object.assign(book, { state: 'asleep', since: Date.now() }));
    process.exitCode = 1;
  }
}
