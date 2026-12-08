import React from "react";
import { Composition } from "remotion";
import { Video } from "./Video";
import { StoryboardShot } from "./shots/StoryboardShot";
import sb from "./storyboard.json";
import type { Storyboard } from "./types";

const board = sb as unknown as Storyboard;
const total = board.episode.durationInFrames;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Main" component={Video} durationInFrames={total} fps={board.fps} width={board.width} height={board.height} />
    {board.shots.map((s) => (
      <Composition key={s.id} id={`Shot-${s.id}`} component={StoryboardShot as React.FC<any>} defaultProps={{ shot: s, board }}
        durationInFrames={Math.round(s.duration * board.fps)} fps={board.fps} width={board.width} height={board.height} />
    ))}
  </>
);
