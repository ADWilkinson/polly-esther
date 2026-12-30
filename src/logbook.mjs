import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/** Everything Polly remembers is on the Sprite's own disk, so she wakes up knowing it. */
export const HOME = process.env.POLLY_HOME ?? join(process.env.HOME ?? '.', '.polly');
const FILE = join(HOME, 'logbook.json');
const KEY = join(HOME, 'captain.key');
/** The jumper has room for this many, and then the oldest comes unpicked. */
export const STITCHES = 160;

const blank = () => ({
  hatched: Date.now(), captain: null, watch: null, state: 'asleep', since: Date.now(), now: null,
  totals: { sunk: 0, sold: 0, docked: 0, lost: 0, level: 1, outlaws: 0, voyages: 0 },
  stitches: [], wish: null, wishes: [], squawk: null, said: [], visitors: 0,
});

export async function read() {
  try {
    return { ...blank(), ...JSON.parse(await readFile(FILE, 'utf8')) };
  } catch (error) {
    if (error.code === 'ENOENT') return blank();
    throw error;
  }
}
/** Two of her can be awake at once: the one at sea and the one at the door. Whoever writes holds the pen, and a pen left behind is picked up after five seconds. */
const PEN = join(HOME, 'pen');
async function takePen() {
  for (;;) {
    try {
      return await mkdir(PEN);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const held = await stat(PEN).then(({ mtimeMs }) => Date.now() - mtimeMs, () => 0);
      if (held > 5_000) await rm(PEN, { recursive: true, force: true });
      else await new Promise(resolve => setTimeout(resolve, 15));
    }
  }
}
let queue = Promise.resolve();
export function change(edit) {
  const next = queue.then(async () => {
    await mkdir(HOME, { recursive: true, mode: 0o700 });
    await takePen();
    try {
      const book = await read();
      const result = edit(book);
      book.stitches = book.stitches.slice(-STITCHES);
      book.said = book.said.slice(-40);
      book.wishes = book.wishes.slice(-40);
      const draft = `${FILE}.${process.pid}`;
      await writeFile(draft, JSON.stringify(book, null, 1), { mode: 0o600 });
      await rename(draft, FILE);
      return result;
    } finally {
      await rm(PEN, { recursive: true, force: true });
    }
  });
  queue = next.catch(() => {});
  return next;
}
/** The key to her captain is its own file, and is never read by anything that talks to a browser or a model. */
export const readKey = () => readFile(KEY, 'utf8').then(text => text.trim(), () => null);
export async function saveKey(key) {
  await mkdir(HOME, { recursive: true, mode: 0o700 });
  await writeFile(KEY, `${key}\n`, { mode: 0o600 });
}

/**
 * What an answer from the sea is worth in wool. One stitch for each thing that really happened, with the words it happened in,
 * so that anything on the jumper can be traced to the voyage it came from.
 */
export function stitchesFrom(call, answer, at = Date.now()) {
  const found = [];
  const lines = [...(answer.woke && answer.woke !== 'time' ? [answer.why] : []), ...(answer.news ?? [])].map(line => (typeof line === 'string' ? line : line?.text ?? '')).filter(Boolean);
  for (const line of new Set(lines)) {
    let match;
    if ((match = /^(?:Sank|Helped sink) (.+?)(?: with .+)?\. [\d,]+ XP\.?$/.exec(line))) found.push({ kind: 'bauble', of: match[1], text: line });
    else if ((match = /^Tied up at (.+?)\.?$/.exec(line))) found.push({ kind: 'light', of: match[1], text: line });
    else if ((match = /^Level (\d+)\b/.exec(line))) found.push({ kind: 'star', of: match[1], text: `Level ${match[1]}.` });
    else if ((match = /[\d,]+ gold for (Bram the Unlucky|Captain Rusk|Lady Vex|The Tallyman|Widow Sharp|Jonah Crake|Ezra Gall|Two-Coffin Tess|Old Marrow|The Deacon)\b/.exec(line))) found.push({ kind: 'skull', of: match[1], text: line });
    else if ((match = /^You were sunk by (.+?)\. /.exec(line))) found.push({ kind: 'patch', of: match[1], text: `Sunk by ${match[1]}.` });
  }
  if (call.tool === 'act' && ['sell', 'sell_lots', 'deliver'].includes(call.args?.do) && answer.ok && answer.data?.paid > 0) found.push({ kind: 'sequin', of: answer.data.paid, text: answer.text });
  return found.map(stitch => ({ ...stitch, at }));
}
const COUNTS = { bauble: 'sunk', light: 'docked', patch: 'lost', skull: 'outlaws' };
/** Knits what happened into the jumper, and adds it up. */
export function knit(book, stitches) {
  for (const stitch of stitches) {
    if (stitch.kind === 'star') book.totals.level = Math.max(book.totals.level, Number(stitch.of));
    else if (stitch.kind === 'sequin') book.totals.sold += stitch.of;
    else book.totals[COUNTS[stitch.kind]]++;
    book.stitches.push(stitch);
  }
  return stitches.length;
}
