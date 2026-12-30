import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Route } from "@/routes/index";

const Intro = Route.options.component as unknown as ComponentType;

// The voice-over and the looping soundtrack must both start from the same tap
// on "Iniciar": browsers refuse audible playback no gesture produced.
describe("Briefing intro audio", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("starts the soundtrack and the narration together when Iniciar is clicked", async () => {
    const played: HTMLMediaElement[] = [];
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      played.push(this);
      return Promise.resolve();
    });

    render(<Intro />);

    expect(played).toHaveLength(0);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Iniciar" }));
    });

    const [soundtrack, narration] = Array.from(document.querySelectorAll("audio"));
    expect(soundtrack).toBeDefined();
    expect(narration).toBeDefined();
    expect(played).toContain(soundtrack);
    expect(played).toContain(narration);

    // The soundtrack steps down under the voice; the voice keeps full level.
    const bed = soundtrack?.volume ?? 0;
    const voice = narration?.volume ?? 0;
    expect(bed).toBeGreaterThan(0);
    expect(voice).toBeCloseTo(1);
    expect(20 * Math.log10(bed / voice)).toBeLessThan(-10);
  });

  it("lifts the soundtrack back up when the voice-over ends", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());

    render(<Intro />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Iniciar" }));
    });

    const [soundtrack, narration] = Array.from(document.querySelectorAll("audio"));
    // play() is stubbed, so tell the element it is running like a real one would.
    Object.defineProperty(soundtrack!, "paused", { configurable: true, get: () => false });
    const ducked = soundtrack!.volume;

    await act(async () => {
      fireEvent.ended(narration!);
      await new Promise((resolve) => setTimeout(resolve, 300));
    });

    expect(soundtrack!.volume).toBeGreaterThan(ducked);
  });
});
