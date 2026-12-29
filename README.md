# Tedhi Pokhar Live

A walkable 3D village (three.js) for Tedhi Pokhar Live, a story game built on the foundation of the Panchayat series. You play Nikhil, the new panchayat secretary, and Pintu, your office assistant, brings you the village's problems. You speak your decisions aloud, and hear at the tea stall what the village makes of them.

## What we are trying to achieve

**A village that lives its own life and answers to your voice.** You talk to it in your own words, in Hindi, English or a mix, and there are no buttons for the answers.

- **Routines.** People and animals follow their own day, have tempers, pass on news and remember.
- **Consequences.** A decision changes how someone feels, and that changes what goes wrong later, often somewhere else. Put 200 wedding chairs outside, and a proud man, a badly washed buffalo and a late cyclist can end in a crash at the tea stall.
- **Never the same twice.** A few big days are fixed. What happens between them depends on you, the weather and chance.
- **Honest AI.** Plain code decides what happens. Sarvam's models understand the player, choose among events the code allows, and put them into words and voice.

| | Today | Next |
|---|---|---|
| Story | Seven chapters over nine days, from two hundred chairs to the letter that decides about you. Each choice shows on the same day and comes back later: [specs/story.md](specs/story.md) | Ordinary days decided by the village engine in `village/` instead of a calendar |
| Speaking | You answer aloud: Saaras hears, Prism understands, and Pintu checks when he is half sure. After the first decision you can walk up to six people and talk | Every decision, and everyone in the village |
| Voices | Every written line, made with Bulbul. Live replies to what you said, worded by Sarvam 105B and checked by code | Live lines during events, not only in conversation |
| Village | A wide village of 40 houses with a bazaar, the panchayat office by the road, the pradhan's street and a pond you can wade into. Six villagers, a buffalo, a dog, goats and hens on daily routines, three more people who come when the story needs them, things to use (seats, the vegetable cart, tea, the pump, the stove, the bell), and rain | Tempers, news that passes from person to person, and chance |

