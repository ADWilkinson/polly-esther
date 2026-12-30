# Polly Esther

An elderly parrot in a hideous Christmas jumper who captains a pirate ship while you sleep.

You tell her what you want by morning. Through the night she sails a real ship in [Broadside](https://broadside.fun/pirate-mmo/?from=polly), a pirate MMO full of other people, and at half past seven she squawks the news at you. **Every real thing that happens to her is knitted onto the jumper**, so it gets worse every night. A bauble is a ship she sank. A patch is where somebody sank her.

Nothing on the jumper is made up. If she has a bad night, that goes on too.

![Polly on her perch, with a day's sailing on the jumper](docs/polly.jpg)

**Meet her:** [polly.broadside.fun](https://polly.broadside.fun). Anybody can whisper a wish and send her out.

Built for [Fly.io Hack-mas 2026](https://fly.io/hackmas).

## How it works

```
22:00 to 07:00, hourly   an automation wakes the Sprite
                         she boards her ship over MCP, sails for ten minutes, and goes back to sleep
07:30                    she writes the morning's squawk and reads it out
any time                 her page shows the jumper, and wakes the Sprite if it was asleep
```

| Part of a Sprite | What Polly does with it |
| --- | --- |
| Sleep and wake | She only costs anything while she is at sea or somebody is looking at her |
| Durable disk | Her logbook, her captain's key and the jumper live in `~/.polly` |
| Automations | The night's voyages and the morning squawk, in London time |
| Connectors | A Claude or OpenRouter connector to think with and a Deepgram connector to talk with. **No API key is on the Sprite** |
| Services | A public front door, and a private one only her owner can open |

She follows the first mate's suggestions, which the game sends with every answer. When you have made a wish she stops at each fork (tied up in port, or lying idle) and decides for herself whether the mate's idea serves it. What she can do with the ship is a [short list](src/brain.mjs): she can sail, trade and fight. She cannot chat, spend real money or give away her key.

With no connectors at all she still sails, and reads out her log in her own plain words.

## How truthful is she?

She has a log, so what she says can be checked. In a first test over 30 nights, small models got about seven claims in ten right and larger ones more than nine in ten. [The results, and how to repeat them](truth/README.md).

## Run your own

You need [flyctl](https://fly.io/docs/flyctl/install/) and a Fly.io account.

```sh
bin/setup.sh <your-org> my-parrot
```

That makes a Sprite with one CPU and a $5 monthly spend limit, installs her, and sets the alarm clock. Then add two connectors in the Fly dashboard, OpenRouter (or Claude) and Deepgram, and allow her Sprite to use them. A night costs a few pence of Claude Haiku. Open the private address it prints to tell her what you want.

On your own machine, with Node 20 or later and nothing to install:

```sh
npm run sail      # one ten-minute voyage
npm run squawk    # the news
npm start         # her page, on http://localhost:8080
npm test
```

## Files

| File | What is in it |
| --- | --- |
| `src/voyage.mjs` | One voyage, and the morning squawk |
| `src/brain.mjs` | The two connectors, who she is, and what she is allowed to do |
| `src/logbook.mjs` | What she keeps, and which events become which stitches |
| `src/mcp.mjs` | A very small MCP client |
| `src/server.mjs` | The two doors |
| `truth/` | How truthful she is: the test, and every line and mark from the first run |
| `door/` | A small Cloudflare Worker that gives her Sprite a nicer address |
| `AGENTS.md` | For whoever changes her next: the rules she lives by, and how to update the live one |
| `public/knit.js` | Polly and her jumper, built from blocks and lit in code. One block is one stitch |
| `public/broadside/` | Lettering and pictures from the game. See the licence note below |

The code is MIT. The pictures in `public/broadside/` are Broadside's own art, copyright Galleon Labs, and are not covered by it. The typefaces there are under the SIL Open Font License. The parrot, the jumper and Broadside are by Andrew Wilkinson at Galleon Labs, built with AI help.
