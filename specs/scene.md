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

Positions are the centre of each place, as `(x, z)`.

| Place | Position | Used for |
|---|---|---|
| Crossing | (0, 0) | Middle of the village, brick lane runs north to south |
| Player start | (0.75, 9.2), facing north | Nikhil walks in from the south |
| Lallan's spot | (-0.55, 4.7) | First meeting |
| Panchayat ghar | (-7.0, -6.6) | Office, verandah, notice board |
| Nikhil's room | about (-9.5, -5.6) | West door of the verandah, the open one |
| Handpump | (-3.1, -2.7) | Episode 2 |
| Tea stall | (5.1, -5.6) | Evening meeting place, news TV |
| TV screen | (5.93, -6.36), 1.97 high | Every bulletin |
| Bulletin marker | (5.0, -2.8) | Where the player stands to watch. The stall's own floor cannot be walked onto |
| Peepal tree and platform | (0.9, -9.9) | Open meetings |
| Vegetable cart | (2.6, 3.35) | Dressing |
| Tiled house | (-7.3, 6.9) | Neighbour |
| Gupta Tent House | (7.9, 7.0) | Rival's shop, chairs |
| Pond | (-17.5, -9.0) | Episodes 3 and 5 |
| Fields | Edges of the map | Mustard, wheat, sugarcane |

## People

| Character | Role | State |
|---|---|---|
| Nikhil, 25 | Player, panchayat secretary | Built, rigged, face works |
| Lallan, 24 | Reporter, Kasam Se News | Built, rigged, face and mic work |
| Pintu, 22 | Office assistant | Needed for Episode 1 |
| Shivnath, late 50s | Pradhan's husband | Needed for Episode 1 |
| Gupta ji, 50 | Tent house owner, rival | Needed for Episode 1 |
| Savitri Devi, 50s | Elected pradhan | Needed from Episode 4 |
| Girdhari, 45 | Deputy pradhan, tea stall | Needed from Episode 3 |
| Suman, 28 | Handpump mechanic | Needed from Episode 2 |
| Kiran, 23 | Shivnath's daughter, bride | Needed from Episode 2 |
| Studio anchor, 30s | On the TV only | A still or short loop is enough |
| Mallika | Buffalo | Needed from Episode 3 |

Until the Episode 1 cast is built, Lallan presents the problem and speaks about the others.

Each character supports: stand, walk, look at a point, talk with one hand moving, blink, and six moods (`calm`, `warm`, `worried`, `doubtful`, `surprised`, `annoyed`). Lallan also holds the mic to himself or out to someone.

## Player and camera

- Third person, behind Nikhil's right shoulder: 4.2 m back, aimed 1.34 m above his feet. Scroll changes the distance from 1.1 m to 9 m.
- Walk 1.45 m/s, run 2.5 m/s with Shift. WASD or arrows, drag to look. On a phone, left thumb walks and right thumb looks.
- He can step up to 0.36 m. Walls, furniture, the pond and tree trunks block him.
- The camera moves closer when a wall is in the way.

### Fixed shots

| Shot | Camera | Aimed at | Field of view |
|---|---|---|---|
| Conversation with Lallan | (-2.75, 1.55, 7.35) | (0.1, 1.22, 5.55) | 40 |
| TV bulletin | (5.75, 1.80, -4.75) | (6.04, 1.86, -6.55) | 33 |
| Village, establishing | (1.35, 1.55, 7.0) | (0.75, 1.9, -3.5) | 47 |

Cut to the conversation shot when the player is asked for a decision, and back to the follow camera afterwards.

## Lallan's behaviour

| Player's distance | What he does |
|---|---|
| Under 6 m | Turns to face the player |
| Under 2.7 m | Raises the mic |
| Player steps into his marker at (0.62, 6.53) | Explains the problem, asks, then holds the mic out and waits |

The player cannot come closer than 0.95 m.

## Scene changes in Episode 1

The 200 chairs are 20 stacks of 10, drawn as instances in red and blue. The scene holds one of four layouts:

| Layout | Where the chairs are | When |
|---|---|---|
| `blocked` | Filling Nikhil's room and the west end of the verandah | Start of the episode |
| `returned` | Under the canopy of Gupta Tent House | Player sends them back |
| `slept` | Still on the verandah, with a charpai squeezed in at the west end | Player says nothing |
| `meeting` | In rows south of the peepal platform, facing it | Player calls an open meeting |

The change happens off screen, while the player walks to the tea stall. It stays for later episodes.

## The TV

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
