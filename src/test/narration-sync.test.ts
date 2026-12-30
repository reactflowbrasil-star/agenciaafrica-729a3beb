import { describe, expect, it } from "vitest";
import { getNarrationFrame } from "@/lib/narration";

describe("Narration closing sentence timing", () => {
  it("finishes short words before the following word starts", () => {
    const frame = getNarrationFrame(30.315);
    expect(frame.fullText.slice(0, frame.typed)).toBe("Muito prazer, somos a");
  });

  it("finishes agência before África begins at 30.48 seconds", () => {
    const frame = getNarrationFrame(30.46);
    expect(frame.fullText.slice(0, frame.typed)).toBe("Muito prazer, somos a agência");
  });

  it("finishes the closing phrase before the audio ends at 30.85 seconds", () => {
    const frame = getNarrationFrame(30.75);
    expect(frame.fullText.slice(0, frame.typed)).toBe("Muito prazer, somos a agência África.");
  });

  it("does not reveal the final phrase before its recorded start", () => {
    expect(getNarrationFrame(29.79).fullText).toBe("porque quem respeita a propaganda honra a sua história.");
  });

  it("keeps the final word ahead of the end of a shorter encoded narration", () => {
    const mediaDuration = 29.4;
    const frame = getNarrationFrame(mediaDuration * 0.999, mediaDuration);
    expect(frame.fullText.slice(0, frame.typed)).toBe("Muito prazer, somos a agência África.");
  });


  it("ignores a reported duration that cannot belong to the narration", () => {
    const frame = getNarrationFrame(21.2, 90);
    expect(frame.phraseIndex).toBe(6);
    expect(frame).toEqual(getNarrationFrame(21.2));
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
    expect(frame.words[0]?.start).toBe(0.2);
    expect(frame.words.map((word) => word.progress)).toEqual([
      1,
      1,
      expect.closeTo(0.364, 2),
      0,
      0,
    ]);
    expect(frame.words[4]?.end).toBeGreaterThan(frame.words[4]?.start ?? 0);
  });

  it("keeps a word hidden until its recorded start", () => {
    const frame = getNarrationFrame(0.95);
    expect(frame.words.map((word) => word.progress)).toEqual([1, 0, 0, 0, 0]);
    expect(frame.fullText.slice(0, frame.typed)).toBe("Nascemos");
  });

  it("fades each word inside its own slot instead of jumping to the next one", () => {
    const start = 1.25;
    const end = start + (1.95 - start) * 0.98;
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
