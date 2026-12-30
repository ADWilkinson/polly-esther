import assert from 'node:assert/strict';
import { mkdtemp, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

// A stand-in for the Sprites gateway: it lists what is connected and answers as each provider would.
const heardAt = [];
let broke = false;
let connected = [];
const gateway = createServer(async (request, response) => {
  let body = '';
  for await (const chunk of request) body += chunk;
  if (request.url === '/list') return response.end(JSON.stringify({ connections: connected.flatMap(provider => [{ provider, connection_type: 'api_key', gateway_base_url: `${base}/${provider}/conn` }, { provider, connection_type: 'provisioned', gateway_base_url: `${base}/${provider}/empty` }]) }));
  heardAt.push({ url: request.url, headers: request.headers, body: JSON.parse(body) });
  if (request.url.includes('/v1/speak')) return response.end(Buffer.from('mp3'));
  if (broke && !heardAt.at(-1).body.model.endsWith(':free')) { response.statusCode = 402; return response.end('{}'); }
  const text = 'Very well.\n```json\n{"tool":"order","args":{"kind":"attack","prey":"raider"},"say":"Hold my knitting."}\n```';
  response.end(JSON.stringify(request.url.endsWith('/v1/messages') ? { content: [{ type: 'thinking', thinking: '' }, { type: 'text', text }] } : { choices: [{ message: { content: text } }] }));
}).listen(0);
const base = `http://127.0.0.1:${gateway.address().port}`;
process.env.SPRITES_GATEWAY = base;
test.after(() => gateway.close());

process.env.POLLY_HOME = await mkdtemp(join(tmpdir(), 'polly-'));
const { STITCHES, change, knit, read, readKey, saveKey, stitchesFrom } = await import('../src/logbook.mjs');
const { allowed, plainly } = await import('../src/brain.mjs');
const { sail, squawk } = await import('../src/voyage.mjs');
const { shown } = await import('../src/server.mjs');

test('only what really happened becomes a stitch', () => {
  const order = { tool: 'wait', args: {} };
  const of = answer => stitchesFrom(order, answer, 5).map(({ kind, of }) => [kind, of]);
  assert.deepEqual(of({ woke: 'sank', why: 'Sank Crooked Bargain. 40 XP.', news: ['Level 2: Deckhand II. You have a new ability.'] }), [['bauble', 'Crooked Bargain'], ['star', '2']]);
  assert.deepEqual(of({ woke: 'docked', why: 'Tied up at Port Fortune.' }), [['light', 'Port Fortune']]);
  assert.deepEqual(of({ news: ['910 gold for Bram the Unlucky.'] }), [['skull', 'Bram the Unlucky']]);
  assert.deepEqual(of({ news: [{ text: 'You were sunk by Red Meg. You are safe in Port Fortune.' }] }), [['patch', 'Red Meg']]);
  assert.deepEqual(of({ woke: 'time', why: '30 seconds have gone by.', news: ['The Kraken is rising in the Maw.'] }), []);
});
test('gold counts only when it was paid', () => {
  const sell = { tool: 'act', args: { do: 'sell' } };
  assert.equal(stitchesFrom(sell, { ok: true, text: 'Sold 4 for 65 gold. 30 XP.', data: { paid: 65 } })[0].of, 65);
  assert.deepEqual(stitchesFrom(sell, { ok: false, error: 'No.' }), []);
  assert.deepEqual(stitchesFrom({ tool: 'act', args: { do: 'buy' } }, { ok: true, data: { paid: 65 } }), []);
});
test('she may sail, trade and fight, and nothing else', () => {
  assert.ok(allowed({ tool: 'order', args: { kind: 'attack', prey: 'raider' } }));
  assert.ok(allowed({ tool: 'act', args: { do: 'sell' } }));
  for (const move of [null, {}, { tool: 'enlist', args: {} }, { tool: 'act', args: { do: 'say', text: 'hello' } }, { tool: 'act', args: { do: 'renew_agent_key' } }, { tool: 'act', args: { do: 'crew_join' } }, { tool: 'order', args: null }]) assert.ok(!allowed(move), JSON.stringify(move));
});
test('two hands on the logbook lose nothing', async () => {
  await Promise.all(Array.from({ length: 30 }, () => change(book => void book.visitors++)));
  assert.equal((await read()).visitors, 30);
});
test('the oldest comes unpicked when the jumper is full', async () => {
  await change(book => { for (let ship = 0; ship < STITCHES + 20; ship++) knit(book, [{ kind: 'bauble', of: `Ship ${ship}`, text: '', at: ship }]); });
  const { stitches, totals } = await read();
  assert.equal(stitches.length, STITCHES);
  assert.equal(stitches[0].of, 'Ship 20');
  assert.equal(totals.sunk, STITCHES + 20);
});
test('she wears one level, one light to a port and only so many baubles', async () => {
  const { worn } = await import('../public/knit.js');
  const all = [['star', '2'], ['light', 'Port Fortune'], ['star', '3'], ['light', 'Port Fortune'], ['light', 'Ember Rock'], ...Array.from({ length: 40 }, (_, n) => ['bauble', `Ship ${n}`])].map(([kind, of], at) => ({ kind, of, at }));
  const on = [...worn(all)];
  assert.deepEqual(on.filter(({ kind }) => kind === 'star').map(({ of }) => of), ['3']);
  assert.equal(on.filter(({ kind }) => kind === 'light').length, 2);
  assert.equal(on.filter(({ kind }) => kind === 'bauble').length, 26);
  assert.equal(on[0].of, 'Ship 39');
});
test('her key is hers alone, and never leaves in the state', async () => {
  await saveKey('bsa_secret');
  assert.equal(await readKey(), 'bsa_secret');
  assert.equal((await stat(join(process.env.POLLY_HOME, 'captain.key'))).mode & 0o777, 0o600);
  assert.ok(!JSON.stringify(shown(await read())).includes('bsa_'));
  assert.ok(!(await readFile(join(process.env.POLLY_HOME, 'logbook.json'), 'utf8')).includes('bsa_'));
});
test('a wish turns her at a fork, and a refusal does not stop her', async () => {
  const calls = [];
  const answers = { order: { ok: true, suggestion: { tool: 'wait', args: { seconds: 1 } } }, wait: { woke: 'sank', why: 'Sank Merry Widow. 40 XP.', you: { at: 'sea', idle: true, level: 3 }, suggestion: { tool: 'order', args: { kind: 'loot' } } }, look: { you: { at: 'sea', idle: true, level: 3 }, suggestion: { tool: 'order', args: { kind: 'loot' } } } };
  const sea = { call: async (name, args = {}) => {
    calls.push([name, args.kind ?? args.do ?? '']);
    if (args.kind === 'attack') return { refused: 'Not here.' };
    return name === 'board' ? answers.look : answers[name];
  } };
  await change(book => { book.wish = { text: 'Pick a fight.', by: 'a visitor', at: 1 }; });
  const heard = [];
  await sail({ minutes: 0.03, homeward: 0, sea, think: async ({ wish }) => { heard.push(wish); return heard.length === 1 ? { tool: 'order', args: { kind: 'attack', prey: 'raider' }, say: 'If I must.' } : null; } });
  assert.equal(heard[0], 'Pick a fight.');
  assert.deepEqual(calls[1], ['order', 'attack']);
  assert.ok(calls.some(([name]) => name === 'wait'), 'she carried on');
  const book = await read();
  assert.equal(book.state, 'asleep');
  assert.equal(book.said.at(-1).text, 'If I must.');
});
test('told to fight while tied up, she casts off first', async () => {
  const calls = [];
  let tied = true;
  const you = () => ({ at: tied ? 'docked at mistral_bay' : 'sea', idle: true, level: 3 });
  const sea = { call: async (name, args = {}) => {
    calls.push(args.do ?? args.kind ?? name);
    if (args.do === 'undock') tied = false;
    if (name === 'order' && tied) return { refused: 'You are docked. Set sail first.' };
    return { you: you(), suggestion: { tool: 'wait', args: {} } };
  } };
  await sail({ minutes: 0.01, homeward: 0, sea, think: async () => ({ tool: 'order', args: { kind: 'attack', prey: 'raider' }, say: '' }) });
  assert.deepEqual(calls.slice(1, 4), ['attack', 'undock', 'attack']);
});
test('when her time is up she makes for a port, and stops there', async () => {
  let legs = 0;
  const sea = { call: async name => (name === 'wait' && ++legs === 3 ? { woke: 'docked', why: 'Tied up at Port Fortune.', you: { at: 'docked at port_fortune', idle: true, level: 3 } } : { you: { at: 'sea', idle: false, level: 3 }, suggestion: { tool: 'wait', args: {} } }) };
  await sail({ minutes: 0, homeward: 15_000, sea, think: async () => { throw new Error('She should not be thinking now.'); } });
  assert.equal(legs, 3);
  assert.equal((await read()).stitches.at(-1).of, 'Port Fortune');
});
test('a brain that is refused is left alone, and she sails on the mate\'s word', async () => {
  let asked = 0;
  let sailed = 0;
  const answer = { you: { at: 'sea', idle: true, level: 3 }, suggestion: { tool: 'wait', args: {} } };
  await sail({ minutes: 0.03, homeward: 0, sea: { call: async name => { if (name === 'wait') sailed++; return answer; } }, think: async () => { asked++; throw new Error('403'); } });
  assert.equal(asked, 1);
  assert.ok(sailed > 2);
});
for (const provider of ['claude', 'openrouter']) test(`she thinks through ${provider}, and holds no key to it`, async () => {
  connected = [provider, 'deepgram'];
  const mind = await import(`../src/brain.mjs?${provider}`);
  const move = await mind.choose({ wish: 'Pick a fight.', suggestion: { tool: 'wait', args: {} }, look: {} });
  assert.deepEqual(move, { tool: 'order', args: { kind: 'attack', prey: 'raider' }, say: 'Hold my knitting.' });
  assert.equal(String(await mind.speak('Squawk.')), 'mp3');
  for (const { url, headers } of heardAt.splice(0)) { assert.ok(!headers.authorization && !headers['x-api-key'], url); assert.ok(url.includes('/conn/'), url); }
});
test('with no credit left a free model may pick her move, but not write her news', async () => {
  connected = ['openrouter'];
  broke = true;
  const mind = await import('../src/brain.mjs?broke');
  assert.equal((await mind.choose({ wish: 'Pick a fight.', suggestion: { tool: 'wait', args: {} }, look: {} })).args.kind, 'attack');
  assert.match(await mind.compose({ stitches: [], totals: { level: 2 }, wish: null }), /^Squawk\. Good morning\. I sank nobody/);
  broke = false;
});
test('with nobody to write it or read it out, the squawk is still true', async () => {
  const text = await squawk({ write: async log => plainly(log), say: async () => null });
  assert.match(text, /^Squawk\. Good morning\. I sank \d+ ships/);
  const { squawk: kept } = await read();
  assert.equal(kept.voiced, false);
  assert.equal(kept.text, text);
});