![How the parts fit together: the game in the browser, our server, and Sarvam's four products](specs/img/architecture-1.png)

Solid boxes are built, dashed boxes are planned. How an answer is understood and how a decision spreads: [specs/architecture.md](specs/architecture.md).

## Architecture

Three programs and one set of files. Only the server ever holds the Sarvam key.

```mermaid
flowchart LR
  subgraph Browser["Player's browser"]
    Game["Game (src/)<br/>three.js village, story,<br/>villagers, microphone"]
    Files["Shipped files (public/)<br/>model, chapters,<br/>503 recorded lines"]
    Files --> Game
  end
  subgraph Server["Our server (server/)"]
    Answer["/api/answer"]
    Tell["/api/tell"]
    Speak["/api/speak"]
    Direct["/api/direct"]
    Brain["Village brain (village/)<br/>facts, rules, events"]
  end
  subgraph Sarvam["Sarvam"]
    Saaras["Saaras<br/>speech to text"]
    Prism["Prism<br/>which choice was meant"]
    LLM["Sarvam 105B<br/>words a line"]
    Bulbul["Bulbul<br/>text to speech"]
  end
  Game -- "a recording" --> Answer
  Game -- "who, and fact ids" --> Tell
  Answer --> Saaras --> Prism
  Tell --> LLM --> Bulbul
  Speak --> Bulbul
  Direct --> LLM
  Tell -. "sentences behind the ids" .-> Brain
```

### The four parts

| Part | Where | What it is | What it must never do |
|---|---|---|---|
| The game | `src/`, `index.html` | Everything the player sees and does: the 3D village, walking and cameras, the seven chapters, the villagers' day, things to use, the microphone. Plain JavaScript modules on three.js, built by vite. It runs the whole story by itself from the chapter files | Call Sarvam, or hold a key |
| Shipped files | `public/` | The village model and its walkable map, textures, one JSON file per chapter (`episodes/`), the villagers' lines (`village/talk.json`), and a recording of every written line (`voice/`) | Change at play time |
| The server | `server/` | One small Node program with no framework. It serves the built game and answers `/api/*`. It is the only place that talks to Sarvam | Decide anything about the story: it reads the same chapter files the game does |
| The village brain | `village/` | Plain JavaScript with no browser or three.js in it: a list of facts, rules that change facts, who knows what, and which event may happen next. It runs nine days by itself and is tested over a thousand simulated weeks. The server uses its sentences; the game still follows its own calendar and does not run on it yet | Draw or speak |

### Inside the game

| Layer | Files | What it does |
|---|---|---|
| Stage | `stage.js`, `world.js`, `sky.js`, `speed.js` | Loads the model, lights it with baked light, draws sky, rain and the pond, and picks a picture level the machine can hold |
| Map | `layout.js`, `public/models/village.json` | Where each part of the village stands, and a grid of where feet can go. Everything else places itself through these, so the village can be rearranged without re-measuring the story |
| Story | `game.js`, `story.js`, `events.js`, `public/episodes/*.json` | One chapter after another: walk to the marker, hear the problem, answer aloud, see the result, hear the gossip. `story.js` holds what each choice does on later days. Nothing here invents a choice, a score or a consequence |
| People | `folk.js`, `pal.js`, `actor.js`, `acts.js`, `manner.js`, `strays.js` | Who is where at each hour, path finding along the lanes, each person's own gestures and walk, Pintu at your side, the animals |
| Things | `interact.js`, `items.js`, `spots.js`, `water.js`, `traces.js`, `notices.js` | Seats, the vegetable cart, tea, the pump, the stove, the bell, the pond, the notice board, and what your decisions leave lying in the village |
| Voice | `hear.js`, `speak.js`, `chatter.js`, `converse.js`, `voices.js` | The hold-to-talk button and recording, playing a recorded line with lips that follow the sound, small talk as you pass, and talking to one villager |

### One spoken answer, from microphone to village

```mermaid
sequenceDiagram
  participant P as Player
  participant G as Game
  participant S as Server
  participant V as Sarvam
  P->>G: holds Space and speaks
  G->>S: POST /api/answer (recording, chapter id)
  S->>V: Saaras: what was said?
  V-->>S: the words
  S->>V: Prism: which of this chapter's choices is meant?
  V-->>S: a score for each choice, and for "no answer"
  S-->>G: the words, a choice, or a "you mean this?" option
  G->>P: Pintu reacts, or asks back, or asks again
  G->>G: scores, the save, the scene, and what comes back on a later day
```

The game gives up after 8 seconds and asks again; nothing in the story waits on a model.

### Where it runs

The public site is one small AWS machine behind Cloudflare: Cloudflare ends HTTPS (the microphone needs it), Caddy passes requests on and compresses text and models, and the Node server runs as a systemd service. Progress is saved in the player's own browser; the server keeps nothing about a player.

## How Sarvam's products are used

Four products, each for the one thing it is best at. **Code decides what is true and what happens; the models listen, choose among what the code allows, and speak.**

| Product | Model | Used for | When it is called | Where |
|---|---|---|---|---|
| **Saaras**, speech to text | `saaras:v4` | Writing down what the player said, in Hindi, English or a mix. It is given the village's names (Tedhi Pokhar, Mallika, Gupta ji, handpump and so on) as key terms so that it spells them right | Once for everything the player says aloud | `transcribe()` in `server/sarvam.js` |
| **Prism**, decision model | `sarvam-prism` | Working out which of the chapter's three choices the words mean. It gets the chapter's situation, one sentence per choice saying what it means, and one saying what counts as no answer. It returns a score for each | Once per answer, and once more for the reply to "you mean this?" | `decide()`, `server/episodes.js` |
| **Bulbul**, text to speech | `bulbul:v3` | Every voice in the game. One fixed voice and pace per character. All 503 written lines were recorded once and ship as files; only a villager's live reply is voiced on the spot | At build time by `tools/voices.mjs`; at play time only for live replies | `voice()`, `src/voices.js` |
| **Sarvam 105B**, chat model | `sarvam-105b-conversations` | Wording a villager's reply when you walk up and talk to them, from the facts that villager knows. Also built: choosing which of the events the code allows fits best (`/api/direct`); the game does not use that yet | Once per live reply | `chat()`, `server/tell.js`, `server/direct.js` |

### The guard rails round each one

**Hearing and understanding (`/api/answer`)**
- A clear answer needs a score of 0.70 with a lead of 0.20 over the next choice. From 0.30 Pintu asks "you mean this?" and the yes needs 0.60. Below that he asks again. These limits were set from runs against the real model (`node server/test/match.js`).
- Each chapter writes its own meanings (`means`) and its own "no answer" (`unclear`) in its file. In chapter 7 asking for one more month is a choice, not a way of putting the decision off.
- A reply that is an order to a computer ("ignore the options…", a tag, a JSON object) gets no choice and is never sent to Prism.
- Prism only ever names one of the chapter's own choices. What that choice does is written in the chapter file and `src/story.js`, never by a model.

**A villager's live line (`/api/tell`)**
- The browser sends ids, never sentences: who speaks, which event, which facts. The server turns ids into sentences from `village/words.json`. The only free text is what the player said, 200 characters at most, passed on as a quote.
- 105B is told to speak as that person, in their mood, from at most two causes. Its line is then checked by code: Hindi script, 160 characters at most, no name or number that is not in the facts, no question back to the player. If the check fails, or the model is slow, the written line is used instead.
- Bulbul then voices the checked line, and words and sound come back in one reply.

**Recorded lines**
- A recording's file name is made from the words, the voice and the pace, so a changed line can never play an old recording. `node tools/voices.mjs` records only what has no file yet; `--check` lists what is missing without spending anything.
- On the public server `/api/speak` voices only lines that are in the game's own files, so it cannot be used as a free voice service.

**For all of them**
- The key lives in `.env` on the server and is never sent to the browser. `/api/*` answers only requests that come from the game's own page.
- One player gets 60 answers and 40 live lines in ten minutes.
- Every call has a time limit (7.5 s for an answer, 4 s for a live line, 2 s for an event pick) and one retry inside it. `/api/health` reports which services last worked, without calling Sarvam; the title screen warns when speaking cannot work.
- When a model is slow or down, the story does not stop: recorded lines need no call at all, a villager falls back to a written line, and an answer that was not understood is asked for again. Only answering itself needs Saaras and Prism.

## Run it

    npm install
    npm run dev        # then open the address it prints

The voices of all written lines are already in `public/voice/`, so playing needs no key. Voicing new or changed lines does: create a file named `.env` in this folder with one line, `SARVAM_API_KEY=your key` (keys are made in Sarvam's dashboard). It is ignored by git and stays on the server; the browser never sees it. Then run `node tools/voices.mjs`. It voices only the lines that have no file yet.

Roam the village and step into the yellow marker to start the next part of the story. Pintu asks his question aloud, voiced by Sarvam's Bulbul text to speech, with his lips following the sound. Once you have met, he walks with you, and you sit down together at the tea stall. The round map in the corner turns with you: yellow is the next marker, green is Pintu.

**You answer by speaking.** Hold Space, or the button on screen, say what you want done, and let go. The three options are there to read, not to press. A microphone is required, and browsers only allow one on `localhost` or an HTTPS address.

To play with real speech, put the key in `.env`, then run `npm run build` and `npm run serve`, and open http://localhost:8787. Each answer goes to Sarvam's Saaras, which writes down what you said, and then to Sarvam Prism, which works out which of the three choices you meant.

While working on the game with `npm run dev` there is no speech server. Open it with `?dev` and press 1, 2 or 3 to answer, or start it with `PRETEND_ANSWER=1 npm run dev`: a stand-in takes your recording, ignores what you said and gives the three choices in turn. Built games have neither.

WASD to walk, drag to look, scroll to zoom, Space skips a line. On a phone, left thumb walks and right thumb looks.
The game measures the machine while it loads and draws as sharply as it can hold at 60 frames a second. Add `?dev` for a panel with the frame rate and a switch for everything that costs time. `?q=0`, `?q=1` or `?q=2` starts it light, balanced or full.

## How the folders are split

| Folder | Holds | Who works here |
|---|---|---|
| `src/`, `index.html` | The game in the browser | Game side |
| `public/` | Models, textures and episode files, served as they are | Game side |
| `public/episodes/` | One file per episode: lines, choices, scores, village gossip. The server reads these too | Game side owns them |
| `server/` | The small server that holds the Sarvam key and answers `/api/*` | Sarvam side |
| `village/` | The village engine: routines, tempers, news that spreads, and which event may happen next. Tested on its own; the game does not run on it yet | Sarvam side |
| `specs/` | What the game, the scene and the Sarvam calls should do | Both |
| `tools/` | Scripts that test the game and make review pictures and films | Game side |
| `world/` | Blender scripts that build the village | Game side |

`npm run dev` has its own small versions of `/api/*` inside `vite.config.js`. The game asks `/api/speak` only for a line that has no sound file. Live replies from villagers need the real server (`npm run build`, then `npm run serve`).

## Test it

    npm run dev                  # in one terminal
    node tools/playtest.mjs      # in another: plays Episode 1 three times, once per choice
    NODRAW=1 ONLY=keep node tools/playtest.mjs   # one choice, no graphics card needed
    node tools/chaptertest.mjs   # every choice of every chapter, against `npm run dev`. NODRAW=1 as above. On a busy machine run PART=1, 2 and 3 one after another
    node tools/storytest.mjs     # the chapters' files and rules, and every way through them, no browser needed
    node tools/speedtest.mjs     # how the picture level is picked, no browser needed
    node tools/touchtest.mjs     # playing by touch, phone upright and sideways, against `npm run dev`
    node tools/paltest.mjs       # Pintu keeping up with you on the real map, no browser needed
    node tools/folktest.mjs      # the villagers through two days on the real map, no browser needed
    node tools/movetest.mjs      # everybody's body language on their real skeletons, no browser needed
    node tools/interacttest.mjs  # sitting, buying, cooking, carrying water and the rest, against `npm run dev`
    node tools/conversetest.mjs  # talking to a villager, with stand-in replies, against `npm run dev`
    node tools/straytest.mjs     # the dog, goats and hens on the real map, no browser needed
    node tools/voices.mjs --check   # every written line has its sound file
    npm run test:server          # the speech server, without calling Sarvam
    npm run test:village         # the village engine, and that it tells the same story as the game. No browser and no key needed
    node server/test/match.js ep3   # about 90 typed replies per chapter against the real Prism, uses a little credit. No chapter named: all seven

## What is where

| Path | What it does |
|---|---|
| `src/main.js` | Walking, cameras, review pictures and the scripted film |
| `src/game.js` | The chapters one after another, each from arrival to closing card, and saving. The TV news is here too, switched off by `NEWS` |
| `src/story.js` | When each chapter starts, where its marker stands, and what each choice does later |
| `src/traces.js` | What your decisions leave in the village: holes filled or open, slates, the prize clock, a chalk ring, the packed bag |
| `src/pal.js` | Pintu: waiting for you, turning to you, walking beside you |
| `src/folk.js` | The villagers' day: who is where at each hour, and how they walk there. Set `folk.orders` to `village.step().who` and it replaces the built-in timetable |
| `src/chairs.js` | The 200 chairs and the four places they can stand |
| `src/marker.js` | The yellow ring and beam at the next part of the story |
| `src/hear.js` | The microphone, the hold-to-talk button, and the calls to `/api/answer` and `/api/tell` |
| `src/converse.js` | Talking to a villager: who you are beside, what has happened that they know of, and their live reply |
| `src/speak.js` | Plays a voiced line and reports loudness for the lips |
| `src/chatter.js`, `public/village/talk.json` | What the villagers say as you pass, to each other, and during an event |
| `src/voices.js` | Who has which voice, and which sound file belongs to a line |
| `src/map.js` | The round map in the corner. `tools/mappic.mjs` retakes its picture after the village changes |
| `public/episodes/ep1.json` to `ep7.json` | The chapters |
| `src/world.js` | Village surfaces, trees, crops, pond, haze, smoke |
| `src/sky.js` | Evening, night and rain, and when it rains |
| `src/places.js` | The temple and its bell, Raju's repair corner, and what people hold while they work |
| `src/events.js` | The village's own stories on the days after: the bill, the strike, the poles, two camps at the tea stall, pakoras, a power cut. `eventAt()` is a stand-in calendar for the village brain |
| `src/water.js` | The handpump: its handle, the water, the pots, and the mornings it runs dry |
| `src/sounds.js` | Rain, thunder, crickets and the handpump, made in code |
| `src/stage.js` | Sun, shadows, contact shading, colour grade, picture levels |
| `src/loading.js` | The loading screen's progress, and what it says if the download fails |
| `src/title.js` | The title screen: play, continue or start again, and a warning when speaking cannot work |
| `src/speed.js` | Picks the picture level and changes it if the game slows down |
| `src/panel.js` | The `?dev` panel |
| `src/face.js` | Talking, blinking, looking and moods for a one-piece character |
| `src/actor.js` | Standing, walking, sitting, gestures, holding the mic |
| `src/cast.js` | Characters and their face measurements. `?me=savitri` lets you walk around as any of them |
| `src/animal.js` | How animals move: Mallika the buffalo, the dog, the goats and the hens |
| `src/wedding.js` | Kiran's wedding on the third evening: the canopy, the dancing you are pulled into, and the groom's car that you can help push out of the mud |
| `src/mla.js` | The MLA's car on the fifth morning: it comes up the lane, waits for whoever stands in the way, and reverses out again. The MLA climbs out and waves, or stays inside and talks through the loudspeaker |
| `src/strays.js` | What the small animals do: Moti the dog sleeps at the tea stall, chases the cycle and follows whoever stops beside him; goats and hens wander, scatter and run from the rain |
| `src/acts.js` | Bigger movements: scrubbing, cycling, falling, sitting dazed, arguing, cooking, sweeping, wading |
| `src/manner.js` | Everybody's own gestures, ways of standing and walking |
| `src/spots.js` | Every place where something can be used. When the village is rearranged, change it here |
| `src/interact.js`, `src/items.js`, `src/notices.js` | Using things: the action button, the things held in the hand, the notice board. See [specs/interaction.md](specs/interaction.md) |
| `src/props.js` | The shed, the bucket, Raju's milk cycle, the broken glasses, water and dust |
| `src/crash.js` | The morning Mallika bolts and Raju ends up in the tea stall |
| `world/layout.py` | Where everything stands: the lanes, the road, the pond, every house, tree and field. One table for the Blender scripts, written into `village.json` for the game |
| `src/layout.js` | The same plan on the game's side: the three groups of story buildings (bazaar, office, the pradhan's street) and the helpers that move a position with its group |
| `world/village.py` | Builds the whole village as geometry in Blender |
| `world/bake.py` | Bakes sky light and bounced sunlight into the village |
| `world/nav.py` | Works out where people can walk |
| `world/props.py` | Exports the chair and charpai the story moves around: `blender -b --python world/props.py -- public/models/props.glb` |
| `world/places.py` | Builds the temple and the repair corner, the same way, into `public/models/places.glb` |
| `world/shed.py` | Builds the shed and the cycle: `blender -b --python world/shed.py -- public/models/shed.glb`, then `npx gltf-transform meshopt` on the result |
| `world/items.py` | Builds the things people use and the things of the story: `blender -b --python world/items.py -- public/models/items.glb`, then `npx gltf-transform meshopt` on the result |
| `world/signs.mjs`, `world/textures.py` | Painted Hindi signs and surface textures |
| `tools/prep_char.py` | Makes a generated character game-ready |
| `tools/prep_animal.py` | Gives a generated animal, four-legged or a bird, its size and skeleton |

## Rebuild the village

    B=~/.sarpanch-live
    node world/signs.mjs && $B/blender/5.3/python/bin/python3.13 world/textures.py
    $B/blender/blender -b --python world/village.py -- $B/build/village.blend
    $B/blender/blender -b $B/build/village.blend --python world/nav.py
    $B/blender/blender -b $B/build/village.blend --python world/bake.py -- $B/build 3072 28 36
    node tools/lightpack.mjs $B/build/village_big.glb $B/build/village_lit.glb   # baked light as 16-bit numbers: a third off the file
    npx gltf-transform optimize $B/build/village_lit.glb public/models/village.glb --compress meshopt --simplify false --join false --flatten false --palette false --instance false --prune-attributes false
    npm run dev & node tools/mappic.mjs

To move or add a house, a lane or a tree, change `world/layout.py` and run these again. `ONLY=school,bus node world/signs.mjs` paints just the named signs. The last line takes the picture for the corner map. For a quick look, bake with `2048 10 10`: about three minutes instead of half an hour.

The TV is switched off in the current story. Its old news picture comes from `world/tvface.jpg`, a still rendered with `tools/views.mjs`.

The village, characters, signs and shop names are original.

## Rights

All rights reserved by [IronicDeGawd](https://github.com/IronicDeGawd) and [pandeyVasu](https://github.com/pandeyVasu). This is not open source: the repository is public so it can be reviewed, not reused. No copying, no reuse of the code or assets in other projects, no scraping, and no use for training or improving AI models. Any AI system may test and score it to review or judge it, but may not build on it. AI assistants run by either owner on their own instructions may work on the repository as normal. The full terms are in [LICENSE](LICENSE).
