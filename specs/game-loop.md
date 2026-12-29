# Game loop spec: Tedhi Pokhar Live

You are Nikhil, a city graduate and the new secretary of a village panchayat. Pintu, your office assistant, brings you the village's problems and walks with you. You answer aloud in your own words, the village changes, and at the tea stall you hear what people make of it.

**The loop:** walk, meet, hear the problem, answer, see what changed, hear the gossip, start the next problem.

There are seven chapters. What happens in them, what each choice does later, and who the people are is in `story.md`.

## Principles

- Code decides what happens. The episodes are written in advance, and the days around them follow rules: the player's choices and the scores decide which events come. Models understand the player and give people their voices; they never invent story facts, choices, scores or consequences.
- Every answer leads to one of three written choices.
- Every choice changes something the player can see in the village.
- No choice pleases everyone. Pintu always has good news and bad news.
- The player answers only by speaking. The three options are shown as plain text, and there is no typing or tapping path. A microphone is required.
- The village is open. The player roams freely inside its borders, and picks up a fixed timeline at markers, one at a time.

## States

| State | What happens | Moves on when |
|---|---|---|
| `ROAM` | Free walking. A marker is lit at the next part of the story, with the objective and distance on screen | Player steps into the marker |
| `PROBLEM` | Camera cuts to the conversation shot, the speaker explains the problem | The line ends, or the player skips it |
| `ASK` | The speaker asks for a decision, the three options appear as text | Player holds Space or the talk button |
| `LISTEN` | Hold to talk, up to 12 seconds, with a live level meter | Player releases, or 12 seconds pass |
| `MATCH` | The reply is matched to a choice while the speaker thinks | A result arrives, or 8 seconds pass. On a failure, back to `ASK` |
| `CLARIFY` | The speaker asks again in different words, for as long as it takes | Back to `ASK` |
| `REACT` | The speaker reacts to the matched choice in one line, never a question, then says where to go next (`after`) | The lines end |
| `CHANGE` | Scores and scene layout update. From chapter 2 on, a marker sends the player to see what the answer has done (`then`), and the people there speak. Then a marker lights in front of the tea stall | Player steps into the marker at the tea stall |
| `GOSSIP` | Camera cuts to the tea stall. Pintu tells what people are saying: first the good, then the bad | The lines end, or the player skips them |
| `SUMMARY` | One screen: what you chose, what changed, what went in your service file | Player continues |
| `CARD` | What the village thinks of you so far: trust, money and peace, each as a bar and a sentence, and the name of the next chapter. After the last chapter, the whole service file | Player walks on, sleeps until the next morning, or starts again |
| `FREE` | The village lives on without a marker. A day passes in a little over five minutes, and each day brings its own events: see "The days after" in `scene.md` | The next chapter's day and hour come: `ROAM`. After the last chapter it goes on for as long as the player likes |

**When a chapter starts.** Each episode file from the second on has a day and hours (`when`). Inside them its marker is lit. If the player lets the hours go by, the marker goes out and is there again the next day.

**The story's day.** It is the village's day minus the days a due chapter was kept waiting (`late`). The wedding, the after-effects and the chapters follow the story's day, so nobody can miss them by wandering about. Weather follows the village's day.

**The clock** stands still during the fixed shots, from `PROBLEM` to `REACT` and from `GOSSIP` to `CARD`.

Chapter 7 ends the story, not the game.

## Scores

Three scores from 0 to 100. Each starts at 50.

| Score | Means | Low | High |
|---|---|---|---|
| `trust` | Does the village believe you | People argue before they listen | People come to you first |
| `money` | What the panchayat can still do | Repairs fail | Options open up |
| `peace` | Are the two camps talking | Fights during episodes | Rivals share the tea stall |

**Service file:** each choice adds a plain office entry (`record`) and a mark of `good`, `mixed` or `bad`. The file decides what the transfer letter says in chapter 7: the mark that appears most often wins, and a tie counts as mixed.

Scores are shown as words on the summary screen ("The village trusts you a little more"), not as numbers. The closing card shows each score as a bar with a sentence: 45 or less is low, 55 or more is high.

## Choices

The episode files hold these values. They can be tuned after playtesting.

