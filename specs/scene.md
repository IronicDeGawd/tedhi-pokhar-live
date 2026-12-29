# Scene spec: Tedhi Pokhar

The village where every episode of Tedhi Pokhar Live happens. This file covers the place, the people in it, the camera and how the scene changes with the player's choices. The rules of play are in `game-loop.md`; speech and models are in `sarvam-integration.md`.

## Look

- Semi-realistic animated-film look in three.js. Natural proportions, slightly larger heads and eyes, matte skin, real cloth folds.
- Late winter afternoon in eastern Uttar Pradesh: low warm sun, blue-grey sky, haze that thickens with distance.
- Aged limewash, clay tile, brick lane, dust, painted Hindi signs. Strong colours on people and signs, dusty colours on walls.
- Panchayat (the series) is the base for mood, setup and relationships. Names, faces, buildings and plots are original.
- People are ordinary and dignified. No caricature, no costume stereotypes, comedy from timing and situation.
- No political party symbols (lotus, hand, elephant, bicycle, broom).

## Units and axes

Metres. `x` is east, `y` is up, `z` is south. Ground is close to `y = 0`. A person's yaw of 0 faces south; `Math.PI` faces north.

## Places

Positions are the centre of each place, as `(x, z)`. The village is about 160 m across. Its story buildings stand in three groups that are moved as blocks (`src/layout.js`): the bazaar at the chowk, the office 62 m to the north, and the pradhan's street to the south-west.

| Place | Position | Used for |
|---|---|---|
| Chowk | (0, 0) | The crossing in the middle of the village: tea stall, tent house, temple, shops. The brick lane runs north to south through it |
| Road | along z = -47 | The tarred road past the village, with the bus stop at (7.5, -50.6) |
| Player start | (0.75, -52.8), facing north | Nikhil steps off the road in front of the office |
| Pintu's spot | (-0.55, -57.3) | First meeting |
| Panchayat ghar | (-7.0, -68.6) | Office, verandah, notice board. It stands on the village's edge, north of the road, with the water tank at (15.5, -66) |
| Nikhil's room | about (-9.5, -67.6) | West door of the verandah, the open one |
| Handpump | (-3.1, -64.7) | Morning water, the line of pots, chapter 2 |
| School | (13.5, -33), faces west onto the lane | Primary school between the road and the chowk |
| Tea stall | (5.1, -5.6) | Where the village's opinion is heard |
| TV screen | (5.93, -6.36), 1.97 high | Switched off |
| Tea stall marker | (5.0, -2.8) | Stepping in seats the player and Pintu on the blue bench for the talk. They get up here, with Pintu at (3.7, -2.8). The stall's own floor cannot be walked onto |
| Peepal tree and platform | (0.9, -71.9) | Open meetings, beside the office |
| Vegetable cart | (2.6, 3.35) | Phoolchand sells here from 7 to 19. Buyers stand at its west end |
| Courtyard with the chulha | (-8.55, 2.35) | Savitri Devi cooks here at noon. You can cook too |
| The pradhan's house | (-41.3, 42.9) | Shivnath's tiled house in the mohalla, 55 m south-west of the chowk. The wedding is held in its street |
| Mallika's shed | (-45.2, 36.05), open to the east | Her home, beside his house. She is bathed in front of it, at (-42.4, 36.4) |
| Temple | (11, -1), open to the west | Savitri Devi prays here in the afternoon and rings the bell |
| Repair corner | (-2.55, 10.9), against the lane wall | Raju mends a wheel here from 11 |
| Gupta Tent House | (7.9, 7.0) | Rival's shop, chairs |
| Pond | (-66, 28) | Tedhi Pokhar itself, past the last houses on the west. Mallika grazes on its bank. Chapters 3 and 6 |
| Houses | 40, along the lanes | Listed in `world/layout.py` with the lanes, trees and fields |
| Fields | Edges of the map | Mustard, wheat, sugarcane |

## People

| Character | Role | State |
|---|---|---|
| Nikhil, 25 | Player, panchayat secretary | Built, rigged, face works |
| Pintu, 22 | Office assistant. Brings the problems, walks with the player | Built, rigged, face works |
| Shivnath, late 50s | Pradhan's husband | Lives his day in the village. Speaks Hindi lines recorded with Bulbul |
| Gupta ji, 50 | Tent house owner, rival | Lives his day in the village. Speaks Hindi lines recorded with Bulbul |
| Savitri Devi, 50s | Elected pradhan | Lives her day in the village. Speaks Hindi lines recorded with Bulbul |
| Girdhari, 45 | Deputy pradhan, tea stall | Lives his day in the village. Speaks Hindi lines recorded with Bulbul |
| Raju, 30s | Cyclist, carries the milk. Hot-headed, always late | Lives his day in the village, on his cycle. Speaks Hindi lines recorded with Bulbul |
| Phoolchand, 40s | Sells vegetables from the cart, with a rhyme for each kind | Lives his day at the cart. His lines are written, not yet recorded. He has the body made for Lallan, who is switched off |
| Suman, 28 | Handpump mechanic | Comes to the pump after lunch when it coughs or runs dry. Speaks Hindi lines recorded with Bulbul |
| Kiran, 23 | Shivnath's daughter, bride | Seen at her wedding. Speaks Hindi lines recorded with Bulbul |
| The MLA, 50s | Visits before the elections | Seen in chapter 5. Speaks Hindi lines recorded with Bulbul |
| Mallika | Buffalo | Built, rigged. Bath, pond and back home each day. Can also charge |

