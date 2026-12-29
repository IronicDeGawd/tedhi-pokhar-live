# Story spec: Tedhi Pokhar Live

What happens from Nikhil's first morning to the letter that may take him away, what each choice does to the village afterwards, and who the people are. The rules of play are in `game-loop.md`, the place is in `scene.md`. The Hindi lines live in `public/episodes/ep1.json` to `ep7.json` and `public/village/talk.json`. The rules that tie the chapters together live in `src/story.js`.

## The arc

Nikhil comes to Tedhi Pokhar because he has to. On the first day he finds two hundred chairs in his room and writes an application to be transferred. Pintu posts it for him, with a stamp from his own pocket.

Then nine days go by. He spends the last of the money, a buffalo goes missing, his only assistant stops working, a politician drives through, and an election is lost in a pond. Every day he decides something that nobody thanks him for in full. On the ninth morning the application is answered, and he has to say aloud whether he still wants to leave.

Three things grow underneath:

- **Whose village is it?** On the first day Shivnath decides everything and his wife, the elected pradhan, signs. By the end Savitri Devi reads the letter out, and the transfer cannot happen without her pen.
- **The two camps.** Shivnath and Gupta ji quarrel over chairs, rope, water and votes. They are happiest when both are soaked.
- **Pintu.** He brings every problem and never mentions his own, until chapter 4.

The joke of the service file runs through all of it: what is good for the village often looks bad on paper, and the other way round. Looking for a lost buffalo goes down as an empty office. Telling the MLA that all is well goes down as a success.

## The chapters

| Chapter | Day | Starts at | Brought by | Spine | State |
|---|---|---|---|---|---|
| 1 कुर्सियाँ, The chairs | 1 | Lane in front of the panchayat | Pintu | The chairs | Built |
| 2 आख़िरी पचास हज़ार, The last fifty thousand | 2, from 9 | Handpump, panchayat compound | Pintu | The pump that coughs, and the wedding | Built |
| 3 मल्लिका लापता, Mallika is missing | 4, from 6:48 | Mallika's shed, mohalla | Pintu, with Shivnath beside the empty post | The missing buffalo | Built |
| 4 पिंटू की हड़ताल, Pintu's strike | 5, from 9:30 | Wherever Pintu has sat down | Pintu | The strike and Gupta ji's bill, which used to be calendar events | Built |
| 5 विधायक जी का दौरा, The MLA's visit | 6, from 6:48 | The road the MLA's car comes in by | Pintu | The visit in three versions | Built. It was picked by the chairs, now you pick it |
| 6 सिक्का, The coin | 8, from 7:30 | Pond, past the houses | Pintu | New | Built |
| 7 चिट्ठी, The letter | 9, from 7:30 | Panchayat office | Pintu | The letter in three versions, and two new ones | Built |

A chapter waits for its day. If you let its hours go by, it is there again the next morning, and the story waits with it: the wedding does not happen before the money is spent. The weather does not wait.

After each answer from chapter 2 on, a marker sends you to see what it has done, on the same day. Then Pintu takes you to the tea stall. "अगली सुबह तक सोइए" on the last card takes you to the next morning.

### 1. The chairs

Two hundred wedding chairs stand in Nikhil's room. Shivnath had them put there.

| Choice | Seen the same day | Later |
|---|---|---|
| `return` Send them back to Gupta ji | The room is empty, the chairs stand at the tent house | Shivnath is insulted: next morning he scrubs Mallika too hard, she bolts, and Raju rides into the tea stall. He has to rent the same chairs again on the wedding morning. Two camps form, a bill comes |
| `keep` Leave them and sleep there | A charpai between the stacks | A quiet morning. But whoever keeps chairs is asked to keep poles, then to lend his pen, until Savitri Devi says no for him |
| `meeting` Seat the village outside | Rows of chairs at the peepal tree | The same insult and the same crash. Next day everyone has an opinion |

### 2. The last fifty thousand

