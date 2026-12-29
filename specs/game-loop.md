# Game loop spec: Tedhi Pokhar Live

You are Nikhil, a city graduate and the new secretary of a village panchayat. Pintu, your office assistant, brings you the village's problems and walks with you. You answer aloud in your own words, the village changes, and at the tea stall you hear what people make of it.

**The loop:** walk, meet, hear the problem, answer, see what changed, hear the gossip, start the next problem.

## Principles

- Code decides what happens. The episode is written in advance, and the days after it follow rules: the player's choices and the village's trust decide which events come. Models understand the player and give people their voices; they never invent story facts, choices, scores or consequences.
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
| `CHANGE` | Scores and scene layout update, a marker lights in front of the tea stall | Player steps into the marker |
| `GOSSIP` | Camera cuts to the tea stall. Pintu tells what people are saying: first the good, then the bad | The lines end, or the player skips them |
| `SUMMARY` | One screen: what you chose, what changed, what went in your service file | Player continues |
| `CARD` | What the village thinks of you so far: trust, money and peace, each as a bar and a sentence | Player walks on, or starts again |
| `FREE` | The village lives on without a marker. A day passes in a little over five minutes, and each day brings its own events: see "The days after" in `scene.md` | It goes on for as long as the player likes |

`CARD` closes the last finished episode. After it (or after `SUMMARY`, once there is a next episode), the next episode begins at `ROAM`. Episode 6 ends the game.

## Scores

Three scores from 0 to 100. Each starts at 50.

| Score | Means | Low | High |
|---|---|---|---|
| `trust` | Does the village believe you | People argue before they listen | People come to you first |
| `money` | What the panchayat can still do | Repairs fail | Options open up |
| `peace` | Are the two camps talking | Fights during episodes | Rivals share the tea stall |

**Service file:** each choice adds a plain office entry (`record`) and a mark of `good`, `mixed` or `bad`. The file decides what the transfer letter says in Episode 6.

Scores are shown as words on the summary screen ("The village trusts you a little more"), not as numbers. The closing card shows each score as a bar with a sentence: 45 or less is low, 55 or more is high.

## Choices

Values are drafts to tune after playtesting.

| Episode | Choice | Trust | Money | Peace | File | Carries forward |
|---|---|---|---|---|---|---|
| 1 The chairs | `return` Send them back to Gupta ji | +5 | 0 | -10 | mixed | Shivnath is cold in Episode 2 |
| 1 | `keep` Say nothing and sleep between them | -10 | 0 | +5 | bad | Everyone thinks you can be pushed |
| 1 | `meeting` Seat the whole village for an open meeting | +10 | -5 | -5 | good | Villagers speak up in Episode 2 |
| 2 The last ₹50,000 | `pump` Repair the handpump | +10 | -15 | -5 | good | Wedding guests arrive on a broken road |
| 2 | `road` Repair the road | -10 | -15 | +5 | mixed | No water during the wedding |
| 2 | `split` Split the money | -5 | -15 | 0 | bad | Both jobs stop halfway |
| 3 The missing buffalo | `girdhari` Write Girdhari's complaint | -5 | 0 | -10 | mixed | Gupta ji campaigns against you |
| 3 | `gupta` Write Gupta ji's complaint | -5 | 0 | -10 | mixed | Girdhari stops saving you a seat |
| 3 | `search` Refuse both and look for her | +10 | 0 | +10 | good | Both families owe you |
| 4 The MLA's visit | `hide` Hide the problems | -15 | +10 | 0 | good | The village finds out in Episode 6 |
| 4 | `show` Show them on camera | +10 | -5 | -5 | bad | The MLA remembers your name |
| 4 | `savitri` Give Savitri Devi the mic | +10 | 0 | +5 | mixed | She stands on her own in Episode 5 |
| 5 The coin | `pond` Search the pond | 0 | -5 | +5 | mixed | The whole village gets wet together |
| 5 | `revote` Hold the vote again | +5 | -10 | -10 | good | A clear winner and a sore loser |
| 5 | `share` Ask them to share the work | +5 | 0 | +10 | bad | Two pradhans, one chair |

Episode 6 has no score change. The choice is `leave`, `tear` or `month`, and the scores and service file decide which version of each ending plays.

## Endings

| Condition | Effect in Episode 6 |
|---|---|
| File mostly `good` | The transfer is approved to a city office |
| File mostly `mixed` | The transfer is "under consideration" |
| File mostly `bad` | The transfer is refused, with the entries attached |
| `trust` 65 or more | The village comes to see you off |
| `trust` 35 or less | Only Pintu comes |
| `peace` 65 or more | Shivnath and Gupta ji arrive together |
| `money` 35 or less | The farewell tea is on your own account |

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

`gossip` is the village's reaction in Pintu's words, good news first.

`means` is written for the matching model, in English. It describes intent, not exact words.

## Matching a reply

1. The transcript goes to the matcher with the three choices and an `unclear` option.
2. Accept a choice when its probability is at least 0.80 and at least 0.20 above the next one.
3. If the top one is a choice at 0.30 or more, Pintu asks whether that is what the player meant, using the choice's `sure` line. Otherwise go to `CLARIFY`.
4. If the player refuses to answer, jokes or asks a question, treat it as `unclear`. The speaker stays in character and asks again.
5. The player may use their own words or read an option aloud. The options never become buttons.

## Saving

Save after `CHANGE` and after `CARD`, in the browser: episode, scores, choices made, service file, scene layouts and language. If saving is blocked, the game continues for that session. With a save, the title screen offers "Continue" and "Start again".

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
5. Episode 2

## Done when

- A new player finishes Episode 1 without help in under 4 minutes.
- All three choices can be reached by speaking, on a laptop and on a phone.
- Each choice shows a different scene, gossip and summary.
- Refusing the microphone or losing the network is explained in one line, and the player can try again at once.
- Reloading the page continues from the last save.