**The morning after Episode 1.** When the closing card is put away it is the next morning, and you stand west of the crossing. If the chairs were sent back or used for a meeting, Shivnath has been insulted: he scrubs Mallika roughly, she bolts, Raju swerves into the tea stall, and he and Girdhari argue over the glasses. The mess stays until the next day. If the chairs stayed, it is an ordinary morning. This is fixed for now; the village brain will decide it with facts and chance.

The day runs from 6 in the morning to 10 at night, 20 seconds to the hour (`src/folk.js`). It is full daylight until half past 4, then sunset, then night with the tea stall lit (`src/sky.js`). It never rains on the first day, always on the second afternoon, and by chance after that; everyone but Mallika runs for a roof. Until Episode 1 is over it stays daytime.

**The handpump** (`src/water.js`). Savitri Devi pumps every morning and walks home with a full pot on her head. The pump coughs on the second day and is dry from the third: pots stand in a line, and Girdhari and Gupta ji quarrel over whose was first. Suman, the mechanic, crouches at its foot after lunch on those days and says what is wrong with it, but she has no parts. Rain on a dry day brings the water back. Chapter 2 decides what becomes of it: with a new pipe it never fails again, with half a pipe it coughs for good, and otherwise it goes on as above.

**The days after** (`src/events.js`). What you did with the chairs decides the ordinary days. Until the village brain exists, the calendar is fixed, in the story's days:

| Day | You had the chairs moved | You let them stay |
|---|---|---|
| 2 | Two camps gossip about you at the tea stall | Gupta ji leaves his tent poles too |
| 3 | Gupta ji brings a bill. Girdhari speaks up for you | Shivnath signs papers with your pen |
| 4 | Everyone shares pakoras, unless you have written down a complaint | Savitri Devi says no in your name, and the poles go. Then pakoras |
| 5 | The power goes, and Girdhari tells a ghost story by lantern | The same |

The choices of chapters 3 to 6 bring one more event a day or two later, which comes before the ordinary one:

| Day | After | What you see |
|---|---|---|
| 5 | `ep3:girdhari` | Gupta ji collects votes at the tea stall |
| 5 | `ep3:gupta` | Girdhari has run out of tea for you |
| 5 | `ep3:search` | Savitri Devi reads a register without page three. In the evening both sides fill your plate |
| 6 | `ep4:pay` | Gupta ji gives the panchayat no more credit |
| 6 | `ep4:own` | Borrowers in front of the office |
| 5, 6 | `ep4:bill` | Pintu does not tell you what is going on, until the seventh day |
| 7 | `ep5:hide` | The village hears what the MLA was told |
| 7 | `ep5:show` | The committee's report on the hole |
| 7 | `ep5:savitri` | People queue for the pradhan. Shivnath keeps order, until she sends him to the end of the line |
| 8 | `ep6:pond` | Raju pays for his tea with the coin |
| 8 | `ep6:revote` | Gupta ji looks for the one who did not vote for him |
| 8 | `ep6:share` | Two pradhans, two orders about the same road |

**The wedding** (`src/wedding.js`). On the third evening Kiran, Shivnath's daughter, gets married in front of his house. The canopy stands all that day. Which wedding it is depends on where the money went in chapter 2:

| Wedding | When | What you see |
|---|---|---|
| Good | The road was mended, and `peace` is 50 or more | Shivnath dances badly, the others clap. Stop beside him and you dance too, and so does Pintu |
| No water | The road was mended, and `peace` is under 50 | Shivnath and Gupta ji quarrel over empty pots |
| Split | The money was split | Two tables, two sides, eating back to back |
| Mud | The pump was mended | The groom's car is stuck in the lane. Take the empty place behind it, and four seconds of your pushing get it out. Then everyone dances |

Kiran is there at all of them: dancing beside her father, standing between the two who quarrel, or looking down the lane for the car. The groom is not seen.

**Mallika is missing** in chapter 3, from the night of the wedding. Her post is empty and Shivnath waits beside it. Look for her and she is standing in the pond, with a wedding garland on one horn. Write a complaint instead, and she walks home by herself at four.