₹50,000 is left and goes back to the district tonight if nobody spends it. The pump needs all of it. So does the road. Kiran's wedding is tomorrow: the guests will come by the road, and ask for water.

| Choice | Seen the same day | Later |
|---|---|---|
| `pump` Repair the handpump | Suman has put in twenty feet of new pipe, Savitri Devi fills the first pot | The pump never fails again. Rain has the road: the groom's car sticks in the mud, and you push |
| `road` Repair the road | Raju and Girdhari fill the worst hole, and Shivnath tells them how | The car arrives. The pump runs dry, and the wedding quarrels over empty pots. If the camps are on fair terms (`peace` 50 or more), people bring water from home and the wedding is a good one |
| `split` Half each | Ten feet of pipe over water at twenty, and a road that ends at a hole | The pump coughs for the rest of the game. The village eats its wedding dinner at two tables, back to back |

What the MLA is shown on day 6, and what he is lied to about, depends on what is still broken.

### 3. Mallika is missing

The morning after the wedding the post is empty and the rope is gone. Girdhari says Gupta ji's men tied tent poles with it. Gupta ji says Girdhari fed her jalebi all night and she has gone to look for more. Both want it in the register. Shivnath has not eaten, because she will not have either.

| Choice | Seen the same day | Later |
|---|---|---|
| `girdhari` Write his complaint | Gupta ji and Girdhari quarrel over the paper at the tent house | No shared pakoras that evening. Gupta ji starts going from house to house with promises, and these are the votes he has in chapter 6. Mallika walks home by herself at four, which makes the whole paper pointless |
| `gupta` Write his complaint | The same quarrel at the tea stall | No pakoras. Girdhari has "run out of" tea for you, in front of a full pot |
| `search` Close the register and look for her | She is at the pond with a wedding garland on one horn | Shivnath calls you son. But the office stood open all day and the goats ate page three. Next evening both sides fill your plate |

### 4. Pintu's strike

Today the problem is Pintu. He has not been paid for three months. ₹9,000 is left, he is owed ₹9,000, and Gupta ji's bill is ₹9,000. He also mentions, by the way, that he paid for the stamp on your transfer application.

| Choice | Seen the same day | Later |
|---|---|---|
| `pay` Pay Pintu | Gupta ji holds up a bill nobody will pay | The panchayat gets no more credit. On the day of the visit even the clapping has to be paid in advance |
| `bill` Pay Gupta ji | Gupta ji beams | Pintu says as much as he has been paid for: for the rest of that day and the next he does not tell you what is going on in the village. On the seventh he cannot bear it any longer |
| `own` Pay from your own pocket | The whole village has heard | The next day the borrowers queue: Raju for a bicycle chain, Girdhari for two months of tea |

### 5. The MLA's visit

He is on his way, for the second time in five years. The first time he missed the turning. Shivnath and Gupta ji want him told that all is well, because there is a prize. Raju wants him shown what is broken. Savitri Devi says nothing, but has had her sandals on since dawn.

| Choice | Seen the same day | Later |
|---|---|---|
| `hide` Say all is well | He climbs out and waves, they clap, and since nothing is wrong the repair money is saved | A prize: money and a wall clock that has stopped. The next evening the village hears what it was praised for, and one ballot in chapter 6 has only your name and a drawing of a hole |
| `show` Show him what is broken | Raju walks him to it | A committee inspects the hole and finds it to be in its place. He has written your name down, twice |
| `savitri` Let her speak | He stays behind dark glass until she knocks on it | She signs her own papers, and Shivnath keeps her queue in order until she sends him to the end of it. The women's queue on election day is so long that the men have to squeeze through it |

### 6. The coin

212 votes for Savitri Devi, 212 for Gupta ji. The rule is a coin toss. Pintu thought he would get this small job out of the way while you had your tea, and the coin is now in the pond.

