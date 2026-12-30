/**
 * Has one model write the morning squawk for every night, with the very prompt Polly uses.
 *
 *   POLLY_MODEL=google/gemma-3-4b-it node truth/write.mjs nights.json > gemma-3-4b.json
 */
import { readFile } from 'node:fs/promises';
import { compose, plainly } from '../src/brain.mjs';

const nights = JSON.parse(await readFile(process.argv[2], 'utf8'));
const written = [];
let next = 0;
// Two at a time: a Sprite's connectors only hold a few calls open at once.
await Promise.all(Array.from({ length: 2 }, async () => {
  while (next < nights.length) {
    const { seed, log } = nights[next++];
    let squawk = null;
    // With no model she reads the log out plainly, and that must not be marked as the model's own work.
    for (let tries = 0; tries < 3 && !squawk; tries++) {
      const text = await compose(log);
      if (text !== plainly(log)) squawk = text;
    }
    written.push({ seed, squawk });
  }
}));
process.stdout.write(`\n${JSON.stringify({ model: process.env.POLLY_MODEL, written: written.sort((one, other) => one.seed - other.seed) })}\n`);