**The strike** in chapter 4. Pintu stands with folded arms and does not walk with you until he has your answer.

**The MLA's visit** (`src/mla.js`) in chapter 5. Say that all is well, and he climbs out and waves while everyone claps. Show him what is broken, and he climbs out and Raju shows him. Let Savitri Devi speak, and he stays behind his dark windows and talks through the loudspeaker on the roof, until she knocks on the glass and speaks as the pradhan. The car waits and honks when someone stands in its way.

**What comes back from the chairs.** If you sent them away, Shivnath has to rent the same two hundred for the wedding on the third morning, and Gupta ji enjoys it.

**The letter** in chapter 7. Savitri Devi reads out what has been decided about you, from the panchayat's step. There are four versions of that, and a fifth where only Pintu has come: see "Endings" in `game-loop.md`. The transfer needs her signature, and her pen cannot be found, so the game goes on after all of them.

Later days repeat the good ones. Rain and the crash put an event on hold. Pintu tells you when something starts, and people speak once you are near. From day 4 Shivnath has stopped sulking.

**Small animals** (`src/strays.js`). Moti the dog sleeps at the tea stall, chases Raju's cycle, and follows you for a while if you stop beside him. Two goats and three hens wander near home, scatter when walked into, and run for a roof in the rain.

**Work** (`src/acts.js`). Girdhari pours tea between a jug and a glass, Gupta ji counts chairs with a ledger, Raju crouches over a wheel, Phoolchand weighs vegetables, and Savitri Devi pumps, carries water, shops, cooks and prays. They stop working while they speak, except for work that would look odd if it stopped: cooking, sweeping, wading, voting, holding hands, waiting in a line.

**Using things.** You and the villagers sit on the same benches, buy at the same cart and cook on the same chulha. See `interaction.md`. All those places are in `src/spots.js`.

**Movements an event can ask for.** `folk.sendTo(id, [x, z, look at x, look at z], { doing })`, or a row in the villager's day:

| `doing` | What is seen |
|---|---|
| `wade` | Bent over with both hands under the water, feeling the bottom. Now and then something comes up. Made for water up to the knees |
| `fill_hole` | Fetches earth in a basin, tips it out in front, treads it down. The basin comes by itself |
| `vote` | One hand held high, eyes counting the others |
| `hold_hands` | Two people with this `doing`, side by side and looking the same way, 0.7 to 0.9 m apart, take each other's hand |
| `pay` | Counts notes and holds them out. The notes come by themselves |
| `pay_coin` | The same with one coin |
| `queue` | Waits, a hand on the hip, and leans out to see why the line does not move |
| `sell`, `buy`, `cook`, `sweep` | At the cart, the chulha, or with a broom |

On strike, Pintu folds his arms and turns his back. Walk round him and he turns away again.

**Things an event can put out.** `items.show(name, { at: [x, y, z], yaw, write })` and `items.hide(name)`: `halfpipe`, `clock` (stopped), `slips`, `slate` (the "no credit" board) and `busstop`. `write` is a list of lines painted on the slate or the bus stop. `items.garlanded = true` hangs a marigold garland on Mallika's horn.

**What your decisions leave behind** (`src/traces.js`). Holes open or filled, a heap of earth, half a pipe, a chalk ring, slates, the clock, chairs with ballot slips, a bag, a torn letter. The list by choice is in `story.md`, under "What you can see of it". Every position is in `THINGS` in `src/story.js`.

**Into the pond.** Nobody can walk there. Someone sent to a spot named in `INTO` (`src/story.js`) walks to the bank and is then drawn wading in, and comes out again before going anywhere else.

## Body language

Everyone has their own way of moving (`src/manner.js`). `tools/movetest.mjs` checks these rules on the real skeletons.

- Every person has their own gestures for talking, listening and waiting, and their own walk. Two people next to each other never make the same gesture at once.
- In a conversation one talks and the others listen: nod, look away, hold their chin.
- The words choose the first gesture: a count on the fingers for numbers, a shrug for "I don't know", folded hands for a greeting. The same line always gets the same hands.
- Hands never go into the body, never jump, and close round what they hold.
- Feet stay where they are while standing, and do not slide while walking.

Villagers greet you, talk to each other and argue when something happens (`public/village/talk.json`). Pintu presents the problems.

Switched off on 27 December 2026, not deleted: Lallan, the reporter, and the studio anchor. A news channel has no reason to come to a new secretary. His problems reach him through the man who works for him.

Each character supports: stand, walk, sit, look at a point, talk with one hand moving, blink, and six moods (`calm`, `warm`, `worried`, `doubtful`, `surprised`, `annoyed`).

## Player and camera

