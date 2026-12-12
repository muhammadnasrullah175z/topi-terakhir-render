import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { StoryboardShot } from "./shots/StoryboardShot";
import { WordCaptions } from "./captions/WordCaptions";
import { ChannelBrand } from "./overlays/ChannelBrand";
import sb from "./storyboard.json";
import type { Shot, Storyboard } from "./types";

const board = sb as unknown as Storyboard;

const Dissolve: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const f = useCurrentFrame();
  const opacity = frames > 0 ? interpolate(f, [0, frames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

/**
 * C-06c: shadow-lift grade for shots darker than the references. An SVG gamma transfer in sRGB space raises mids and shadows
 * while 0 stays black and 1 stays white (no clipped highlights). Captions and brand sit outside the grade.
 */
// C-01 (penyeru-kota CHECK 1, visual_gap FAIL): every shot also gets the channel base grade, a mid lift and a saturation
// boost measured against the references (gamma 0.85, saturate 1.3). The per-shot gamma multiplies on top.
// C2-01 (CHECK 2: saturation .384 < .407, detail .130 < .148): stronger saturation plus a light unsharp kernel.
const BASE_GAMMA = 0.85, BASE_SAT = 1.55, SHARP = 0.3; // C4-01: stone mortar pulled saturation to .403
const Graded: React.FC<{ gamma?: number; children: React.ReactNode }> = ({ gamma, children }) => {
  const g = Math.round((gamma && gamma < 0.999 ? gamma : 1) * BASE_GAMMA * 1000) / 1000;
  const id = `grade-${Math.round(g * 1000)}`;
  return (
    <AbsoluteFill>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={id} colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncR type="gamma" amplitude={1} exponent={g} offset={0} />
            <feFuncG type="gamma" amplitude={1} exponent={g} offset={0} />
            <feFuncB type="gamma" amplitude={1} exponent={g} offset={0} />
          </feComponentTransfer>
          <feColorMatrix type="saturate" values={String(BASE_SAT)} />
          <feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix={`0 ${-SHARP} 0 ${-SHARP} ${1 + 4 * SHARP} ${-SHARP} 0 ${-SHARP} 0`} />
        </filter>
      </svg>
      <AbsoluteFill style={{ filter: `url(#${id})` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Narration-driven music ducking: the music sits at musicBase in pauses and drops by duckGain while anyone speaks,
 * ramping down over attackFrames before a speech span and back up over releaseFrames after it. Never a fixed volume.
 */
const musicGain = (f: number) => {
  const a = board.audio ?? {}; const base = a.musicBase ?? 0.32, duck = a.duckGain ?? 0.4, att = a.attackFrames ?? 6, rel = a.releaseFrames ?? 12;
  let e = 0;
  for (const [s, end] of a.speechSpans ?? []) {
    if (f >= s && f <= end) { e = 1; break; }
    if (f < s && f >= s - att) e = Math.max(e, 1 - (s - f) / att);
    if (f > end && f <= end + rel) e = Math.max(e, 1 - (f - end) / rel);
  }
  const fadeIn = Math.min(1, f / 9);
  return base * fadeIn * (1 - e * (1 - duck));
};

export const Video: React.FC = () => {
  const fps = board.fps, d = board.dissolveFrames;
  const done = board.shots.filter((s) => s.status === "DONE");
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {done.map((s: Shot, i, arr) => {
        const prev = arr[i - 1];
        const overlap = prev && prev.transition_out === "dissolve" ? d : 0;
        const from = Math.round(s.start * fps) - overlap;
        const dur = Math.round(s.duration * fps) + overlap;
        return (
          <Sequence key={s.id} from={from} durationInFrames={dur} name={`${s.id} ${s.purpose}`}>
            <Dissolve frames={overlap}><Graded gamma={s.grade}><StoryboardShot shot={s} board={board} lead={overlap} /></Graded></Dissolve>
          </Sequence>
        );
      })}
      {board.captions && <WordCaptions captions={board.captions} yAt={(f) => board.shots.find((s) => f >= Math.round(s.start * fps) && f < Math.round((s.start + s.duration) * fps))?.captionY} />}
      <ChannelBrand outroFrom={board.episode.outro?.fromFrame ?? board.episode.durationInFrames - 60} />
      {/* one narration file per part, placed at the part's first shot */}
      {(board.audio?.vo ?? []).map((file, i) => {
        const first = board.shots.find((s) => s.part === i + 1);
        return first ? <Sequence key={file} from={Math.round(first.start * fps)}><Audio src={staticFile(`audio/${file}`)} /></Sequence> : null;
      })}
      {board.audio?.music && <Audio src={staticFile(`audio/${board.audio.music}`)} volume={(f) => musicGain(f)} />}
      {/* continuous location ambience bed: frame 0 → last frame, no silent gap (guide 12, M-013) */}
      {board.audio?.ambience && <Audio src={staticFile(`audio/${board.audio.ambience.file}`)} volume={board.audio.ambience.volume} />}
      {/* action-synced SFX, each at its exact frame */}
      {(board.audio?.sfx ?? []).map((x, i) => (
        <Sequence key={`${x.name}-${i}`} from={x.from} durationInFrames={x.durationInFrames} name={`sfx ${x.name}`}>
          <Audio src={staticFile(`audio/sfx/${x.file}`)} volume={x.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