| Choice | Seen the same day | Later |
|---|---|---|
| `pond` Look for it | The whole village at the water, and the two rivals holding hands so as not to slip | In the evening Raju pays for his tea with a wet coin, and cannot remember which side was up |
| `revote` Vote again | Savitri Devi wins by one vote, and Shivnath admits it was the first he ever gave to her | Gupta ji goes round asking who the one was |
| `share` Let both do it | Two pradhans and one chair. She sends him to fetch another | Two orders for everything: cycles keep left, and cycles keep right |

### 7. The letter

The application from the first day has been answered. What it says follows your file: mostly good, a city office with a cooler; mixed, "under consideration", and Seedhi Pokhar until then; mostly bad, Seedhi Pokhar, where he may be straightened out. Pintu asks the same question he asked on the first day: तो सचिव जी, क्या करें?

| Choice | Ending |
|---|---|
| `leave` | `trust` under 45: only Pintu comes, and he has let you miss the bus (`end_alone`). A good file: the city office, and everybody has a reason against coolers (`end_city`). Otherwise Seedhi Pokhar (`end_transfer`). In these two the pradhan's signature is needed, and her pen cannot be found |
| `tear` | `trust` 60 or more: a second paper says that the village asked to keep you (`end_stay`). Less: half want you, half are still thinking (`end_split`) |
| `month` | The decision is put off, and the month is left blank (`end_split`) |

Nobody is thrown out of the village. The game goes on after all of them.

## What lasts

| Choice | Remembered as |
|---|---|
| Chairs | Pintu's opening of chapter 2. Shivnath's mood until day 4 |
| Money | The pump for good. Which wedding. Pintu's opening of chapter 3. What the MLA sees and what comes out later |
| Mallika | Pintu's opening of chapter 4. Day 4 evening and day 5. Gupta ji's votes in chapter 6 |
| Strike | Pintu's opening of chapter 5. Day 6, and how much Pintu tells you |
| MLA | Pintu's opening of chapter 6. Day 7 |
| Coin | Pintu's opening of chapter 7. Day 8 |
| All of it | The three scores and the file: the letter, and which ending |

Greetings change as well: a line in `talk.json` with `"if": "ep3:search"` is only said to someone who looked for her.

## What you can see of it

Every choice from chapter 2 on leaves something in the village, so that it can be seen without anyone explaining it. The rule for each thing is `leftBy()` in `src/story.js`, worked out from the save, so it is still there after a reload. `src/traces.js` draws it. Things change while you are not looking. Only the worst hole and the torn letter change in front of you.

| Choice | What is left |
|---|---|
| Before chapter 2 | Five holes in the lane |
| `ep2:pump` | The holes stay. At the pump people wait in a line, without quarrelling |
| `ep2:road` | The holes are filled. The worst one is filled in front of you |
| `ep2:split` | Two holes of five are filled, a heap of earth lies where the work stopped, and half a pipe lies by the pump |
| `ep3:girdhari` | From day 5 until the election, Gupta ji's election slate stands in front of the tent house |
| `ep3:gupta` | A second slate at the tea stall: no tea, for the secretary only. You cannot get tea there until the end of day 5 |
| `ep3:search` | Two goats at the panchayat, that day and the next morning |
| `ep4:pay` | A slate in front of the tent house: no credit, not for the panchayat either |
| `ep4:bill` | Pintu waits with folded arms until the end of day 6 |
| `ep4:own` | The borrowers wait in a line in front of the office |
| `ep5:hide` | The prize clock on a pillar of the office. It has stopped |
| `ep5:show` | From day 7, the committee's chalk ring round a hole, or round the pump if the road was mended |
| `ep5:savitri` | On day 7, a line in front of the office, which Shivnath has to join |
| `ep6:pond` | On day 8, Raju pays for his tea with the coin, and holds it up |
| `ep6:revote` | One chair in the yard with the ballot slips on it, until the end of day 8 |
| `ep6:share` | Two chairs side by side |
| `ep7:leave` | Your packed bag at the bus stop |
| `ep7:tear` | The letter in pieces on the ground, and the goats |
| `ep7:month` | The sign at the bus stop now says: next bus next month |

The notice board has a line about each of these choices too (`DECIDED` in `src/notices.js`).