- Third person, behind Nikhil's right shoulder: 4.2 m back, aimed 1.34 m above his feet. Scroll changes the distance from 1.1 m to 9 m.
- Walk 1.45 m/s, run 2.5 m/s with Shift. WASD or arrows, drag to look. On a phone, left thumb walks and right thumb looks.
- He can step up to 0.36 m. Walls, furniture, the pond and tree trunks block him.
- The camera moves closer when a wall is in the way. On a seat against a wall, such as the office chair, it stays in front of the wall and looks along it.
- `E`, or the round button on a phone, uses the thing in front of you. It never answers a question of the story.

### Fixed shots

| Shot | Camera | Aimed at | Field of view |
|---|---|---|---|
| First conversation | (-2.75, 1.55, 7.35) | (0.1, 1.22, 5.55) | 40 |
| Later conversations, anywhere | From the side, up to 3.3 m from between the two, on the sunny side if it is open, so that faces are lit. Over Nikhil's shoulder where neither side has 2 m | 1.17 m above the ground between them | 40, or 46 over the shoulder |
| Tea stall conversation | (4.2, 1.5, 1.1) | (4.3, 1.2, -2.9) | 40 |
| Village, establishing | (1.35, 1.55, 7.0) | (0.75, 1.9, -3.5) | 47 |

On a phone held upright the conversation shots do not fit both people. There the camera looks over Nikhil's shoulder at Pintu instead.

Cut to the conversation shot when the player is asked for a decision, and back to the follow camera afterwards.

## Pintu's behaviour

| When | What he does |
|---|---|
| Before they have met, under 6 m | Turns to face the player, who cannot come closer than 0.95 m |
| Player steps into his marker at (0.62, -55.47) | Introduces himself, explains the problem, asks, and waits |
| After the first answer | Walks beside the player, 0.95 m to the nearer side |
| Something is in the way | Follows the player's own footsteps until he can come alongside |
| Player stops | Stops and turns to the player |
| Player sits down | Takes the second place if the seat has one and it is free. Otherwise stands near |
| He is on strike | Stands with folded arms and his back to the player |
| Stuck for 2 s, or 14 m away | Turns up a few steps behind the player |

He never blocks the player's way. `tools/paltest.mjs` checks this on the real map.

## Scene changes in Episode 1

The 200 chairs are 20 stacks of 10, drawn as instances in red and blue. The scene holds one of four layouts:

| Layout | Where the chairs are | When |
|---|---|---|
| `blocked` | Filling Nikhil's room and the west end of the verandah | Start of the episode |
| `returned` | Under the canopy of Gupta Tent House | Player sends them back |
| `slept` | Still on the verandah, with a charpai squeezed in at the west end | Player says nothing |
| `meeting` | In rows south of the peepal platform, facing it | Player calls an open meeting |

The change happens off screen, while the player walks to the tea stall. It stays for later episodes.

## The TV (switched off)

The set stays on the shelf with a dark screen. To bring the news back, set `NEWS` in `src/game.js` and restore the screen in `src/world.js`. It worked like this:

- Tube set on the tea stall shelf, 4:3 picture, 860 x 670.
- Fixed parts: channel name कसम से न्यूज़ at top left, लाइव at top right, yellow headline bar, blue ticker.
- Changing parts: headline, ticker line and background picture, set by the episode result.
- The screen also shows the last bulletin whenever the player walks past.

## Quality

| Setting | For | Differences |
|---|---|---|
| `?q=2` | Computers (the default) | Starts at picture level 2 |
| `?q=1` | Phones (the default) | Starts at picture level 1 |
| `?q=0` | Weak devices | Starts at level 1, with fewer leaves and crops and smaller shadows |

There are five picture levels, 0 to 4: 0.85, 1, 1.25, 1.5 and 2 pixels per screen point. The game picks one while it loads and changes it if frames come late. Level 0 also turns contact shading off.

What keeps it fast, measured on a MacBook Air M2 at 1470 x 840, where a frame went from about 100 ms to about 16 ms at level 2 (17 to 19 ms while walking, turning or beside the pond, timed with the processor and graphics card taking turns, which is slower than real play):

- Contact shading is worked out at half size. It was half of the frame.
- Fewer pixels per screen point, and edges smoothed once (SMAA) instead of twice.
- The village's shadows are drawn once and kept. Only people's shadows are renewed. Anything new that moves in the village must call `stage.still()`, or be added to `stage.people()`.
- The pond's reflection is renewed only when it would look different.
- The weathering pattern on walls and ground is read from a small 3D texture instead of being worked out for every pixel.

Sky light and bounced sunlight are baked. The sun's own shadows are live.

Models and textures together are about 12 MB.

## Known gaps

- Frame rate has not been measured on a phone.
- Nikhil's texture cleanup was interrupted. Rebuild his model with `tools/prep_char.py` and check his pullover and zip before release.
- Interiors are dark boxes behind the doors. Nikhil's room needs a real interior only if a scene happens inside it.
