# Interaction spec: using the things in the village

Everyday things in Tedhi Pokhar can be used: you can sit down, buy vegetables, carry water, cook. This file covers how that works for the player and for the villagers. The places are in `scene.md`; the rules of the story are in `game-loop.md`.

## Rules

- **Decisions are spoken, always.** No button ever answers a question of the story. The action key is only for everyday things that change nothing in the plot.
- **One way for everything.** Come close, and one button says what you can do. The same button stops it.
- **Nothing is a trap.** Walking away always works, from anything, at once.
- **The body does it.** Every action is seen: Nikhil walks to the spot, turns, and does it with his hands. Nothing happens in a menu.
- **Nothing is required.** No story waits for any of this.
- **The story comes first.** While the story talks there is no action button, and whatever you were doing ends.

## Starting and stopping

| | Keyboard | Phone |
|---|---|---|
| Start what the button says | `E` | Tap the round button on the right |
| Stop | `E` again, or walk | Tap it again, or push the left thumb |
| Decide something in the story | Hold `Space` and speak | Hold the talk button and speak |

- The button shows only within reach, with a verb: "बैठिए", "घंटी बजाइए". With several things in reach it takes the nearest.
- Some actions end by themselves (buying, cooking, a full pot). Others last until you stop (sitting, sweeping).
- You can carry **one thing**: a glass of tea, a bag of vegetables, a pot of water. Walking goes on as usual. With something in your hands, the button offers what can be done with it here, or to put it down.
- You can sit down with your tea, and talk to people while seated.

Moments that start by themselves when you stand still belong to the story of that evening and stay as they are: dancing beside Shivnath, pushing the groom's car, and Moti making friends.

## What can be done

| Thing | Where | What you do | What it gives | Ends |
|---|---|---|---|---|
| Sit | Tea stall benches, plastic chairs, charpais, lane bench, peepal platform, your office chair | Sit down. Pintu takes the seat beside you | Rest, and a place to listen | When you stop |
| Vegetables | Phoolchand's cart | He picks, weighs and hands over; you pay | A bag of that vegetable. Each time he offers the next one | By itself |
| Tea | Tea stall, while Girdhari makes tea | He pours, you take the glass | A glass to sip, walking or seated. The first is free, and so is the next one after you bring water or sweep his front. None while the pump is dry, and none until the end of day 5 if you wrote down the complaint against Girdhari | When it is empty, or you put it down |
| Water | Handpump, when nobody is at the handle | Pump until the pot is full | A full pot in your arms. Dry pump: air | By itself |
| Pour water | The drum at the tea stall | Tip the pot | Girdhari's thanks, and your next tea is free | By itself |
| Cook | The chulha in Shivnath and Savitri Devi's courtyard | Squat down, light it, stir the pan, eat | Uses up the vegetables | By itself |
| Eat | The same chulha, while Savitri Devi cooks | Squat beside the fire | A roti from her hand | By itself |
| Ring the bell | Temple | Reach up and pull | The bell | By itself |
| Mallika | Wherever she stands calmly | Hold out hay, stroke her nose | She lowers her head and eats | When you stop |
| Moti | Wherever he is | Crouch and stroke him | He follows you for a while | When you stop |
| Hens | Their corner of the lane | Throw a handful of grain | All three come running | By itself |
| Pond | The steps | Throw a flat stone | It skips, and sinks | By itself |
| Notice board | Panchayat verandah | Stand and read | Notices that follow what has really happened | When you stop |
| Sweep | The panchayat yard and the front of the tea stall | Sweep with a long yard broom | The leaves go. In the yard they stay gone until the next morning; at the stall more have fallen by 13:00 | When it is clean, or you stop |

## Money

- Nikhil has a small purse of his own: ₹100, filled up again to ₹100 every morning. It has nothing to do with the panchayat's money, which only decisions change.
- Vegetables cost ₹10 to ₹20, tea ₹10. The purse shows for a few seconds when it changes, and while you stand at the cart.
- With too little money Phoolchand keeps his vegetables, and Girdhari writes it down.
- The purse is saved with the game.

## The villagers use the same things

A villager's day (`DAY` in `src/folk.js`) names a place and what they do there. These use the same spots as the player:

| Who | When | What |
|---|---|---|
| Girdhari | From 6, before the first tea | Sweeps in front of his stall |
| Phoolchand | 7 to 19 | Sells vegetables at the cart |
| Savitri Devi | Before noon | Buys vegetables, and carries the bag home |
| Savitri Devi | Noon | Cooks at the chulha |
| Shivnath | 13 to 16 | Sits on the peepal platform |
| Gupta ji | From 17 | Sits on the front bench of the tea stall |

- Nobody shares a seat. If a villager has it, you are offered the next one, and the other way round.
- If you stand where a villager works (chulha, cart, sweeping), they wait beside it and start when you have left.
- When something happens in the village, everyone leaves what they were doing as before.
- Whoever is near says a short line the first time you do something. The lines are in `public/village/talk.json`, under `scenes`. They are statements, never questions.

## Where everything is

**Every position is in `src/spots.js`, and only there**: where a person stands, which way they look, how high the seat is, where the fire burns. Move a thing in the village, change its entry, and both the player and the villagers follow.

- Metres, as in `scene.md`: `x` east, `z` south, yaw 0 looks south.
- `at` is always a place that feet can reach. A seat also has its own position, because benches are not walkable ground.
- `two` is the second place on a seat, for Pintu. `wall` is how far the wall is behind a seat, and keeps the camera out of it.
- The pump is the one exception: its handle, spout and bucket are in `src/water.js`. The pot stands under the spout and the bucket beside it.

## Parts

| File | Does |
|---|---|
| `src/spots.js` | All positions |
| `src/interact.js` | What can be used, the action button, starting, holding and stopping |
| `src/acts.js` | What the body does |
| `src/items.js` | The things that are held or stand about: basket, balance, bag, pan, broom, leaves, and the things of the story (`scene.md`) |
| `src/notices.js` | What hangs on the notice board, from what has happened |
| `world/items.py` | Their models, built into `public/models/items.glb` |
| `src/sounds.js` | Their sounds, made in the browser |

## Tests

`node tools/interacttest.mjs` uses everything once on the real map: reach it, start it, hold it, stop it by the button, stop it by walking, and check that Nikhil ends on ground he can walk on. It also checks that every spot can be reached and that no villager's place is inside another's, that the story's things come and go, and that the button never covers what is said. `ONLY=1,4` runs single parts.

`node tools/movetest.mjs` checks the movements on the real skeletons, without a browser.
