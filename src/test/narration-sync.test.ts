import { describe, expect, it } from "vitest";
import { NARRATION, NARRATION_EMPHASIS, getNarrationFrame } from "@/lib/narration";

describe("Narration closing sentence timing", () => {
  it("finishes short words before the following word starts", () => {
    const frame = getNarrationFrame(29.6);
    expect(frame.fullText.slice(0, frame.typed)).toBe("Muito prazer, somos a");
  });

  it("finishes agência before África begins at 30.18 seconds", () => {
    const frame = getNarrationFrame(30.16);
    expect(frame.fullText.slice(0, frame.typed)).toBe("Muito prazer, somos a agência");
  });

  it("finishes the closing phrase before the audio ends at 30.85 seconds", () => {
    const frame = getNarrationFrame(30.5);
    expect(frame.fullText.slice(0, frame.typed)).toBe("Muito prazer, somos a agência África.");
  });

  it("does not reveal the final phrase before its recorded start", () => {
    expect(getNarrationFrame(28.05).fullText).toBe("porque quem respeita a propaganda honra a sua história.");
  });

});

describe("Narration word cues", () => {
  it("returns one cue per word with its own slot and reveal progress", () => {
    const frame = getNarrationFrame(1.5);
    expect(frame.phraseIndex).toBe(0);
    expect(frame.words.map((word) => word.word)).toEqual([
      "Nascemos",
      "para",
      "desafiar",
      "a",
      "mesmice.",
    ]);
    expect(frame.words[0]?.start).toBe(0.09);
    expect(frame.words.map((word) => word.progress)).toEqual([
      1,
      1,
      expect.closeTo(0.706, 2),
      0,
      0,
    ]);
    expect(frame.words[4]?.end).toBeGreaterThan(frame.words[4]?.start ?? 0);
  });

  it("keeps a word hidden until its recorded start", () => {
    const frame = getNarrationFrame(0.12);
    expect(frame.words.map((word) => word.progress > 0)).toEqual([true, false, false, false, false]);
    expect(frame.fullText.slice(0, frame.typed)).toBe("N");
  });

  it("fades each word inside its own slot instead of jumping to the next one", () => {
    const start = 0.96;
    const end = start + (1.74 - start) * 0.98;
    const middle = getNarrationFrame(start + (end - start) / 2);
    expect(middle.words[2]?.progress).toBeGreaterThan(0.4);
    expect(middle.words[2]?.progress).toBeLessThan(0.6);
    expect(middle.words[3]?.progress).toBe(0);
  });

  it("reports the overall cue position for the intro progress line", () => {
    expect(getNarrationFrame(0).progress).toBe(0);
    const middle = getNarrationFrame(15);
    expect(middle.progress).toBeGreaterThan(0);
    expect(middle.progress).toBeLessThan(1);
    expect(getNarrationFrame(31).progress).toBe(1);
  });

  it("returns an empty frame before the first cue", () => {
    const frame = getNarrationFrame(0);
    expect(frame).toMatchObject({ fullText: "", typed: 0, phraseIndex: -1, words: [] });
  });
});

describe("Narration cue table", () => {
  // Onsets measured from /audio/africa-narracao.mp3 by forced alignment.
  const measuredPhraseStarts = [0.09, 3.01, 6.63, 9.36, 13.32, 16.77, 21.09, 24.63, 28.11];

  it("starts each phrase within 150ms of the recorded voice", () => {
    expect(NARRATION).toHaveLength(measuredPhraseStarts.length);
    NARRATION.forEach((phrase, index) => {
      expect(Math.abs((phrase[0]?.[1] ?? 0) - measuredPhraseStarts[index]!)).toBeLessThanOrEqual(0.15);
    });
  });

  it("keeps word cues strictly increasing across the whole narration", () => {
    const starts = NARRATION.flat().map(([, start]) => start);
    starts.slice(1).forEach((start, index) => expect(start).toBeGreaterThan(starts[index]!));
  });

  it("ends the timeline before the recording does", () => {
    const last = NARRATION.at(-1)!.at(-1)![1];
    expect(last + 0.25).toBeLessThan(30.85);
  });
});

describe("Narration emphasis", () => {
  it("points every accent at a word that exists", () => {
    Object.entries(NARRATION_EMPHASIS).forEach(([phraseIndex, indices]) => {
      const phrase = NARRATION[Number(phraseIndex)];
      expect(phrase).toBeDefined();
      indices.forEach((index) => expect(phrase?.[index]).toBeDefined());
    });
  });

  it("marks at least one word per phrase", () => {
    NARRATION.forEach((_, index) => {
      expect(NARRATION_EMPHASIS[index]?.length ?? 0).toBeGreaterThan(0);
    });
  });
});
