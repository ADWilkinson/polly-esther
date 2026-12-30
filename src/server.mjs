/**
 * Two doors. The public one shows the jumper, reads out the squawk and takes a wish from a short list. The private one, which Fly only
 * opens to whoever owns the Sprite, takes a wish in any words they like.
 *   node src/server.mjs            the public door, on 8080
 *   node src/server.mjs --owner    the private one, on 8081
 */
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOME, change, read } from './logbook.mjs';

const OWNER = process.argv.includes('--owner');
const PORT = Number(process.env.PORT) || (OWNER ? 8081 : 8080);
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
/** What a stranger may whisper to her. A list, because the page is public and she does as she is told. */
export const WISHES = {
  rum: 'Bring me rum. Buy it cheap or take it, and sell it where they are thirsty.',
  fight: 'Pick a fight. Go after raiders, and never mind the paint.',
  quiet: 'Stay out of trouble. Trade between ports and run from anybody who fires.',
  fish: 'Go fishing. Find a shoal, fill the hold and bring it home.',
  pirate: 'Hunt one of the ten named pirates, if you think you can take them.',
};
/** She can be sent out early this often, and for this long. */
const EARLY = { everyMs: 20 * 60_000, minutes: 8, aDay: 24 };
const sent = [];
const asked = new Map();

/** What a browser is told. Everything in it is already public in the game, and the key to her captain is nowhere near it. */
export const shown = ({ hatched, watch, state, since, now, totals, stitches, wish, squawk, said, visitors }) => ({
  hatched, watch, state, since, now, totals, visitors, wish, squawk, said: said.slice(-6),
  stitches: stitches.map(({ kind, of, text, at }) => ({ kind, of, text, at })), wishes: Object.keys(WISHES),
});
const reply = (response, status, body, headers = {}) => {
  response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers });
  response.end(JSON.stringify(body));
};
async function body(request) {
  let text = '';
  for await (const chunk of request) {
    text += chunk;
    if (text.length > 2_000) throw new Error('Too long.');
  }
  return JSON.parse(text || '{}');
}
const wishFor = (text, by) => change(book => {
  book.wish = { text, by, at: Date.now() };
  book.wishes.push(book.wish);
});
/** Out of the nest before her time. */
async function sendOut() {
  const { state, since } = await read();
  const now = Date.now();
  while (sent[0] < now - 24 * 3600_000) sent.shift();
  if (state === 'sailing' && now - since < 30 * 60_000) return 'She is at sea already.';
  if (now - (sent.at(-1) ?? 0) < EARLY.everyMs || (state === 'asleep' && now - since < 60_000)) return 'She has only just come in. Give her a few minutes.';
  if (sent.length >= EARLY.aDay) return 'She has been out enough for one day.';
  sent.push(now);
  spawn(process.execPath, [fileURLToPath(new URL('./voyage.mjs', import.meta.url)), '--minutes', String(EARLY.minutes)], { stdio: 'inherit' });
  return null;
}

async function serve(request, response) {
  const url = new URL(request.url, 'http://polly');
  const { method } = request;
  if (method === 'GET' && url.pathname === '/state') return reply(response, 200, shown(await read()));
  if (method === 'POST' && url.pathname === '/hello') return reply(response, 200, { visitors: await change(book => ++book.visitors) });
  if (method === 'POST' && url.pathname === '/wish') {
    const { wish, text } = await body(request);
    if (OWNER) {
      const said = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
      if (!said) return reply(response, 400, { error: 'Say something to her.' });
      await wishFor(said, 'her person');
      return reply(response, 200, { ok: true });
    }
    if (!Object.hasOwn(WISHES, wish)) return reply(response, 400, { error: 'She does not know that one.' });
    const who = String(request.headers['x-polly-visitor'] ?? request.headers['fly-client-ip'] ?? request.socket.remoteAddress);
    if (Date.now() - (asked.get(who) ?? 0) < 8_000) return reply(response, 429, { error: 'One thing at a time.' });
    asked.set(who, Date.now());
    if (asked.size > 2_000) asked.clear();
    await wishFor(WISHES[wish], 'a visitor');
    return reply(response, 200, { ok: true });
  }
  if (method === 'POST' && url.pathname === '/sail') {
    const why = await sendOut();
    return why ? reply(response, 409, { error: why }) : reply(response, 202, { ok: true });
  }
  if (method !== 'GET' && method !== 'HEAD') return reply(response, 405, { error: 'No.' });
  const name = url.pathname === '/' ? (OWNER ? 'owner.html' : 'index.html') : normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
  const file = url.pathname === '/squawk.mp3' ? join(HOME, 'squawk.mp3') : join(PUBLIC, name);
  if (!OWNER && /owner\.(html|js)$/.test(file)) return reply(response, 404, { error: 'Nothing there.' });
  if (file !== join(HOME, 'squawk.mp3') && !file.startsWith(PUBLIC)) return reply(response, 404, { error: 'Nothing there.' });
  const found = await stat(file).catch(() => null);
  if (!found?.isFile()) return reply(response, 404, { error: 'Nothing there.' });
  response.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': found.size, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'",
  });
  if (method === 'HEAD') return response.end();
  createReadStream(file).pipe(response);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await readFile(join(PUBLIC, 'index.html'));
  createServer((request, response) => serve(request, response).catch(error => {
    console.error(error.message);
    if (!response.headersSent) reply(response, 400, { error: 'She did not catch that.' });
  })).listen(PORT, '0.0.0.0', () => console.log(`${OWNER ? 'Private' : 'Public'} door open on ${PORT}`));
}
