// Who speaks with which Bulbul voice, and which lines are known in advance. Those are voiced once by tools/voices.mjs and shipped as files in public/voice/.
export const VOICE = { pintu: ['sunny', 1.1, 'पिंटू, पंचायत सहायक'], anchor: ['kavya', 1.2, 'कसम से न्यूज़, स्टूडियो'] };

// The file name comes from the words, the voice and the pace, so a changed line can never play an old recording.
export function voiceFile(text, speaker, pace) {
  let h = 0x811c9dc5; for (const b of new TextEncoder().encode(`${speaker}|${pace}|${text}`)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return `voice/${speaker}-${h.toString(16).padStart(8, '0')}.mp3`;
}

// Every written line of an episode, in the order it can be heard: [text, speaker, pace].
export function lines(ep) {
  const [speaker, pace] = VOICE[ep.speaker], all = [...ep.problem, ep.ask, ...ep.clarify, ...Object.values(ep.choices).map(c => c.react), ep.after, ...Object.values(ep.choices).flatMap(c => c.gossip)];
  return all.filter(Boolean).map(text => [text, speaker, pace]);
}