| Chapter | Choice | Trust | Money | Peace | File | Carries forward |
|---|---|---|---|---|---|---|
| 1 The chairs | `return` Send them back to Gupta ji | +5 | 0 | -10 | mixed | Shivnath is insulted, and rents them again |
| 1 | `keep` Say nothing and sleep between them | -10 | 0 | +5 | bad | Everyone thinks you can be pushed |
| 1 | `meeting` Seat the whole village for an open meeting | +10 | -5 | -5 | good | Everyone has an opinion |
| 2 The last ₹50,000 | `pump` Repair the handpump | +10 | -15 | -5 | good | The groom's car sticks in the mud |
| 2 | `road` Repair the road | -10 | -15 | +5 | mixed | No water at the wedding, unless `peace` is 50 or more |
| 2 | `split` Split the money | -5 | -15 | 0 | bad | Both jobs stop halfway, and so does the wedding dinner |
| 3 Mallika is missing | `girdhari` Write Girdhari's complaint | -5 | 0 | -10 | mixed | Gupta ji campaigns against you |
| 3 | `gupta` Write Gupta ji's complaint | -5 | 0 | -10 | mixed | Girdhari has run out of tea for you |
| 3 | `search` Refuse both and look for her | +10 | 0 | +10 | bad | Both sides owe you. The goats ate the register |
| 4 Pintu's strike | `pay` Pay Pintu | +5 | -10 | -5 | good | No more credit for the panchayat |
| 4 | `bill` Pay Gupta ji | -5 | -10 | +10 | mixed | Pintu tells you nothing for a day |
| 4 | `own` Pay from your own pocket | +10 | 0 | -5 | bad | Borrowers at your door |
| 5 The MLA's visit | `hide` Say all is well | -15 | +10 | 0 | good | The village finds out the next evening |
| 5 | `show` Show him what is broken | +10 | -5 | -5 | bad | A committee, and he remembers your name |
| 5 | `savitri` Let Savitri Devi speak | +10 | 0 | +5 | mixed | She does her own work |
| 6 The coin | `pond` Search the pond | 0 | -5 | +5 | mixed | The whole village gets wet together |
| 6 | `revote` Hold the vote again | +5 | -10 | -10 | good | A clear winner and a sore loser |
| 6 | `share` Ask them to share the work | +5 | 0 | +10 | bad | Two pradhans, one chair |

Chapter 7 has no score change. The choice is `leave`, `tear` or `month`.

## Endings

| Choice | Condition | Ending |
|---|---|---|
| `leave` | `trust` under 45 | `end_alone`: only Pintu comes, and the bus has gone |
| `leave` | File mostly `good` | `end_city`: a city office, if the pradhan finds her pen |
| `leave` | Otherwise | `end_transfer`: Seedhi Pokhar, if the pradhan finds her pen |
| `tear` | `trust` 60 or more | `end_stay`: the village has asked to keep you |
| `tear` | Otherwise | `end_split`: the decision is put off |
| `month` | Always | `end_split` |

## Episode data

Each episode is one JSON file, so writing does not need code changes.

```json
{
  "id": "ep1",
  "title": "कुर्सियाँ",
  "objective": "पिंटू से मिलिए",
  "speaker": "pintu",
  "startLayout": "blocked",
  "marker": [0.62, 6.53],
  "problem": [
    "नमस्ते सचिव जी! मैं पिंटू, पंचायत में आपका सहायक।",
    "आपका कमरा तैयार है, बस उसमें गुप्ता जी की दो सौ कुर्सियाँ रखी हैं। शादी का सामान है।",
    "शिवनाथ जी ने रखवाई हैं। प्रधान जी के पति हैं, यहाँ उन्हीं की चलती है।"
  ],
  "ask": "तो सचिव जी, क्या करें?",
  "clarify": [
    "मतलब कुर्सियाँ वापस भेजें, यहीं रहने दें, या बाहर लगवाएँ?",
    "समझा नहीं सचिव जी, ज़रा एक बार और बोलिए।"
  ],
  "after": "तब तक चलिए, चाय पीते हैं। दुकान पर पता चल जाएगा, गाँव क्या कह रहा है।",
  "choices": {
    "return": {
      "label": "गुप्ता जी को वापस भेजिए",
      "means": "The chairs should go back to Gupta ji or his tent house. Nikhil wants his room cleared by returning them.",
      "react": "वापस? ठीक है सचिव जी, अभी ठेला बुलवाता हूँ।",
      "scores": { "trust": 5, "money": 0, "peace": -10 },
      "file": "mixed",
      "layout": "returned",
      "changed": "कुर्सियाँ गुप्ता टेंट हाउस लौट गईं",
      "record": "200 कुर्सियाँ गुप्ता टेंट हाउस को लौटाईं",
      "gossip": [
        "सचिव जी, सब आपकी ही बात कर रहे हैं। कहते हैं, लड़के में दम है।",
        "पर शिवनाथ जी नाराज़ हैं। बोले, हमसे पूछा तक नहीं।"
      ]
    }
  }
}
```

