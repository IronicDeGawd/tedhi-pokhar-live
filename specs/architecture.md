# Architecture

How Tedhi Pokhar Live fits together. **Solid boxes are built. Dashed boxes are planned**, as of 28 December 2026.

## 1. The parts

```mermaid
flowchart TB
  subgraph B["Player's browser"]
    direction LR
    M["Microphone"] --> G["Game: src/<br/>3D village, walking,<br/>cameras, map"]
    F["Stored voices: public/voice/<br/>made once with Bulbul"] --> G
    G <--> E["Village brain: village/<br/>clock, routines, facts,<br/>rules, events"]
  end
  subgraph S["Our server: server/ (holds the key)"]
    A["/api/answer<br/>what did the player mean?"]
    T["/api/tell<br/>a villager's live line"]
    D["/api/direct<br/>which event fits best?"]
  end
  subgraph V["Sarvam"]
    SA["Saaras<br/>speech to text"]
    PR["Prism<br/>picks the meaning"]
    BU["Bulbul<br/>text to speech"]
    LL["Sarvam 105B<br/>words and picks"]
  end
  B -- "recording" --> A
  B -- "who speaks, and the facts" --> T
  B -- "events that are possible" --> D
  A --> SA
  A --> PR
  T --> BU
  T --> LL
  D --> LL
  classDef plan stroke-dasharray:6 4,fill:#fff3d6,stroke:#b7791f,color:#4a3208
  classDef done fill:#e3f1e5,stroke:#2f7d3a,color:#14331a
  class G,M,F,A,SA,PR,BU done
  class E,T,D,LL plan
```

- The browser never sees the Sarvam key. It talks only to our server.
- The village brain is plain code, so it can play thousands of games in a test without a browser.
- The same server also hands out the built game, so there is one program to host.

## 2. The player speaks

```mermaid
flowchart TD
  P["Player holds Space and speaks"] --> SA["Saaras writes down the words"]
  SA --> PR["Prism scores each possible choice"]
  PR --> Q{"How sure?"}
  Q -- "60% or more, and clearly ahead" --> C["Choice accepted"]
  Q -- "about half" --> H["Pintu: did you mean this?"]
  Q -- "low, or off topic" --> R["Pintu: I did not understand, say it again"]
  H -- "yes" --> C
  H -- "no" --> R
  R --> P
  C --> F["Facts in the village change"]
  F --> L["105B words Pintu's reply to what was really said"]
  L --> BU["Bulbul speaks it"]
  L -- "slow or wrong" --> W["The written line and its stored voice"]
  classDef plan stroke-dasharray:6 4,fill:#fff3d6,stroke:#b7791f,color:#4a3208
  classDef done fill:#e3f1e5,stroke:#2f7d3a,color:#14331a
  class P,SA,PR,Q,C,R,W done
  class H,F,L,BU plan
```

## 3. One decision spreads through the village

```mermaid
flowchart TD
  D["You put the 200 chairs outside"] --> N["Evening: Shivnath hears of it at the tea stall"]
  N --> A["He is proud, so his anger rises"]
  A --> R["Next morning: he follows his upset routine<br/>and washes his buffalo Mallika roughly"]
  R --> T["Mallika's temper rises"]
  T --> X{"Do they cross in the lane?"}
  C["Raju cycles down the lane at 8, as every day"] --> X
  W["Weather and chance"] --> X
  X -- "yes" --> K["Crash at the tea stall<br/>Raju and Girdhari fight over the glasses"]
  X -- "no" --> O["An ordinary morning. The anger slowly fades"]
  K --> F["New facts: stall broken, Girdhari upset"]
  F --> Z["They change what can happen next"]
  classDef seen fill:#dbe9f8,stroke:#2b5f9e,color:#12304f
  classDef hidden stroke-dasharray:6 4,fill:#f3f0ea,stroke:#8a8172,color:#3d382f
  class D,K,O,C seen
  class N,A,R,T,X,W,F,Z hidden
```

Blue is what the player can see. Grey happens whether or not anyone is watching. Today the chain runs from the chairs to the rough bath and the crash, always the same way. The anger, the weather and the chance in between are planned.

## Who decides what

| Question | Decided by | Never decided by |
|---|---|---|
| What did the player mean? | Prism, from written choices only | 105B |
| What changes in the village? | Rules in `village/` | Any model |
| What could happen now? | Rules, routines, weather and chance | Any model |
| Which of those fits the story best? | 105B, from a list the code gives it | |
| How is it told? | 105B, from facts the code gives it | |
| What if a model is slow or wrong? | The code's own pick and the written line | |
