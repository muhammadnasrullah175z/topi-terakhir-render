import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { ShotCamera } from "../engine/camera";
import { ShotDOF } from "../engine/dof";
import { LightingRig } from "../engine/lighting/rigs";
import { KITS } from "../engine/environments/registry";
import { Character2D } from "../engine/characters/Character2D";
import { CloseFlame } from "./StoryProps";
import { AlarmClock, Coins, KnockPole3D, Peas, WindowWake } from "../engine/props/knocker";
import type { Shot, Storyboard } from "../types";

/** Generic shot: everything comes from the storyboard entry. Kit time = episode time, extras = shot time. */
export const StoryboardShot: React.FC<{ shot: Shot; board: Storyboard; lead?: number }> = ({ shot, board, lead = 0 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const shotFrames = Math.round(shot.duration * fps);
  const t = (frame - lead) / fps;
  const u = Math.min(1, Math.max(0, shotFrames > 1 ? (frame - lead) / (shotFrames - 1) : 0));
  const kit = KITS[shot.environment.kit];
  if (!kit) throw new Error(`Unknown environment kit "${shot.environment.kit}"`);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} shadows
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace, preserveDrawingBuffer: true }}
        camera={{ fov: shot.camera.fov, position: shot.camera.path[0] }}>
        <ShotCamera def={shot.camera} u={u} t={t} />
        <ShotDOF def={shot.camera} u={u} scale={shot.scale} />
        <LightingRig name={shot.lighting} t={t} />
        <kit.Component seed={shot.environment.seed} t={t + shot.start} props={shot.environment.props} />
        {(shot.extras ?? []).map((x, i) => {
          if (x.type === "knock_pole") return <KnockPole3D key={i} p={x.p} top={x.top ?? x.p} t={t} taps={x.taps} raise={x.raise} />;
          if (x.type === "window_wake") return <WindowWake key={i} p={x.p} t={t} on={x.on ?? 0} head={x.head ?? true} />;
          if (x.type === "peas") return <Peas key={i} p={x.p} top={x.top ?? x.p} t={t} times={x.times ?? []} />;
          if (x.type === "coins") return <Coins key={i} p={x.p} t={t} times={x.times ?? []} />;
          if (x.type === "alarm_clock") return <AlarmClock key={i} p={x.p} t={t} ring={x.ring} broken={x.broken} stopAt={x.stopAt} scale={x.size ?? 1} />;
          if (x.type === "flame") return <CloseFlame key={i} p={x.p} t={t} window={x.window} size={x.size} color={x.color} />;
          if (x.type === "glow") return <pointLight key={i} position={x.p} intensity={x.intensity ?? 3} distance={6} decay={2} color={x.color ?? "#ffb060"} />;
          return null;
        })}
        {shot.characters.map((c) => {
          const def = board.characters.find((d) => d.id === c.id);
          if (!def) throw new Error(`Character "${c.id}" not defined`);
          const talking = Boolean(c.talking) && (c.talkUntil === undefined || t < c.talkUntil) && (c.talkFrom === undefined || t >= c.talkFrom);
          return <Character2D key={c.id} def={def} shot={{ ...c, talking }} t={t} groundY={kit.groundY} />;
        })}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
