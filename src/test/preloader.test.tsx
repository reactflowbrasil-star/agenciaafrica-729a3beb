import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PRELOADER_EXIT_MS, Preloader } from "@/components/layout/Preloader";

// The preloader must always release the page: a stuck overlay would block the
// "Iniciar" button and make the whole briefing unreachable.
describe("Preloader", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("counts to 100 and unmounts itself", () => {
    vi.useFakeTimers();
    const onDone = vi.fn();

    render(<Preloader onDone={onDone} />);
    expect(screen.getByRole("status")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1200);
    });
    act(() => {
      vi.advanceTimersByTime(PRELOADER_EXIT_MS + 80);
    });

    expect(screen.queryByRole("status")).toBeNull();
    expect(onDone).toHaveBeenCalledOnce();
  });
});
