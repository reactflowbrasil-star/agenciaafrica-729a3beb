/* Narration phrases; each word carries its start time (seconds) in the voice-over audio. */
export type NarrationWordFrame = {
  word: string;
  start: number;
  end: number;
  /** Reveal progress within the word's own slot, from 0 to 1. */
  progress: number;
};

export type NarrationFrame = {
  fullText: string;
  typed: number;
  phraseIndex: number;
  words: NarrationWordFrame[];
  /** Overall position on the cue timeline, from 0 to 1. */
  progress: number;
};

// Reveal each word within its actual slot, including very short final words.
// The cues are measured from the exact file that ships in /public/audio, so the
// audio clock is used as-is: rescaling it against the media duration only ever
// adds drift.
export function getNarrationFrame(time: number): NarrationFrame {
  const lastPhrase = NARRATION[NARRATION.length - 1];
  const lastWordStart = lastPhrase?.[lastPhrase.length - 1]?.[1] ?? 0;
  const timelineEnd = lastWordStart + 0.25;
  const cueTime = time;
  const progress = Math.min(1, Math.max(0, cueTime / timelineEnd));
  let phraseIndex = -1;
  NARRATION.forEach((phrase, index) => {
    if ((phrase[0]?.[1] ?? Infinity) <= cueTime) phraseIndex = index;
  });
  const phrase = NARRATION[phraseIndex];
  if (!phrase) return { fullText: "", typed: 0, phraseIndex: -1, words: [], progress };

  let typed = 0;
  let offset = 0;
  const words = phrase.map(([word, start], index): NarrationWordFrame => {
    const next = phrase[index + 1]?.[1] ?? NARRATION[phraseIndex + 1]?.[0]?.[1] ?? start + 0.25;
    // Never impose a minimum duration: the closing sentence has 30ms slots.
    // Finish slightly before the next word, rather than trailing the voice.
    const duration = Math.max(0, (next - start) * 0.98);
    const wordProgress =
      cueTime <= start ? 0 : duration > 0 ? Math.min(1, (cueTime - start) / duration) : 1;
    if (cueTime >= start) typed = offset + Math.ceil(word.length * wordProgress);
    offset += word.length + 1;
    return { word, start, end: start + duration, progress: wordProgress };
  });
  return { fullText: phrase.map(([word]) => word).join(" "), typed, phraseIndex, words, progress };
}


// Word onsets measured from the served voice-over (forced alignment), so the
// reveal cannot drift from the recording.
export const NARRATION: [string, number][][] = [
  [["Nascemos", 0.09], ["para", 0.69], ["desafiar", 0.96], ["a", 1.74], ["mesmice.", 2.05]],
  [["Ideias", 3.01], ["frescas,", 3.48], ["execuções", 4.59], ["corajosas,", 5.28]],
  [["onde", 6.63], ["a", 6.84], ["cultura", 6.9], ["encontra", 7.68], ["os", 8.08], ["negócios.", 8.28]],
  [["Inquietos", 9.36], ["por", 9.99], ["natureza,", 10.17], ["provocadores", 11.22], ["por", 12.18], ["vocação.", 12.42]],
  [["O", 13.32], ["olhar", 13.43], ["da", 13.8], ["experiência,", 13.89], ["a", 15.0], ["alma", 15.16], ["de", 15.51], ["um", 15.6], ["estagiário.", 15.69]],
  [["Ginga", 16.77], ["brasileira", 17.25], ["no", 17.85], ["peito,", 18.03], ["ambição", 18.87], ["global", 19.35], ["nos", 19.89], ["passos.", 20.16]],
  [["Um", 21.09], ["templo", 21.24], ["erguido", 21.63], ["para", 22.14], ["quem", 22.35], ["acredita", 22.56], ["no", 23.22], ["poder", 23.34], ["das", 23.67], ["ideias,", 23.85]],
  [["porque", 24.63], ["quem", 24.93], ["respeita", 25.23], ["a", 25.7], ["propaganda", 25.87], ["honra", 26.67], ["a", 26.97], ["sua", 27.03], ["história.", 27.21]],
  [["Muito", 28.11], ["prazer,", 28.38], ["somos", 29.22], ["a", 29.58], ["agência", 29.67], ["África.", 30.18]],
];

/** Words that carry the sentence's weight; the intro lights them in the accent colour. */
export const NARRATION_EMPHASIS: Record<number, number[]> = {
  0: [2, 4],
  1: [3],
  2: [2, 5],
  3: [0, 3],
  4: [3, 8],
  5: [0, 4],
  6: [5, 9],
  7: [4, 8],
  8: [5],
};
