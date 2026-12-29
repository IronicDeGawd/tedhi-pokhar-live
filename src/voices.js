// Who speaks with which Bulbul voice, and which lines are known in advance. Those are voiced once by tools/voices.mjs and shipped as files in public/voice/.
export const VOICE = { pintu: ['sunny', 1.1, 'पिंटू, पंचायत सहायक'], anchor: ['kavya', 1.2, 'कसम से न्यूज़, स्टूडियो'],
  shivnath: ['ratan', 0.95, 'शिवनाथ जी'], savitri: ['roopa', 0.95, 'सावित्री देवी, प्रधान'], gupta: ['vijay', 1, 'गुप्ता जी, टेंट हाउस'], girdhari: ['anand', 0.95, 'गिरधारी, चाय वाले'], raju: ['mohit', 1.15, 'राजू, दूध वाला'],
  mla: ['kabir', 0.95, 'विधायक जी'], suman: ['shreya', 1.05, 'सुमन, हैंडपंप मिस्त्री'], kiran: ['ishita', 1.05, 'किरण, शिवनाथ जी की बेटी'],
  phool: ['gokul', 1.05, 'फूलचंद, सब्ज़ी वाले'] };

// Every line in public/village/talk.json: [text, speaker, pace].
const asVoice = ([who, text]) => [text, VOICE[who][0], VOICE[who][1]];
export const smallTalk = t => [...t.greet.map(g => [g.who, g.line]), ...t.chats.flatMap(c => c.lines)].map(asVoice), voiceOf = lines => lines.map(asVoice); // what can be said at any moment, and the recordings of one scene
export const talkLines = t =>[...Object.values(t.scenes).flat(), ...t.greet.map(g => [g.who, g.line]), ...t.chats.flatMap(c => c.lines)].map(([who, text]) => [text, VOICE[who][0], VOICE[who][1]]);

// The file name comes from the words, the voice and the pace, so a changed line can never play an old recording.
export function voiceFile(text, speaker, pace) {
  let h = 0x811c9dc5; for (const b of new TextEncoder().encode(`${speaker}|${pace}|${text}`)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return `voice/${speaker}-${h.toString(16).padStart(8, '0')}.mp3`;
}

// Every written line of an episode, in the order it can be heard: [text, speaker, pace].
export function lines(ep) {
  const [speaker, pace] = VOICE[ep.speaker], all = [...ep.problem, ...Object.values(ep.letter || {}), ...Object.values(ep.recall || {}), ep.ask, ...ep.clarify, ...Object.values(ep.choices).flatMap(c => [c.sure, c.react]), ep.after, ...Object.values(ep.choices).flatMap(c => c.gossip)];
  return all.filter(Boolean).map(text => [text, speaker, pace]);
}
