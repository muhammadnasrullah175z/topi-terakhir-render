import React from "react";
import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";

type Cap = { text: string; from: number; durationInFrames: number; emphasis?: boolean; y?: number };

const Word: React.FC<{ cap: Cap }> = ({ cap }) => {
  const f = useCurrentFrame(); const { fps, width } = useVideoConfig();
  const s = 0.85 + 0.15 * spring({ frame: f, fps, config: { damping: 12, stiffness: 300 }, durationInFrames: 4 });
  const size = (cap.emphasis ? 84 : 72) * (width / 1080);
  return (
    <div style={{ position: "absolute", top: `${(cap.y ?? 0.7) * 100}%`, width: "100%", textAlign: "center", transform: `translateY(-50%) scale(${s})`,
      fontFamily: "Montserrat, Poppins, Arial Black, sans-serif", fontWeight: 900, fontSize: size, color: cap.emphasis ? "#FFE14D" : "#fff",
      WebkitTextStroke: `${size * 0.1}px #000`, paintOrder: "stroke fill", textShadow: `0 ${size * 0.06}px ${size * 0.08}px rgba(0,0,0,0.6)` }}>
      {cap.text}
    </div>
  );
};

/** One word at a time, hard swap, pop-in (guides/12). Input from scripts/word_captions.py. */
/** y: vertical centre as a fraction of the frame; a shot can lower it (storyboard captionY) so a word never covers a face in CU. */
export const WordCaptions: React.FC<{ captions: Cap[]; yAt?: (frame: number) => number | undefined }> = ({ captions, yAt }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {captions.map((c, i) => <Sequence key={i} from={c.from} durationInFrames={c.durationInFrames} layout="none"><Word cap={{ ...c, y: c.y ?? yAt?.(c.from) }} /></Sequence>)}
  </AbsoluteFill>
);
