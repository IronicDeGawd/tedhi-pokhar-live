# Game loop spec: Tedhi Pokhar Live

You are Nikhil, a city graduate and the new secretary of a village panchayat. Villagers bring you problems, you answer aloud in your own words, the village changes, and the tea stall TV reports it.

**The loop:** walk, meet, hear the problem, answer, see what changed, watch the bulletin, start the next problem.

## Principles

- The plot is fixed. Speech recognition and models never invent story facts, choices, scores or consequences.
- Every answer leads to one of three written choices.
- Every choice changes something the player can see in the village.
- The TV is always a little unfair to Nikhil.
- The game is fully playable by typing or tapping, without a microphone.

## States

| State | What happens | Moves on when |
|---|---|---|
| `ARRIVE` | Player controls Nikhil, a short objective is shown | Player is within 2.7 m of the speaker |
| `PROBLEM` | Camera cuts to the conversation shot, the speaker explains the problem | The line ends, or the player skips it |
| `ASK` | The speaker asks for a decision, the mic is held out | Player starts speaking, typing or taps "Show choices" |
| `LISTEN` | Hold to talk, up to 12 seconds, with a live level meter | Player releases, or 12 seconds pass |
| `MATCH` | The reply is matched to a choice while the speaker thinks | A result arrives, or 6 seconds pass |
| `CLARIFY` | The speaker asks again in different words | Player answers. After two tries, the three choices appear as buttons |
| `REACT` | The speaker reacts to the matched choice in one line | The line ends |
| `CHANGE` | Scores and scene layout update, the objective becomes "Go to the tea stall" | Player is within 3 m of the TV |
| `BULLETIN` | Camera cuts to the TV, the bulletin plays | It ends, or the player skips it |
| `SUMMARY` | One screen: what you chose, what changed, what went in your service file | Player continues |

After `SUMMARY`, the next episode begins at `ARRIVE`. Episode 6 ends the game.

## Scores

Three scores from 0 to 100. Each starts at 50.

| Score | Means | Low | High |
|---|---|---|---|
| `trust` | Does the village believe you | People argue before they listen | People come to you first |
| `money` | What the panchayat can still do | Repairs fail | Options open up |
| `peace` | Are the two camps talking | Fights during episodes | Rivals share the tea stall |

**Service file:** each bulletin adds its headline and a mark of `good`, `mixed` or `bad`. The file decides what the transfer letter says in Episode 6.

Scores are shown as words on the summary screen ("The village trusts you a little more"), not as numbers.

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
| 4 The MLA's visit | `hide` Hide the problems | -15 | +10 | 0 | good | The TV finds out in Episode 6 |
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
| File mostly `bad` | The transfer is refused, with the bulletins attached |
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
  "objective": "लल्लन से मिलिए",
  "speaker": "lallan",
  "startLayout": "blocked",
  "problem": [
    "सचिव जी, स्वागत है। आपका कमरा तैयार है, बस उसमें दो सौ कुर्सियाँ हैं।",
    "शिवनाथ जी ने वह जगह गुप्ता जी को दे दी थी। शादी का सामान है।"
  ],
  "ask": "तो बताइए, अब क्या करेंगे?",
  "clarify": [
    "मतलब कुर्सियाँ वापस जाएँगी, यहीं रहेंगी, या बाहर निकलेंगी?",
    "कैमरा चालू है सचिव जी, ज़रा साफ़ बोल दीजिए।"
  ],
  "choices": {
    "return": {
      "label": "गुप्ता जी को वापस भेजिए",
      "means": "The chairs should go back to Gupta ji or his tent house. Nikhil wants his room cleared by returning them.",
      "react": "वापस? शिवनाथ जी को यह बात मैं बताऊँ या आप बताएँगे?",
      "scores": { "trust": 5, "money": 0, "peace": -10 },
      "file": "mixed",
      "layout": "returned",
      "bulletin": {
        "headline": "नए सचिव ने लौटाईं 200 कुर्सियाँ",
        "ticker": "शिवनाथ जी बोले, हमसे पूछा तक नहीं"
      }
    },
    "keep": {
      "label": "रहने दीजिए, मैं सो जाऊँगा",
      "means": "Leave the chairs where they are. Nikhil will adjust, stay quiet or sleep in the room with them.",
      "react": "दो सौ कुर्सियाँ, और सोने की जगह एक भी नहीं। लिख लिया।",
      "scores": { "trust": -10, "money": 0, "peace": 5 },
      "file": "bad",
      "layout": "slept",
      "bulletin": {
        "headline": "कुर्सियों के बीच सोए नए सचिव",
        "ticker": "गुप्ता जी बोले, लड़का समझदार है"
      }
    },
    "meeting": {
      "label": "बाहर लगाइए, सबको बुलाइए",
      "means": "Take the chairs outside and use them to seat the villagers for an open meeting or gathering.",
      "react": "पहले ही दिन खुली बैठक? चाय का हिसाब कौन देगा?",
      "scores": { "trust": 10, "money": -5, "peace": -5 },
      "file": "good",
      "layout": "meeting",
      "bulletin": {
        "headline": "पहले दिन ही सचिव ने बिठाया पूरा गाँव",
        "ticker": "कुर्सियाँ कम पड़ीं, राय ज़्यादा"
      }
    }
  }
}
```

`means` is written for the matching model, in English. It describes intent, not exact words.

## Matching a reply

1. Typed or spoken text goes to the matcher with the three choices and an `unclear` option.
2. Accept a choice when its probability is at least 0.60 and at least 0.20 above the next one.
3. Otherwise go to `CLARIFY`.
4. If the player refuses to answer, jokes or asks a question, treat it as `unclear`. The speaker stays in character and asks again.
5. After two unclear replies, show the three `label` lines as buttons.

## Saving

Save after `CHANGE` and after `SUMMARY`, in the browser: episode, scores, choices made, service file, scene layouts and language. If saving is blocked, the game continues for that session. Offer "Start again" on the title screen.

## Skipping and access

- Every spoken line has a subtitle, and any line can be skipped.
- The microphone is asked for only when the player first holds to talk. If it is refused, typing is shown and never asked about again that session.
- Buttons are at least 44 px high. The whole loop works with a keyboard.

## Build order

1. Episode 1 from `ARRIVE` to `SUMMARY`, with typed replies and written lines
2. The four chair layouts and the changing TV
3. Speech in, matching and voices, as described in `sarvam-integration.md`
4. Pintu, Shivnath and Gupta ji in Episode 1
5. Episode 2

## Done when

- A new player finishes Episode 1 without help in under 4 minutes.
- All three choices can be reached by typing, by speaking and by tapping.
- Each choice shows a different scene, headline and summary.
- Refusing the microphone or losing the network never stops the game.
- Reloading the page continues from the last save.
