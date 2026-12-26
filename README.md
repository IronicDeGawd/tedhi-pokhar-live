# Tedhi Pokhar Live

A walkable 3D village (three.js) for Tedhi Pokhar Live, a story game built on the foundation of the Panchayat series. You play Nikhil, the new panchayat secretary, speak your decisions aloud, and the TV at the tea stall reports what they caused.

## Run it

    npm install
    npm run dev        # then open the address it prints

For voices, create a file named `.env` in this folder with one line, `SARVAM_API_KEY=your key` (keys are made in Sarvam's dashboard). It is ignored by git and stays on the server; the browser never sees it. Without it the game still runs, with subtitles only.

Walk up to Lallan and he asks his question aloud, voiced by Sarvam's Bulbul text to speech, with his lips following the sound.

WASD to walk, drag to look, scroll to zoom, T to make Lallan talk. On a phone, left thumb walks and right thumb looks.
Add `?q=0`, `?q=1` or `?q=2` to the address for light, balanced or full quality.

## What is where

| Path | What it does |
|---|---|
| `src/main.js` | Walking, camera, review pictures and the scripted film |
| `src/world.js` | Village surfaces, trees, crops, pond, haze, smoke |
| `src/stage.js` | Sun, shadows, contact shading, colour grade |
| `src/face.js` | Talking, blinking, looking and moods for a one-piece character |
| `src/actor.js` | Standing, walking, gestures, holding the mic |
| `src/cast.js` | Characters and their face measurements |
| `world/village.py` | Builds the whole village as geometry in Blender |
| `world/bake.py` | Bakes sky light and bounced sunlight into the village |
| `world/nav.py` | Works out where people can walk |
| `world/signs.mjs`, `world/textures.py` | Painted Hindi signs and surface textures |
| `tools/prep_char.py` | Makes a generated character game-ready |

## Rebuild the village

    B=~/.sarpanch-live
    node world/signs.mjs && $B/blender/5.3/python/bin/python3.13 world/textures.py
    $B/blender/blender -b --python world/village.py -- $B/build/village.blend
    $B/blender/blender -b $B/build/village.blend --python world/nav.py
    $B/blender/blender -b $B/build/village.blend --python world/bake.py -- $B/build 2048 28 36
    npx gltf-transform optimize $B/build/village_big.glb public/models/village.glb --compress meshopt --simplify false --join false --flatten false --palette false --instance false --prune-attributes false

The TV picture comes from `world/tvface.jpg`, a still of Lallan rendered with `tools/views.mjs`.

The village, characters, signs and shop names are original.
