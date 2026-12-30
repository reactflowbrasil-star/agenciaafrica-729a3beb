import { Fragment, type CSSProperties, type ElementType } from "react";

import { cn } from "@/lib/utils";

type RevealTextProps = {
  text: string;
  as?: ElementType;
  className?: string;
  /** Extra delay before the first word, in ms. */
  delay?: number;
  /** Delay between consecutive words, in ms. */
  stagger?: number;
  /** When false the words stay masked; toggling to true replays the reveal. */
  play?: boolean;
};

/**
 * Word-by-word mask reveal. The accessible text is rendered once, so screen
 * readers never read the split spans.
 */
export function RevealText({
  text,
  as: Tag = "span",
  className,
  delay = 0,
  stagger = 52,
  play = true,
}: RevealTextProps) {
  const words = text.split(" ").filter(Boolean);

  return (
    <Tag className={cn("africa-reveal", className)} data-play={play ? "true" : "false"}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <Fragment key={`${word}-${index}`}>
            <span
              className="africa-reveal-word"
              style={
                {
                  "--reveal-index": index,
                  "--reveal-delay": `${delay}ms`,
                  "--reveal-stagger": `${stagger}ms`,
                } as CSSProperties
              }
            >
              <span>{word}</span>
            </span>
            {index < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