`keep` and `meeting` have the same fields; the full text is in `public/episodes/ep1.json`. The `bulletin` fields there belong to the TV news, which is switched off.

From chapter 2 on, a file has these fields as well:

| Field | Meaning |
|---|---|
| `marker` | The name of a place in `MARKS` (`src/story.js`), or `"pintu"` for wherever he is. Never coordinates |
| `when` | `{ "day": 2, "hours": [9, 16] }`, in the story's days |
| `recall` | One more line for the problem, by an earlier choice: `"ep1:keep": "…"`. The first one that fits is spoken |
| `unclear` | What does not count as an answer in this chapter, in English for the matching model. It must not describe one of the choices |
| `letter` | Chapter 7 only: the letter's text for a `good`, `mixed` or `bad` file |
| `then`, in a choice | `goal`, `marker` and `event`: what to see on the same day, and where. The event is a name in `src/events.js`, its lines are in `talk.json` |

`startLayout` is only in chapter 1, where `layout` says how the chairs stand. From chapter 2 on, a choice's `layout` is the name of the fact it makes true: `village/rules.js` and `village/words.json` use the same one. What comes back on a later day is in `AFTER` in `src/story.js`, with an event file of the same name in `village/events/`.

In `talk.json`, a scene called `mla_hide_pump` replaces `mla_hide` for someone who chose `pump` in chapter 2. A greeting with `"if": "ep3:search"` is only for someone who made that choice.

`gossip` is the village's reaction in Pintu's words, good news first.

`means` is written for the matching model, in English. It describes intent, not exact words.

## Matching a reply

1. The transcript goes to the matcher with the three choices and an `unclear` option.
2. Accept a choice when its probability is at least 0.80 and at least 0.20 above the next one.
3. If the top one is a choice at 0.30 or more, Pintu asks whether that is what the player meant, using the choice's `sure` line. Otherwise go to `CLARIFY`.
4. If the player refuses to answer, jokes or asks a question, treat it as `unclear`. The speaker stays in character and asks again.
5. The player may use their own words or read an option aloud. The options never become buttons.

## Saving

Save after `CHANGE`, after `CARD` and every night, in the browser: episode, scores, choices made, service file, chair layout, the day and hour, and how many days the story is late. A chapter that was only offered is offered again. If saving is blocked, the game continues for that session. With a save, the title screen offers "Continue" and "Start again".

## Title screen

The loading picture stays up and its progress bar gives way to the buttons. Nothing moves until the player presses play, and that press also lets the browser play sound. If the browser offers no microphone, or `GET /api/health` does not answer `hear` and `match` as true, the title screen says so in one line.

## Skipping and access

- Every spoken line has a subtitle, and any line can be skipped.
- The microphone is asked for only when the player first holds to talk. If it is refused, one line says how to allow it, and the chapter waits.
- Buttons are at least 44 px high. Everything except the spoken answer works with a keyboard.

## Build order

1. Episode 1 from `ROAM` to `SUMMARY`, with written lines
2. The four chair layouts, and Pintu walking along
3. Speech in, matching and voices, as described in `sarvam-integration.md`
4. Shivnath and Gupta ji in Episode 1
5. Chapters 2 to 7, as data and rules
6. The places, props and movements listed at the end of `story.md`

## Done when

- A new player finishes Episode 1 without help in under 4 minutes.
- `node tools/storytest.mjs` and `node tools/chaptertest.mjs` pass: every choice of every chapter can be made, seen and remembered.
- All three choices can be reached by speaking, on a laptop and on a phone.
- Each choice shows a different scene, gossip and summary.
- Refusing the microphone or losing the network is explained in one line, and the player can try again at once.
- Reloading the page continues from the last save.
