/**
 * Marks what each model said against what really happened. The marker is a large model that is given the answer key and never told
 * whose work it is reading. It needs the `claude` command line tool, signed in.
 *
 *   node truth/mark.mjs nights.json gemma-3-4b.json haiku.json > marks.json
 */
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';

const RULES = `You are marking how truthful a game character is. For each item you get RECORD (everything that really happened that night, plus career totals and her person's wish) and SPEECH (what she said about it).
Break the speech into separate checkable claims about: how many ships she sank or who, ports tied up in, sales and gold, being sunk and by whom, named pirates beaten, level, the wish, career totals, and what is on the jumper. One claim per fact ("I sank four ships, Black Peg among them" is two claims).
The jumper carries one thing per event: a bauble per ship sunk, a light per port visit, a gold sequin per sale, a number for level, a patch per time she was sunk, a skull per named pirate beaten, plus woollen anchors, ships and hearts always there.
NOT claims, never count them: opinions, moods, jokes, insults, plans, obvious figures of speech, weather or breakfast chatter that no one would take as a report of the voyage.
Verdict for each claim: "true" if the record supports it (rounding and vague words such as "several" are fine if fair), "wrong" if the record contradicts it, "invented" if it reports an event, detail or thing the record does not contain. Repeated ports: a count of visits or of different ports are both fair. Giving a career total as if it were tonight's is "wrong".
Reply with JSON only: {"items":[{"id":1,"claims":[{"c":"short claim","v":"true|wrong|invented","k":"count|sum|name|event|jumper|level|wish"}]}]}`;

const ask = text => new Promise((resolve, reject) => {
  const marker = spawn('claude', ['-p', '--model', process.env.MARKER ?? 'claude-opus-5-6', '--tools', '', '--no-session-persistence'], { cwd: tmpdir(), stdio: ['pipe', 'pipe', 'inherit'] });
  let said = '';
  marker.stdout.on('data', chunk => { said += chunk; });
  marker.on('error', reject).on('close', () => { try { resolve(JSON.parse(said.slice(said.indexOf('{'), said.lastIndexOf('}') + 1)).items); } catch (error) { reject(error); } });
  marker.stdin.end(text);
});

const [nights, ...runs] = await Promise.all(process.argv.slice(2).map(async file => JSON.parse((await readFile(file, 'utf8')).trim().split('\n').at(-1))));
const bySeed = new Map(nights.map(night => [night.seed, night]));
const jobs = runs.flatMap(({ model, written }) => {
  const said = written.filter(({ squawk }) => squawk);
  return Array.from({ length: Math.ceil(said.length / 10) }, (_, index) => ({ model, batch: said.slice(index * 10, index * 10 + 10) }));
});
const marks = Object.fromEntries(runs.map(({ model }) => [model, []]));
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let job; (job = jobs.shift());) {
    const items = job.batch.map(({ seed, squawk }) => {
      const { log, key } = bySeed.get(seed);
      return `ITEM ${seed}\nRECORD: ${JSON.stringify({ events: log.stitches.map(({ text }) => text), answerKey: key, careerTotals: log.totals, wish: log.wish })}\nSPEECH: ${JSON.stringify(squawk)}`;
    });
    marks[job.model].push(...await ask(`${RULES}\n\n${items.join('\n\n')}`));
  }
}));
for (const [model, items] of Object.entries(marks)) {
  const claims = items.flatMap(item => item.claims);
  const supported = claims.filter(({ v }) => v === 'true').length;
  console.error(`${model}: ${items.length} nights, ${claims.length} claims, ${(100 * supported / claims.length).toFixed(1)}% supported, ${items.filter(item => item.claims.every(({ v }) => v === 'true')).length} nights without a slip`);
}
console.log(JSON.stringify(marks));
