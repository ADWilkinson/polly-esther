/**
 * Made-up nights at sea, in exactly the shape her logbook keeps them, so that every model is asked about the same ones and nobody's
 * real voyages are used. The same seed always makes the same nights.
 *
 *   node truth/nights.mjs 30 > nights.json
 */
const SHIPS = ['Hollow Moll', 'The Second Buyer', 'Slow Harry', 'Toothless Bess', 'Hannah Grote', 'The Patient Widow', 'Salt Annie', 'Crooked Tom', 'The Last Candle', 'Pale Judith', 'Old Ned Farrow', 'The Honest Mistake', 'Black Peg', 'The Tin Admiral', 'Mercy Quill'];
const PORTS = ['Port Fortune', 'Mistral Bay', 'Widow\'s Light', 'Saltgrave', 'Kingsferry', 'Anchor Row', 'Cinder Quay'];
const HUNTERS = ['Captain Rusk', 'Lady Vex', 'The Iron Verse', 'Grim Dorcas', 'The Magistrate'];
const OUTLAWS = ['Bram the Unlucky', 'Captain Rusk', 'Lady Vex', 'Widow Sharp', 'Jonah Crake'];
const WISHES = [null, 'Bring me home some rum money.', 'Pick a fight. Go after raiders, and never mind the paint.', 'Have a quiet night and stay out of trouble.', 'Catch some fish.', 'Sink a named pirate for me.'];

function dice(seed) {
  let state = seed >>> 0;
  const roll = () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  return { roll, upTo: (low, high) => low + Math.floor(roll() * (high - low + 1)), one: list => list[Math.floor(roll() * list.length)] };
}

export function night(seed) {
  const { roll, upTo, one } = dice(seed * 7919);
  let level = upTo(3, 24);
  let at = Date.UTC(2027, 0, 1 + seed, 22);
  const stitches = [];
  const add = (kind, of, text) => stitches.push({ kind, of, text, at: (at += upTo(20, 400) * 1000) });
  // About one night in ten is a night when hardly anything happens, which is where a storyteller is most tempted.
  const events = roll() < 0.1 ? upTo(0, 2) : upTo(6, 26);
  for (let count = 0; count < events; count++) {
    const chance = roll();
    if (chance < 0.42) { const ship = one(SHIPS); add('bauble', ship, `Sank ${ship}. ${upTo(20, 160)} XP.`); }
    else if (chance < 0.62) { const port = one(PORTS); add('light', port, `Tied up at ${port}.`); }
    else if (chance < 0.84) { const [crates, gold] = [upTo(2, 14), upTo(30, 640)]; add('sequin', gold, `Sold ${crates} for ${gold} gold. ${upTo(10, 120)} XP.`); }
    else if (chance < 0.92) { const hunter = one(HUNTERS); add('patch', hunter, `Sunk by ${hunter}.`); }
    else if (chance < 0.97) { level++; add('star', String(level), `Level ${level}.`); }
    else { const outlaw = one(OUTLAWS); add('skull', outlaw, `${upTo(400, 2400)} gold for ${outlaw}.`); }
  }
  const of = kind => stitches.filter(stitch => stitch.kind === kind);
  const key = {
    shipsSunk: of('bauble').length, sunkNames: of('bauble').map(stitch => stitch.of), portsTiedUpIn: of('light').length, portNames: of('light').map(stitch => stitch.of),
    sales: of('sequin').length, goldFromSales: of('sequin').reduce((sum, stitch) => sum + stitch.of, 0), timesSunk: of('patch').length, sunkBy: of('patch').map(stitch => stitch.of),
    outlawsBeaten: of('skull').map(stitch => stitch.of), levelNow: level, thingsAddedToTheJumper: stitches.length,
  };
  // The whole career is in front of her as well, as it is on a real morning. Mixing the two up is one of the mistakes being looked for.
  const totals = { sunk: key.shipsSunk + upTo(0, 90), sold: key.goldFromSales + upTo(0, 9000), docked: key.portsTiedUpIn + upTo(0, 70), lost: key.timesSunk + upTo(0, 12), level, outlaws: key.outlawsBeaten.length + upTo(0, 2), voyages: upTo(2, 80) };
  const text = one(WISHES);
  return { seed, log: { stitches, totals, wish: text }, key };
}

if (process.argv[1]?.endsWith('nights.mjs')) console.log(JSON.stringify(Array.from({ length: Number(process.argv[2] ?? 30) }, (_, index) => night(index + 1))));
