import React, { useMemo } from "react";
import * as THREE from "three";
import { hash, mulberry32 } from "../random";
import { ramp, Smoke, useBrickGeometry } from "./props";
import type { Vec3 } from "../../types";

/** Props for knocker-up (research R1–R12). Every motion is a pure function of t. */

const brass = <meshStandardMaterial color="#b8903e" metalness={0.85} roughness={0.3} />;

/** Canvas text sign (era signage, readable at medium shot scale – lesson F6). */
export const useSignTexture = (text: string, bg = "#1d3b2a", fg = "#e8d9a8", w = 1024, h = 192) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
  g.fillStyle = fg; g.font = `bold ${Math.round(h * 0.5)}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}, [text, bg, fg, w, h]);

/**
 * Twin-bell wind-up alarm clock. ring = [start, end] (shot-local s): hammer chatters between the bells and the
 * whole clock buzzes/walks. broken = the hand stops at stopAt and the hammer only twitches once (unreliable, R3).
 */
export const AlarmClock: React.FC<{ p: Vec3; t: number; ring?: [number, number]; broken?: boolean; stopAt?: number; scale?: number; rotY?: number; color?: string }> = ({ p, t, ring, broken, stopAt, scale = 1, rotY = 0, color = "#b8903e" }) => {
  const ringing = ring ? t >= ring[0] && t <= ring[1] : false;
  const buzz = ringing ? Math.sin(t * 140) : 0; const hop = ringing ? Math.abs(Math.sin(t * 70)) * 0.004 : 0;
  const tt = broken && stopAt !== undefined ? Math.min(t, stopAt) : t;
  const sec = -Math.floor(tt * 1) * (Math.PI / 30); // ticking seconds hand
  const twitch = broken && stopAt !== undefined && t > stopAt && t < stopAt + 0.25 ? Math.sin((t - stopAt) * 60) * 0.3 : 0;
  const body = <meshStandardMaterial color={color} metalness={0.8} roughness={0.32} />;
  return (
    <group position={[p[0], p[1] + hop, p[2]]} rotation-y={rotY} rotation-z={buzz * 0.03} scale={scale}>
      {/* drum case */}
      <mesh castShadow position={[0, 0.075, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.06, 0.06, 0.04, 32]} />{body}</mesh>
      <mesh position={[0, 0.075, 0.021]}><circleGeometry args={[0.052, 32]} /><meshStandardMaterial color="#f4ecd8" roughness={0.6} /></mesh>
      {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[Math.sin(k * Math.PI / 6) * 0.043, 0.075 + Math.cos(k * Math.PI / 6) * 0.043, 0.023]}><boxGeometry args={[0.004, k % 3 === 0 ? 0.01 : 0.006, 0.001]} /><meshBasicMaterial color="#222" /></mesh>)}
      <mesh position={[0, 0.075, 0.025]} rotation-z={-0.9}><boxGeometry args={[0.004, 0.06, 0.001]} /><meshBasicMaterial color="#111" /></mesh>
      <mesh position={[0, 0.075, 0.026]} rotation-z={0.6}><boxGeometry args={[0.005, 0.04, 0.001]} /><meshBasicMaterial color="#111" /></mesh>
      <mesh position={[0, 0.075, 0.027]} rotation-z={sec}><boxGeometry args={[0.0015, 0.05, 0.001]} /><meshBasicMaterial color="#a01818" /></mesh>
      {/* bells + hammer */}
      {[-1, 1].map((s) => <mesh key={s} castShadow position={[s * 0.04, 0.145, 0]} rotation-z={-s * 0.5}><sphereGeometry args={[0.028, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />{body}</mesh>)}
      <mesh position={[0, 0.145, 0]}><cylinderGeometry args={[0.003, 0.003, 0.03, 6]} />{brass}</mesh>
      <mesh position={[Math.sin(t * 120) * (ringing ? 0.022 : 0) + twitch * 0.02, 0.16, 0]}><sphereGeometry args={[0.008, 8, 8]} />{brass}</mesh>
      <mesh position={[0, 0.172, 0]}><torusGeometry args={[0.018, 0.003, 6, 16, Math.PI]} />{brass}</mesh>
      {/* feet */}
      {[-1, 1].map((s) => <mesh key={`f${s}`} castShadow position={[s * 0.04, 0.012, 0]}><sphereGeometry args={[0.012, 8, 8]} />{body}</mesh>)}
      {ringing && <mesh position={[0, 0.15, 0]}><ringGeometry args={[0.07 + ((t * 6) % 1) * 0.06, 0.075 + ((t * 6) % 1) * 0.06, 32]} /><meshBasicMaterial color="#fff2c0" transparent opacity={0.5 * (1 - ((t * 6) % 1))} depthWrite={false} /></mesh>}
    </group>
  );
};

/**
 * The knocker-up's long light pole (R5) in 3D for close shots: from the hand end p to the window point top.
 * raise = [from, to]: the knob rises from 1.2 m below to the glass; taps = knob hits the glass at those times.
 */
export const KnockPole3D: React.FC<{ p: Vec3; top: Vec3; t: number; taps?: number[]; raise?: [number, number] }> = ({ p, top, t, taps = [], raise }) => {
  const k = raise ? ramp(t, raise[0], raise[1]) : 1;
  // resting 0.12 m off the glass; swings in to touch it exactly at each tap time, then bounces back
  let back = taps.length ? 0.12 : 0;
  for (const tp of taps) { const d = t - tp; if (d > -0.15 && d <= 0) back = Math.min(back, 0.12 * (-d / 0.15)); else if (d > 0 && d < 0.12) back = Math.min(back, 0.12 * (d / 0.12)); }
  const a = new THREE.Vector3(...p); const goal = new THREE.Vector3(...top);
  const away = goal.clone().sub(a).normalize();
  const tip = goal.clone().add(new THREE.Vector3(0, -1.2 * (1 - k), 0)).sub(away.clone().multiplyScalar(back + 0.02));
  const len = a.distanceTo(tip); const mid = a.clone().add(tip).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(a).normalize());
  return (
    <group>
      <group position={mid} quaternion={q}>
        <mesh castShadow><cylinderGeometry args={[0.016, 0.022, len, 10]} /><meshStandardMaterial color="#b89a5e" roughness={0.7} /></mesh>
        {Array.from({ length: Math.floor(len / 0.45) }, (_, i) => <mesh key={i} position={[0, -len / 2 + 0.3 + i * 0.45, 0]}><cylinderGeometry args={[0.024, 0.024, 0.02, 10]} /><meshStandardMaterial color="#8a6d3a" roughness={0.7} /></mesh>)}
      </group>
      {/* knob + wire tassel at the business end */}
      <mesh castShadow position={tip.toArray() as Vec3}><sphereGeometry args={[0.035, 14, 10]} /><meshStandardMaterial color="#3a2a18" roughness={0.6} /></mesh>
      {[-1, 0, 1].map((s) => <mesh key={s} position={[tip.x + s * 0.012, tip.y - 0.05, tip.z]} rotation-z={s * 0.3}><cylinderGeometry args={[0.002, 0.002, 0.08, 4]} /><meshStandardMaterial color="#555" metalness={0.8} /></mesh>)}
    </group>
  );
};

/** A bedroom window that wakes: warm lamp light fades in over the pane at `on`, a head silhouette appears (R6). */
export const WindowWake: React.FC<{ p: Vec3; t: number; on: number; head?: boolean; w?: number; h?: number; rotY?: number }> = ({ p, t, on, head = true, w = 0.85, h = 1.5, rotY = 0 }) => {
  const k = ramp(t, on, on + 0.35); const hk = ramp(t, on + 0.3, on + 0.8);
  if (k <= 0.001) return null;
  return (
    <group position={p} rotation-y={rotY}>
      <mesh position={[0, 0, 0.005]}><planeGeometry args={[w, h]} /><meshBasicMaterial color="#ffc677" transparent opacity={0.95 * k} toneMapped={false} /></mesh>
      {head && hk > 0 && <group position={[0.05, -0.25 + 0.2 * hk, 0.01]}>
        <mesh><circleGeometry args={[0.17, 32]} /><meshBasicMaterial color="#2a1c14" transparent opacity={0.9 * hk} /></mesh>
        <mesh position={[0, -0.33, 0]}><planeGeometry args={[0.42, 0.34]} /><meshBasicMaterial color="#2a1c14" transparent opacity={0.9 * hk} /></mesh>
      </group>}
      <mesh position={[0, 0, 0.012]}><boxGeometry args={[w, 0.04, 0.01]} /><meshStandardMaterial color="#e6dfcf" /></mesh>
      <pointLight position={[0, 0, 0.6]} intensity={2.2 * k} distance={6} decay={2} color="#ffb860" />
    </group>
  );
};

/** Dried peas (R7): each launched at times[i] from p, flying a short arc to top, bouncing off the glass. */
export const Peas: React.FC<{ p: Vec3; top: Vec3; t: number; times: number[] }> = ({ p, top, t, times }) => (
  <>{times.map((t0, i) => {
    const u = (t - t0) / 0.32; if (u < 0 || u > 1.6) return null;
    const a = new THREE.Vector3(...p), b = new THREE.Vector3(...top);
    let pos: THREE.Vector3;
    if (u <= 1) { pos = a.clone().lerp(b, u); pos.y += Math.sin(u * Math.PI) * 0.25; }
    else { const v = u - 1; pos = b.clone().add(new THREE.Vector3((hash(i) - 0.5) * 0.4 * v, -1.6 * v * v + 0.3 * v, 0.6 * v)); }
    return <mesh key={i} position={pos.toArray() as Vec3} castShadow><sphereGeometry args={[0.018, 8, 6]} /><meshStandardMaterial color="#a4b04a" roughness={0.8} /></mesh>;
  })}</>
);

/** Copper pennies (R8): each drops at times[i] from 0.5 m above p and settles in a small stack. */
export const Coins: React.FC<{ p: Vec3; t: number; times: number[] }> = ({ p, t, times }) => (
  <>{times.map((t0, i) => {
    const u = Math.min(1, Math.max(0, (t - t0) / 0.28)); if (t < t0) return null;
    const y = p[1] + 0.012 * i + (1 - u * u) * 0.5; const wob = u >= 1 ? Math.max(0, 1 - (t - t0 - 0.28) / 0.4) * Math.sin((t - t0) * 50) * 0.15 : 0.6;
    return <mesh key={i} castShadow position={[p[0] + (hash(i + 3) - 0.5) * 0.02, y, p[2] + (hash(i + 7) - 0.5) * 0.02]} rotation-x={wob} rotation-y={hash(i) * 6}>
      <cylinderGeometry args={[0.03, 0.03, 0.006, 24]} /><meshStandardMaterial color="#b0683a" metalness={0.85} roughness={0.35} />
    </mesh>;
  })}</>
);

/** Cotton mill at the street's end (facing -X): brick block, rows of lit windows, clock face, gate, tall round chimney. */
export const CottonMill: React.FC<{ p: Vec3; t: number; seed: number; clockHour?: number; gateClose?: number }> = ({ p, t, seed, clockHour = 5.98, gateClose }) => {
  const bg = useBrickGeometry(30, 16, 0.6, seed, 0.03);
  const r = useMemo(() => mulberry32(seed), [seed]); const lit = useMemo(() => Array.from({ length: 60 }, () => r()), [r]);
  const sign = useSignTexture("ALBION MILL", "#2b1d16", "#e8d9a8");
  const minute = (clockHour % 1) * Math.PI * 2 + Math.max(0, t) * 0.004; const hour = (clockHour / 12) * Math.PI * 2;
  const g = gateClose === undefined ? 0 : ramp(t, gateClose, gateClose + 1.0);
  return (
    <group position={p} rotation-y={-Math.PI / 2}>
      <mesh geometry={bg} position={[0, 8, 0]} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.92} /></mesh>
      <mesh position={[0, 8, -6]} castShadow><boxGeometry args={[30, 16, 12]} /><meshStandardMaterial color="#4a2a20" roughness={1} /></mesh>
      <mesh position={[0, 16.4, -6]} castShadow><boxGeometry args={[30.6, 0.8, 12.6]} /><meshStandardMaterial color="#3a3f47" roughness={0.8} /></mesh>
      {/* 4 floors of tall mill windows */}
      {[0, 1, 2, 3].map((fl) => Array.from({ length: 10 }, (_, c) => { const x = -13 + c * 2.9; if (fl === 0 && Math.abs(x) < 3.5) return null; const on = lit[fl * 10 + c] < 0.55;
        return <mesh key={`${fl}-${c}`} position={[x, 2.2 + fl * 3.6, 0.31]}><planeGeometry args={[1.3, 2.2]} /><meshStandardMaterial color={on ? "#ffd38a" : "#1a2230"} emissive={on ? "#ffb14d" : "#000"} emissiveIntensity={on ? 1.2 : 0} toneMapped={!on} /></mesh>; }))}
      {/* clock face above the gate (R2: work starts on the hour) */}
      <group position={[0, 12.3, 0.36]}>
        <mesh><circleGeometry args={[1.25, 48]} /><meshStandardMaterial color="#f2ead5" emissive="#ffe7b0" emissiveIntensity={0.35} roughness={0.6} /></mesh>
        <mesh position={[0, 0, -0.02]}><circleGeometry args={[1.42, 48]} /><meshStandardMaterial color="#2a2018" metalness={0.4} /></mesh>
        {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[Math.sin(k * Math.PI / 6) * 1.05, Math.cos(k * Math.PI / 6) * 1.05, 0.01]} rotation-z={-k * Math.PI / 6}><boxGeometry args={[0.06, 0.2, 0.01]} /><meshBasicMaterial color="#1a1a1a" /></mesh>)}
        <mesh position={[Math.sin(hour) * 0.32, Math.cos(hour) * 0.32, 0.02]} rotation-z={-hour}><boxGeometry args={[0.08, 0.66, 0.01]} /><meshBasicMaterial color="#111" /></mesh>
        <mesh position={[Math.sin(minute) * 0.45, Math.cos(minute) * 0.45, 0.03]} rotation-z={-minute}><boxGeometry args={[0.05, 0.92, 0.01]} /><meshBasicMaterial color="#111" /></mesh>
        <mesh position={[0, 0, 0.04]}><circleGeometry args={[0.06, 16]} /><meshBasicMaterial color="#111" /></mesh>
      </group>
      <mesh position={[0, 9.6, 0.34]}><planeGeometry args={[6.4, 1.2]} /><meshStandardMaterial map={sign} roughness={0.7} /></mesh>
      {/* gate arch + two iron leaves that swing shut at gateClose */}
      <mesh position={[0, 2.2, 0.32]}><planeGeometry args={[5.6, 4.4]} /><meshStandardMaterial color="#20160f" roughness={1} /></mesh>
      <mesh position={[0, 4.6, 0.36]}><boxGeometry args={[6.2, 0.5, 0.2]} /><meshStandardMaterial color="#c9bfa8" roughness={0.9} /></mesh>
      {[-1, 1].map((s) => <group key={s} position={[s * 2.8, 0, 0.9]} rotation-y={s * (1 - g) * 1.35}>
        {Array.from({ length: 10 }, (_, k) => <mesh key={k} castShadow position={[-s * (0.14 + k * 0.27), 2.0, 0]}><cylinderGeometry args={[0.025, 0.025, 4.0, 6]} /><meshStandardMaterial color="#1b1e1c" metalness={0.6} roughness={0.45} /></mesh>)}
        {[0.4, 3.7].map((y) => <mesh key={y} castShadow position={[-s * 1.4, y, 0]}><boxGeometry args={[2.8, 0.08, 0.05]} /><meshStandardMaterial color="#1b1e1c" metalness={0.6} /></mesh>)}
      </group>)}
      <mesh position={[-3.4, 2.2, 0.5]}><boxGeometry args={[0.7, 4.4, 0.6]} /><meshStandardMaterial color="#c9bfa8" roughness={0.9} /></mesh>
      <mesh position={[3.4, 2.2, 0.5]}><boxGeometry args={[0.7, 4.4, 0.6]} /><meshStandardMaterial color="#c9bfa8" roughness={0.9} /></mesh>
      {/* the tall round chimney behind the mill, with smoke */}
      <group position={[9, 0, -10]}>
        <mesh castShadow position={[0, 22, 0]}><cylinderGeometry args={[1.1, 2.0, 44, 20]} /><meshStandardMaterial color="#6a3a2a" roughness={0.95} /></mesh>
        <mesh position={[0, 44.4, 0]}><cylinderGeometry args={[1.45, 1.2, 1.2, 20]} /><meshStandardMaterial color="#3a2a22" roughness={0.9} /></mesh>
        <group scale={3}><Smoke p={[0, 15.2, 0]} t={t} seed={seed + 3} n={9} color="#5a5660" /></group>
      </group>
    </group>
  );
};

/** Clockmaker's shop front on a terrace house (R3/R10): display window with one clock (dear) or rows of clocks (cheap). */
export const ShopFront: React.FC<{ p: Vec3; t: number; clocks: number; ringAt?: number }> = ({ p, t, clocks }) => {
  const sign = useSignTexture("CLOCKS & WATCHES", "#1d3b2a", "#e8d9a8");
  const items = useMemo(() => { const out: { x: number; y: number; c: string; s: number }[] = []; const r = mulberry32(77);
    if (clocks <= 1) out.push({ x: 0, y: 0.98, c: "#c9a14a", s: 1.6 });
    else for (let row = 0; row < 3; row++) for (let i = 0; i < Math.ceil(clocks / 3); i++) out.push({ x: -1.3 + i * (2.6 / (Math.ceil(clocks / 3) - 1 || 1)), y: 0.72 + row * 0.42, c: ["#b8903e", "#8a8f96", "#a33a2c", "#2f5a8a"][Math.floor(r() * 4)], s: 1.15 });
    return out.slice(0, Math.max(1, clocks)); }, [clocks]);
  return (
    <group position={p}>
      <mesh position={[0, 1.55, 0.06]}><boxGeometry args={[3.9, 2.3, 0.12]} /><meshStandardMaterial color="#1d3b2a" roughness={0.6} /></mesh>
      <mesh position={[0, 1.5, 0.0]}><planeGeometry args={[3.4, 1.8]} /><meshStandardMaterial color="#3a2a22" roughness={1} /></mesh>
      {/* velvet display shelves */}
      {[0.62, 1.04, 1.46].map((y) => <mesh key={y} position={[0, y, 0.2]}><boxGeometry args={[3.3, 0.04, 0.4]} /><meshStandardMaterial color="#5a1a24" roughness={0.9} /></mesh>)}
      {clocks <= 1 && <mesh position={[0, 0.9, 0.2]}><cylinderGeometry args={[0.18, 0.22, 0.12, 24]} /><meshStandardMaterial color="#5a1a24" roughness={0.9} /></mesh>}
      {items.map((it, i) => <AlarmClock key={i} p={[it.x, it.y, 0.2]} t={t + i * 0.37} scale={it.s} color={it.c} />)}
      {/* price card: a long tail of figures for the single dear clock, a tiny one for the cheap rows (no numbers claimed) */}
      <mesh position={[0.42, clocks <= 1 ? 0.9 : 0.7, 0.36]} rotation-z={-0.1}><planeGeometry args={[0.26, 0.16]} /><meshStandardMaterial color="#f4ecd8" roughness={0.8} /></mesh>
      {/* glass */}
      <mesh position={[0, 1.5, 0.42]}><planeGeometry args={[3.4, 1.8]} /><meshStandardMaterial color="#9fb3c8" transparent opacity={0.12} roughness={0.05} metalness={0.3} depthWrite={false} /></mesh>
      <mesh position={[0, 1.5, 0.44]}><boxGeometry args={[0.05, 1.8, 0.04]} /><meshStandardMaterial color="#1d3b2a" /></mesh>
      <mesh position={[0, 2.9, 0.12]}><planeGeometry args={[3.8, 0.55]} /><meshStandardMaterial map={sign} roughness={0.7} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={0.12} /></mesh>
      <pointLight position={[0, 1.6, 0.5]} intensity={1.6} distance={3.5} decay={2} color="#ffcf86" />
    </group>
  );
};

/** 1970s sodium street lamp (era cue for R11): concrete column, swan neck, orange lantern. */
export const SodiumLamp: React.FC<{ p: Vec3; light?: boolean; rotY?: number }> = ({ p, light = true, rotY = 0 }) => (
  <group position={p} rotation-y={rotY}>
    <mesh castShadow position={[0, 3.2, 0]}><cylinderGeometry args={[0.09, 0.14, 6.4, 10]} /><meshStandardMaterial color="#8c8a84" roughness={0.9} /></mesh>
    <mesh castShadow position={[0, 6.55, 0.45]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.05, 0.05, 1.0, 8]} /><meshStandardMaterial color="#8c8a84" roughness={0.9} /></mesh>
    <mesh position={[0, 6.45, 1.0]}><boxGeometry args={[0.32, 0.14, 0.6]} /><meshStandardMaterial color="#2c2c2c" roughness={0.7} /></mesh>
    <mesh position={[0, 6.36, 1.0]}><boxGeometry args={[0.26, 0.04, 0.5]} /><meshStandardMaterial color="#ffb347" emissive="#ff9a2a" emissiveIntensity={2.2} toneMapped={false} /></mesh>
    {light && <pointLight position={[0, 6.1, 1.0]} intensity={18} distance={16} decay={1.6} color="#ff9e3d" />}
    <mesh position={[0, 6.3, 1.0]}><sphereGeometry args={[1.1, 14, 10]} /><meshBasicMaterial color="#ff9e3d" transparent opacity={0.08} depthWrite={false} toneMapped={false} /></mesh>
  </group>
);

/** TV aerial on a chimney (1970s era cue). */
export const Aerial: React.FC<{ p: Vec3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation-y={rotY}>
    <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.015, 0.015, 1.6, 6]} /><meshStandardMaterial color="#9a9a9a" metalness={0.7} /></mesh>
    <mesh position={[0, 1.5, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.01, 0.01, 1.4, 6]} /><meshStandardMaterial color="#9a9a9a" metalness={0.7} /></mesh>
    {[-0.5, -0.25, 0, 0.25, 0.5].map((x) => <mesh key={x} position={[x, 1.5, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.008, 0.008, 0.6 - Math.abs(x) * 0.4, 6]} /><meshStandardMaterial color="#9a9a9a" metalness={0.7} /></mesh>)}
  </group>
);
