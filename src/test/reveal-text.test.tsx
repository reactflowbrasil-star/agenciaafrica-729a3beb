import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RevealText } from "@/components/motion/RevealText";

describe("RevealText", () => {
  it("exposes the full sentence to assistive tech while splitting words", () => {
    render(<RevealText as="h1" text="Criatividade que move negócios." play={false} />);

    const heading = screen.getByRole("heading", { name: "Criatividade que move negócios." });
    expect(heading).toHaveAttribute("data-play", "false");
    expect(heading.querySelectorAll(".africa-reveal-word")).toHaveLength(4);
    expect(heading.querySelector("[aria-hidden='true']")).not.toBeNull();
  });

  it("keeps words masked until playback is enabled", () => {
    const { rerender } = render(<RevealText text="O futuro não espera." play={false} />);
    expect(screen.getByText("O futuro não espera.", { selector: ".sr-only" })).toBeInTheDocument();

    rerender(<RevealText text="O futuro não espera." play />);
    expect(
      screen.getByText("O futuro não espera.", { selector: ".sr-only" }).parentElement,
    ).toHaveAttribute("data-play", "true");
  });
});
