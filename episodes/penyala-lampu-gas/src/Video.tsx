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
            <Dissolve frames={overlap}><StoryboardShot shot={s} board={board} lead={overlap} /></Dissolve>
          </Sequence>
        );
      })}
      {board.captions && <WordCaptions captions={board.captions} />}
      <ChannelBrand outroFrom={board.episode.outro?.fromFrame ?? board.episode.durationInFrames - 60} />
      {/* one narration file per part, placed at the part's first shot */}
      {(board.audio?.vo ?? []).map((file, i) => {
        const first = board.shots.find((s) => s.part === i + 1);
        return first ? <Sequence key={file} from={Math.round(first.start * fps)}><Audio src={staticFile(`audio/${file}`)} /></Sequence> : null;
      })}
      {board.audio?.music && <Audio src={staticFile(`audio/${board.audio.music}`)} volume={board.audio.musicVolume ?? 0.15} />}
    </AbsoluteFill>
  );
};