In the scenes themselves people do what they talk about. They fill the hole, wade through the pond, hold hands, raise their hands, count out money. Some scenes turn on one line: `cue` in `src/events.js` gives people something new to do from the moment that person speaks. When Savitri Devi has spoken, Shivnath joins the line. Nikhil uses his own hands as well: he pays Pintu, and tears up the letter (`"act"` in the episode file).

## Moments that were there before

| Moment | Then | Now |
|---|---|---|
| The crash, gossip, poles, pen, the defence, chairs rented twice | After chapter 1, by the calendar | The same |
| The dry pump | By the calendar | Until chapter 2, then by what you paid for |
| The wedding | Picked by the chairs. The mud never came by itself | Picked by chapter 2. All four can happen |
| The strike | Day 4 for some players | Chapter 4 for everyone |
| The MLA, the truth coming out | Days 5 and 6, picked by the chairs | Chapter 5, and the day after it |
| The letter | Day 7, picked by trust | Chapter 7, with two more endings |
| Pakoras, the power cut and the ghost story | Days 4 and 5, then by turns | The same, but no pakoras after a written complaint |

## The people

Nobody new was needed. Everyone below has a model already. "Moves him" says what changes how that person feels about Nikhil.

### Nikhil, 25, the player

- **Who:** a graduate from the city who passed the only examination he sat for. First job.
- **Wants:** to leave, and later is not sure.
- **Speaks:** with the player's voice only. The game never puts words in his mouth.
- **Moves:** quick and upright on the first day. He looks at whoever is talking.
- **Wears:** a dark zipped pullover over a white T-shirt, beige trousers, city shoes.

### Pintu, 22, office assistant

- **Who:** has run the office through four secretaries. Lives with his mother.
- **Wants:** to be paid, and to be asked. Would never say the second.
- **Speaks:** begins with "सचिव जी". Good news first, then "पर". Reports the village's opinions as numbers he has counted himself. Announces disasters as small jobs he has already taken care of.
- **Moves:** a step ahead or beside, hands busy. When it matters he stops and stands still. On strike he folds his arms and faces away.
- **Wears:** a light checked shirt outside his trousers, a red thread on the wrist, sandals.
- **About Nikhil:** likes him from the first minute and expects him to go, as the others did.
- **Moves him:** being paid before Gupta ji. Being paid last makes him polite, which is worse.

### Shivnath, late 50s, the pradhan's husband

- **Who:** has behaved as pradhan for so long that he forgets he is not. Father of Kiran, owner of Mallika.
- **Wants:** to be asked first.
- **Speaks:** in rulings: "हमसे पूछा?", "यहाँ ऐसा नहीं होता।" Soft only about Mallika, whom he talks about as others talk about a daughter.
- **Moves:** slowly, hands behind his back, chest out. Points with his chin. Beside Mallika he bends and hurries.
- **Wears:** a white kurta and loose white trousers, a checked cotton gamchha on the shoulder. Grey, thinning hair, combed back.
- **About Nikhil:** a boy who sits in his office.
- **Moves him:** looking for Mallika makes you family. Moving the chairs without asking costs three days of sulking. After chapter 5 he can learn to stand in a queue.

### Savitri Devi, 50s, the elected pradhan

- **Who:** elected because the seat was reserved for a woman, and never expected to open the register. She has read all of it.
- **Wants:** to do the work her name is on.
- **Speaks:** little and last. Short, dry sentences that end a discussion. Says "बेटा" to Nikhil when he has been foolish.
- **Moves:** straight and unhurried, as someone who carries water every day. She comes forward one step when she has decided to speak.
- **Wears:** a small-patterned cotton sari with the end over her head, bangles, sandals. Her glasses are talked about, not modelled.
- **About Nikhil:** waits to see if he will talk to her or to her husband.
- **Moves her:** being handed the word, the pen or the letter. Lying in her name does the opposite.

### Gupta ji, 50, Gupta Tent House

- **Who:** owner of two hundred chairs and of the only opinion that sends invoices.
- **Wants:** to be pradhan, or at least to be paid.
- **Speaks:** in rates and discounts. Everything has a price "दोस्ती में". Denies one thing by admitting a smaller one.
- **Moves:** with small quick steps, ledger open. Smiles with half his face.
- **Wears:** a pressed short-sleeved shirt with a handkerchief in the pocket, dark trousers, sandals. Tall and narrow, neat moustache.
- **About Nikhil:** a customer.
- **Moves him:** a paid bill, for a day. A complaint against him makes him a candidate.

### Girdhari, 45, deputy pradhan and tea stall

- **Who:** hears everything because everyone sits down there.
- **Wants:** peace, sold by the glass.
- **Speaks:** in tea: weak, strong, boiled over. Never says that he is hurt; the tea is finished, or your glass is on the top shelf.
- **Moves:** from the shoulders down only. His hands pour without him looking.
- **Wears:** a pale kurta with rolled sleeves, loose trousers, a checked gamchha round his neck. The broadest man in the village, with a round face and a moustache.
- **About Nikhil:** sorry for him. The first to speak up for him.
- **Moves him:** a complaint against his jalebi. He forgives slowly and shows it with cardamom.

### Raju, 30s, milk by cycle

- **Who:** late for everything since the road broke, and he says so to everyone. He was late before that too.
- **Wants:** a road, and that someone sees what he goes through.
- **Speaks:** fast, in complaints that turn into boasts. Numbers his potholes. Says "मेरी कमर" as if it were a witness.
- **Moves:** by cycle wherever possible. On foot he leans and fidgets, and falls silent when someone important looks.
- **Wears:** a striped shirt with the sleeves rolled, trousers turned up at the ankle so they stay out of the chain, rubber sandals. Lean, with a full moustache.
- **About Nikhil:** another one who will not mend the road.
- **Moves him:** the road, or being listened to in front of the MLA.

### Suman, 28, handpump mechanic

- **Who:** the only person here who finishes a job. Comes in from outside with her tools.
- **Wants:** the right length of pipe.
- **Speaks:** in feet and facts. No jokes, which is why hers are the best.
- **Moves:** kneels, works, wipes her hands, stands up when it is done.
- **Wears:** a kameez with the sleeves pushed up, a scarf at the neck, a cloth tied round the waist, narrow trousers, sandals. Hair tied back.
- **About Nikhil:** no opinion until he has decided.
- **Moves her:** the whole job. Half the money earns half a sentence.

### Kiran, 23, the bride

- **Who:** Shivnath and Savitri Devi's daughter, and as dry as her mother.
- **Wants:** to be married today, in whatever condition the road is.
- **Moves:** dances beside her father, or stands between those who quarrel.
- **Wears:** a wedding sari with a gold border, the end over her hair, a jewel on the forehead, bangles. Seen only on that evening.

### The MLA, 50s

- **Who:** the district's representative, once every few years.
- **Wants:** a photograph, and to be back in the car.
- **Speaks:** as if to a crowd, also to one person. Promises committees.
- **Moves:** waves before he looks. Never steps off the brick.
- **Wears:** a white kurta, a waistcoat, a white cloth over the shoulder, polished shoes. No party colours or symbol.
- **About Nikhil:** learns his name only if something went wrong.

### Mallika

- **Who:** Shivnath's buffalo and the calmest person in the village, unless scrubbed in anger.
- **Wants:** the pond.
- **In the story:** bolts after chapter 1, disappears before chapter 3, and is the one subject on which Shivnath listens.

## Still to come

The story works without these.

- **The pond:** a real way into the water. Today people are drawn walking in from the bank (`INTO` in `src/story.js`), and the player cannot follow them.
- **The road:** the holes lie on top of the lane as patches. A lane with real holes in it would look better.
- **Movement:** carrying a chair from one place to another, handing the pen or the letter from hand to hand, two people carrying a pipe together, knocking on the car window.
- **Voices:** the lines of chapters 2 to 7 have no recordings yet.
