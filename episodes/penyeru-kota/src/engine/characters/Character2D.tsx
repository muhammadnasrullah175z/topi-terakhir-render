import React, { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { hash, mulberry32 } from "../random";
import { ease } from "../easing";
import type { Accessory, CharacterDef, Expression, HatKind, ShotCharacter, Vec3 } from "../../types";

/**
 * Channel character system (guide 04, guide 17): round white head, minimal face, thin black line limbs,
 * a hat that carries the profession. Canvas-drawn 2D billboard inside the 3D world with
 * alphaTest occlusion, shadow-casting silhouette, scene-light tint, contact shadow and ground snap.
 * penyala-lampu-gas: peaked_cap / flat_cap / bonnet / bowler hats, ladder, lighting pole, torch, reach pose, hat swap.
 * knocker-up: knit_cap, pea shooter, ice saw, long pole on the shoulder, lying in bed, crowd hat override.
 * pemanen-es-danau: sawing stroke (state "saw"), pike pole push (state "push"), ice tongs (+ block), shovel throw, hand fan, apron.
 * pengantar-susu: tricorn hat (town crier), milk_carrier (wire rack, 4 bottles), bow_tie, change_belt, ladle, doll_hand, bell_hand, bottle_hand,
 *   pinafore; states deliver / pick / ladle / ring / wave.
 * pemasang-pin-bowling: sit pose (ledge, dangling legs), hop arc, states sweep/set/bowl/clap/count, pin in hand, bowling ball,
 *   suspenders, magazine, flash camera, coins in the palm; hats headset (switchboard operator) and fedora.
 */
export const TEX_W = 512, TEX_H = 1024;

/**
 * Upright (Y-axis) billboard that turns to the camera POSITION. Replaces the drei Billboard with lockX/lockZ: that one keeps the
 * Y angle of the camera's XYZ Euler, which is only right while the camera looks roughly along -z; with the camera looking
 * along +z (S15, S16) or straight down (S08) the cut-outs turned edge-on and vanished (M-018).
 */
export const YBillboard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = React.useRef<THREE.Group>(null);
  const wp = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    const g = ref.current; if (!g) return;
    g.parent?.getWorldPosition(wp);
    g.rotation.set(0, Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z), 0);
  });
  return <group ref={ref}>{children}</group>;
};
type Eye = "dot" | "wide" | "closed" | "half";
type Face = { browL: number; browR: number; eyeL: Eye; eyeR: Eye; mouth: "line" | "smile" | "grin" | "o" | "frown" | "smirk" | "open" };
const FACES: Record<Expression, Face> = {
  neutral: { browL: 0, browR: 0, eyeL: "dot", eyeR: "dot", mouth: "line" },
  smirk: { browL: -0.1, browR: 0.25, eyeL: "half", eyeR: "half", mouth: "smirk" },
  wink: { browL: 0, browR: 0.2, eyeL: "dot", eyeR: "closed", mouth: "smile" },
  shocked: { browL: 0.5, browR: 0.5, eyeL: "wide", eyeR: "wide", mouth: "o" },
  angry: { browL: -0.5, browR: -0.5, eyeL: "dot", eyeR: "dot", mouth: "frown" },
  sad: { browL: 0.4, browR: 0.4, eyeL: "dot", eyeR: "dot", mouth: "frown" },
  smug: { browL: 0.1, browR: 0.1, eyeL: "half", eyeR: "half", mouth: "smile" },
  scared: { browL: 0.6, browR: 0.6, eyeL: "wide", eyeR: "wide", mouth: "open" },
  laughing: { browL: 0.2, browR: 0.2, eyeL: "closed", eyeR: "closed", mouth: "grin" },
  thinking: { browL: -0.2, browR: 0.35, eyeL: "dot", eyeR: "dot", mouth: "line" },
  deadpan: { browL: -0.05, browR: -0.05, eyeL: "half", eyeR: "half", mouth: "line" },
  tired: { browL: 0.25, browR: 0.25, eyeL: "half", eyeR: "half", mouth: "frown" },
  asleep: { browL: 0.05, browR: 0.05, eyeL: "closed", eyeR: "closed", mouth: "o" },
};
const INK = "#1a1a1a";

/** The hat is drawn on its own so stage 5 can lift and spin it (scaleX = cos of the spin). */
function drawHat(ctx: CanvasRenderingContext2D, kind: HatKind, color: string, cx: number, top: number) {
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  if (kind === "peaked_cap") { // lamplighter's uniform cap: tall crown, hard black peak, brass badge
    ctx.beginPath(); ctx.moveTo(cx - 140, top + 72); ctx.lineTo(cx - 150, top - 10); ctx.quadraticCurveTo(cx, top - 70, cx + 150, top - 10); ctx.lineTo(cx + 140, top + 72); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#151515"; ctx.beginPath(); ctx.moveTo(cx - 120, top + 66); ctx.quadraticCurveTo(cx + 40, top + 128, cx + 200, top + 80); ctx.lineTo(cx + 140, top + 64); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(cx - 142, top + 40, 284, 18);
    ctx.fillStyle = "#d9a93c"; ctx.beginPath(); ctx.arc(cx, top + 18, 18, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); }
  if (kind === "flat_cap") { // knocker-up: soft tweed flat cap, short brim to the side
    ctx.beginPath(); ctx.moveTo(cx - 150, top + 78); ctx.quadraticCurveTo(cx - 150, top - 20, cx + 10, top - 22); ctx.quadraticCurveTo(cx + 175, top - 10, cx + 190, top + 60); ctx.lineTo(cx + 150, top + 78); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 120, top + 70); ctx.quadraticCurveTo(cx + 220, top + 80, cx + 230, top + 100); ctx.quadraticCurveTo(cx + 170, top + 104, cx + 110, top + 86); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.lineWidth = 3; for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 30, top - 12); ctx.lineTo(cx + k * 34, top + 70); ctx.stroke(); } ctx.strokeStyle = INK; }
  if (kind === "knit_cap") { // ice cutter: wool beanie, ribbed turn-up, pompom
    ctx.beginPath(); ctx.moveTo(cx - 150, top + 80); ctx.quadraticCurveTo(cx - 160, top - 70, cx, top - 80); ctx.quadraticCurveTo(cx + 160, top - 70, cx + 150, top + 80); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(cx - 152, top + 30, 304, 52); ctx.strokeRect(cx - 152, top + 30, 304, 52);
    ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 3; for (let k = -6; k <= 6; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 23, top + 34); ctx.lineTo(cx + k * 23, top + 78); ctx.stroke(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.fillStyle = "#e9e2d2"; ctx.beginPath(); ctx.arc(cx, top - 95, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  if (kind === "top_hat") { ctx.fillRect(cx - 85, top - 150, 170, 170); ctx.strokeRect(cx - 85, top - 150, 170, 170); ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.fillRect(cx - 85, top - 10, 170, 22); ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(cx, top + 22, 150, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  if (kind === "bowler") { ctx.beginPath(); ctx.arc(cx, top + 20, 115, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, top + 24, 160, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  if (kind === "bonnet") { ctx.beginPath(); ctx.moveTo(cx - 175, top + 175); ctx.quadraticCurveTo(cx - 200, top - 40, cx, top - 45); ctx.quadraticCurveTo(cx + 200, top - 40, cx + 175, top + 175); ctx.quadraticCurveTo(cx + 140, top + 20, cx, top + 10); ctx.quadraticCurveTo(cx - 140, top + 20, cx - 175, top + 175); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#f1e6d0"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cx - 160, top + 170); ctx.lineTo(cx - 60, top + 330); ctx.stroke(); ctx.strokeStyle = INK; }
  if (kind === "cap") { ctx.beginPath(); ctx.arc(cx, top + 70, 140, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx + 70, top + 70, 110, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  if (kind === "fedora") { ctx.beginPath(); ctx.moveTo(cx - 105, top + 40); ctx.quadraticCurveTo(cx - 110, top - 80, cx - 20, top - 70); ctx.lineTo(cx, top - 50); ctx.lineTo(cx + 20, top - 70); ctx.quadraticCurveTo(cx + 110, top - 80, cx + 105, top + 40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(cx - 106, top + 6, 212, 26); ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(cx, top + 42, 175, 26, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  if (kind === "headset") { // switchboard operator: steel band over the crown, one earphone, horn mouthpiece on a bent arm
    ctx.strokeStyle = "#2b2b2e"; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(cx, top + 150, 158, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(cx - 160, top + 170, 42, 58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#2b2b2e"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cx - 160, top + 220); ctx.quadraticCurveTo(cx - 140, top + 330, cx - 40, top + 345); ctx.stroke();
    ctx.fillStyle = "#1c1c1e"; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx - 50, top + 320); ctx.lineTo(cx + 10, top + 330); ctx.lineTo(cx + 10, top + 370); ctx.lineTo(cx - 50, top + 365); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (kind === "tricorn") { // town crier: black tricorn with gold braid edge, three upturned points
    ctx.beginPath(); ctx.moveTo(cx - 205, top + 40); ctx.quadraticCurveTo(cx - 120, top - 70, cx, top - 30); ctx.quadraticCurveTo(cx + 120, top - 70, cx + 205, top + 40);
    ctx.quadraticCurveTo(cx + 100, top + 95, cx, top + 70); ctx.quadraticCurveTo(cx - 100, top + 95, cx - 205, top + 40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#d9a93c"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx - 190, top + 42); ctx.quadraticCurveTo(cx - 100, top + 88, cx, top + 64); ctx.quadraticCurveTo(cx + 100, top + 88, cx + 190, top + 42); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.fillStyle = "#f2efe6"; ctx.beginPath(); ctx.arc(cx + 120, top + 10, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  if (kind === "helmet") { ctx.beginPath(); ctx.arc(cx, top + 90, 155, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
}

const CROUCH_DROP = 170;
/** Texture headroom for the hat transfer: hat top sits at y = 100 - lift - ~120 px, lift peaks at 230. */
export const HAT_PAD = 300;
type DrawOpts = { face: Face; blink: boolean; mouthOpen: number; step: number; crouch: boolean; reach: boolean; hat: HatKind; hatColor: string; acc: Set<Accessory>; poleFlame: number; flick: number; hatLift: number; hatSpin: number; outfit: string; trim?: string; pad?: number; act: number; drip: number; sit?: boolean; st?: string; dangle?: number; hand?: [number, number] };

function drawCharacter(ctx: CanvasRenderingContext2D, o: DrawOpts) {
  const pad = o.pad ?? 0; // headroom above the head so a lifted hat stays inside the texture (M-016)
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, TEX_W, TEX_H + pad);
  ctx.setTransform(1, 0, 0, 1, 0, pad + (o.crouch ? CROUCH_DROP : 0));
  ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = INK;
  const cx = TEX_W / 2, headR = 150, headY = 250, torsoTop = 420, torsoBot = 700; const acc = o.acc;
  // --- behind the body: ladder on the shoulder (rails + rungs, crossing the frame diagonally)
  if (acc.has("ladder_shoulder")) {
    ctx.save(); ctx.translate(cx - 30, torsoTop + 10); ctx.rotate(-0.32);
    ctx.fillStyle = "#9c6f3e"; ctx.strokeStyle = "#3a2612"; ctx.lineWidth = 4;
    for (const dy of [-26, 26]) { ctx.fillRect(-250, dy - 7, 500, 14); ctx.strokeRect(-250, dy - 7, 500, 14); }
    for (let k = -230; k <= 230; k += 46) { ctx.fillRect(k - 5, -26, 10, 52); }
    ctx.restore(); ctx.strokeStyle = INK;
  }
  if (acc.has("pole_shoulder")) { // long knocker-up pole carried on the shoulder, knob end forward/up
    ctx.save(); ctx.translate(cx + 40, torsoTop + 20); ctx.rotate(-0.55);
    ctx.fillStyle = "#b89a5e"; ctx.strokeStyle = "#3a2612"; ctx.lineWidth = 4; ctx.fillRect(-300, -8, 640, 16); ctx.strokeRect(-300, -8, 640, 16);
    for (let k = -260; k <= 300; k += 70) { ctx.fillStyle = "#8a6d3a"; ctx.fillRect(k, -9, 6, 18); }
    ctx.fillStyle = "#3a2a18"; ctx.beginPath(); ctx.arc(342, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.restore(); ctx.strokeStyle = INK;
  }
  // legs with walk swing
  const swing = o.crouch ? 0 : Math.sin(o.step) * 40;
  ctx.lineWidth = 12; ctx.fillStyle = INK;
  if (o.sit) { // sitting on the ledge: thighs forward (foreshortened), shins dangling and swinging
    const d = o.dangle ?? 0;
    for (const sx of [-1, 1]) { const kx = cx + sx * 70, ky = torsoBot + 50, fx = kx + sx * 10 + d * 30 * sx, fy = torsoBot + 300;
      ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(cx + sx * 35, torsoBot - 10); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(fx, fy + 4, 26, 12, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (o.crouch) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, pad); const hip = torsoBot - 10 + CROUCH_DROP; ctx.lineWidth = 14;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + sx * 35, hip); ctx.lineTo(cx + sx * 165, hip - 70); ctx.lineTo(cx + sx * 90, 1000); ctx.stroke(); }
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + sx * 90, 1004, 26, 12, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - 35, torsoBot - 10); ctx.lineTo(cx - 45 + swing, 1000); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 35, torsoBot - 10); ctx.lineTo(cx + 45 - swing, 1000); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx - 45 + swing, 1004, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 45 - swing, 1004, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (acc.has("long_skirt")) { // 1880s operator: ankle-length dark skirt over the legs
    ctx.fillStyle = "#2b2a36"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx - 105, torsoBot - 20); ctx.lineTo(cx + 105, torsoBot - 20);
    ctx.lineTo(cx + 150 - swing * 0.3, 975); ctx.quadraticCurveTo(cx, 995, cx - 150 + swing * 0.3, 975); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 3; for (const k of [-60, 0, 60]) { ctx.beginPath(); ctx.moveTo(cx + k * 0.7, torsoBot); ctx.lineTo(cx + k, 970); ctx.stroke(); } ctx.strokeStyle = INK; }
  // arms (reach = both hands up towards the lamp)
  let handR: [number, number] = o.reach ? [cx + 175, torsoTop - 150] : [cx + 150 + swing * 0.5, torsoTop + 240];
  if (acc.has("ice_saw")) handR = [cx + 140, torsoTop + 60 + o.act * 70];          // sawing stroke: the hand pumps up and down
  if (acc.has("pike_pole")) handR = [cx + 150 + o.act * 40, torsoTop + 150];      // pushing the hook pole forward/back
  if (acc.has("ice_tongs")) handR = [cx + 160, torsoTop + 120 - o.act * 60];      // tongs lift
  if (acc.has("shovel")) handR = [cx + 150 + o.act * 30, torsoTop + 170 - o.act * 90];
  if (acc.has("fan")) handR = [cx + 175, torsoTop + 40 + o.act * 30];
  let handL: [number, number] = o.reach ? [cx - 120, torsoTop - 110] : [cx - 150 - swing * 0.5, torsoTop + 240];
  if (o.st === "sweep") { handR = [cx + 120 + o.act * 110, torsoTop + 330]; handL = [cx - 60 + o.act * 110, torsoTop + 320]; }
  if (o.st === "set") { handR = [cx + 130, torsoTop + 360 - Math.abs(o.act) * 60]; handL = [cx - 130, torsoTop + 300]; }
  if (o.st === "bowl") { const a = (o.act + 1) / 2; handR = [cx + 60 + Math.sin((a - 0.35) * Math.PI) * 170, torsoTop + 330 - Math.max(0, a - 0.5) * 260]; }
  if (o.st === "clap") { const k = (o.act + 1) / 2; handR = [cx + 30 + k * 90, torsoTop + 150]; handL = [cx - 30 - k * 90, torsoTop + 150]; }
  if (o.st === "count") { handR = [cx + 70, torsoTop + 200]; handL = [cx - 70, torsoTop + 200]; }
  if (o.st === "plug") { const k = (o.act + 1) / 2; handR = [cx + 175 + k * 50, torsoTop + 200 - k * 300]; handL = [cx - 120, torsoTop + 230]; }
  if (o.hand) { handR = o.hand; handL = [cx - 120, torsoTop + 230]; } // M-027: hand aimed at the 3D plug tip // operator: reach up and plug a cord into a jack
  if (o.st === "crank") { handR = [cx + 150 + Math.cos(o.act * 6.283) * 38, torsoTop + 190 + Math.sin(o.act * 6.283) * 38]; } // magneto crank turned in circles
  if (acc.has("magazine")) { handR = [cx + 120, torsoTop + 170]; handL = [cx - 120, torsoTop + 170]; }
  // pengantar-susu: carrier hangs low beside the leg; "deliver" = bend and set a bottle down (act -1..1), "pick" = lift empties, "ring" = bell swing
  if (acc.has("milk_carrier")) handR = [cx + 160 + swing * 0.3, torsoTop + 300];
  if (o.st === "deliver") { const k = (o.act + 1) / 2; handL = [cx - 150 - k * 40, torsoTop + 230 + k * 210]; }
  if (o.st === "pick") { const k = (o.act + 1) / 2; handL = [cx - 190 + k * 40, torsoTop + 440 - k * 230]; }
  if (o.st === "ladle") { const k = (o.act + 1) / 2; handR = [cx + 170, torsoTop + 230 - Math.sin(k * Math.PI) * 170]; }
  if (o.st === "ring") handR = [cx + 175 + o.act * 30, torsoTop - 60 + Math.abs(o.act) * 40];
  if (o.st === "wave") handR = [cx + 180 + o.act * 35, torsoTop - 120];
  if (acc.has("doll_hand")) handL = [cx - 140, torsoTop + 150];
  if (acc.has("flash_camera")) { handR = [cx + 90, torsoTop - 20]; handL = [cx - 90, torsoTop - 10]; }
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(cx - 95, torsoTop + 40); ctx.lineTo(handL[0], handL[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 95, torsoTop + 40); ctx.lineTo(handR[0], handR[1]); ctx.stroke();
  // coat
  ctx.fillStyle = o.outfit; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(cx - 100, torsoTop); ctx.quadraticCurveTo(cx, torsoTop - 25, cx + 100, torsoTop);
  ctx.lineTo(cx + 118, torsoBot + 30); ctx.quadraticCurveTo(cx, torsoBot + 48, cx - 118, torsoBot + 30); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,0.14)"; ctx.fillRect(cx - 4, torsoTop + 10, 8, torsoBot - torsoTop);
  ctx.fillStyle = "#d9a93c"; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(cx + 22, torsoTop + 60 + k * 62, 9, 0, Math.PI * 2); ctx.fill(); }
  if (acc.has("pinafore")) { ctx.fillStyle = "#f4efe2"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 70, torsoTop + 40); ctx.lineTo(cx + 70, torsoTop + 40); ctx.lineTo(cx + 115, torsoBot + 40); ctx.lineTo(cx - 115, torsoBot + 40); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (acc.has("change_belt")) { // milkman's coin changer: black belt with a chrome four-barrel changer at the hip
    ctx.fillStyle = "#1c1c1e"; ctx.fillRect(cx - 118, torsoBot - 26, 236, 26); ctx.fillStyle = "#c9ccd0"; ctx.lineWidth = 4; ctx.strokeStyle = INK;
    ctx.fillRect(cx + 40, torsoBot - 40, 78, 62); ctx.strokeRect(cx + 40, torsoBot - 40, 78, 62);
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(cx + 52 + k * 18, torsoBot - 10, 7, 0, Math.PI * 2); ctx.stroke(); } ctx.lineWidth = 8; }
  if (acc.has("suspenders")) { ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 12; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + sx * 60, torsoTop + 2); ctx.lineTo(cx + sx * 45, torsoBot + 20); ctx.stroke(); } ctx.strokeStyle = INK; }
  if (o.trim) { ctx.fillStyle = o.trim; ctx.fillRect(cx - 112, torsoBot - 30, 224, 22); ctx.lineWidth = 4; ctx.strokeRect(cx - 112, torsoBot - 30, 224, 22); }
  if (acc.has("apron")) { ctx.fillStyle = "#efe9dc"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 80, torsoTop + 90); ctx.lineTo(cx + 80, torsoTop + 90); ctx.lineTo(cx + 105, torsoBot + 30); ctx.lineTo(cx - 105, torsoBot + 30); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (acc.has("shawl")) { ctx.fillStyle = "#7b3b4a"; ctx.beginPath(); ctx.moveTo(cx - 120, torsoTop + 10); ctx.lineTo(cx + 120, torsoTop + 10); ctx.lineTo(cx, torsoTop + 190); ctx.closePath(); ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); }
  if (acc.has("scarf")) { ctx.fillStyle = "#a33a2c"; ctx.fillRect(cx - 90, torsoTop - 18, 180, 36); ctx.fillRect(cx + 30, torsoTop + 10, 34, 120); }
  if (acc.has("lamp_badge")) { ctx.fillStyle = "#d9a93c"; ctx.beginPath(); ctx.moveTo(cx - 70, torsoTop + 70); ctx.lineTo(cx - 40, torsoTop + 70); ctx.lineTo(cx - 55, torsoTop + 105); ctx.closePath(); ctx.fill(); }
  if (acc.has("frock_coat")) { ctx.fillStyle = "#18181c"; ctx.lineWidth = 6; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + sx * 20, torsoBot); ctx.lineTo(cx + sx * 118, torsoBot + 20); ctx.lineTo(cx + sx * 110, torsoBot + 190); ctx.lineTo(cx + sx * 30, torsoBot + 170); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
  if (acc.has("high_collar")) { ctx.fillStyle = "#f4f0e6"; ctx.lineWidth = 5; ctx.fillRect(cx - 55, torsoTop - 40, 110, 50); ctx.strokeRect(cx - 55, torsoTop - 40, 110, 50);
    ctx.fillStyle = "#6a1f2a"; ctx.beginPath(); ctx.moveTo(cx, torsoTop + 8); ctx.lineTo(cx - 26, torsoTop + 40); ctx.lineTo(cx + 26, torsoTop + 40); ctx.closePath(); ctx.fill(); }
  if (acc.has("bow_tie")) { // milkman's black bow tie on a white collar
    ctx.fillStyle = "#f8f6f0"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 60, torsoTop - 6); ctx.lineTo(cx, torsoTop + 34); ctx.lineTo(cx + 60, torsoTop - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#16161a"; ctx.beginPath(); ctx.moveTo(cx, torsoTop + 18); ctx.lineTo(cx - 52, torsoTop - 6); ctx.lineTo(cx - 52, torsoTop + 42); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, torsoTop + 18); ctx.lineTo(cx + 52, torsoTop - 6); ctx.lineTo(cx + 52, torsoTop + 42); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, torsoTop + 18, 12, 0, Math.PI * 2); ctx.fill(); }
  if (acc.has("sleeve_garters")) { ctx.strokeStyle = "#b8322a"; ctx.lineWidth = 16; for (const [hx, hy, sx] of [[handL[0], handL[1], -1], [handR[0], handR[1], 1]] as [number, number, number][]) { const mx = (cx + sx * 95 + hx) / 2, my2 = (torsoTop + 40 + hy) / 2; ctx.beginPath(); ctx.moveTo(mx - 14, my2 - 6); ctx.lineTo(mx + 14, my2 + 6); ctx.stroke(); } ctx.strokeStyle = INK; }
  if (acc.has("shawl_knit")) { ctx.fillStyle = "#5a6e4a"; ctx.beginPath(); ctx.moveTo(cx - 115, torsoTop + 5); ctx.lineTo(cx + 115, torsoTop + 5); ctx.lineTo(cx + 40, torsoTop + 170); ctx.lineTo(cx - 40, torsoTop + 170); ctx.closePath(); ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); }
  if (acc.has("hair_bun")) { ctx.fillStyle = "#4a2e1a"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, headY - 150, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, headY - 20, 158, Math.PI * 1.08, Math.PI * 1.92); ctx.lineTo(cx, headY - 120); ctx.closePath(); ctx.fill(); }
  // head
  const g = ctx.createRadialGradient(cx - 40, headY - 50, 20, cx, headY, headR);
  g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#e6e2dc");
  ctx.fillStyle = g; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, headY, headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // eyes
  const eye = (x: number, kind: Eye) => {
    const k = o.blink ? "closed" : kind; ctx.fillStyle = INK; ctx.strokeStyle = INK;
    if (k === "closed") { ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, headY - 5, 16, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); return; }
    if (k === "wide") { ctx.fillStyle = "#fff"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, headY - 10, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, headY - 10, 8, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.beginPath(); ctx.ellipse(x, headY - 8, 11, k === "half" ? 8 : 15, 0, 0, Math.PI * 2); ctx.fill();
    if (k === "half") { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 18, headY - 16); ctx.lineTo(x + 18, headY - 16); ctx.stroke(); }
  };
  eye(cx - 50, o.face.eyeL); eye(cx + 50, o.face.eyeR);
  ctx.lineWidth = 8; ctx.strokeStyle = INK;
  const brow = (x: number, a: number, side: number) => { ctx.beginPath(); ctx.moveTo(x - 22, headY - 45 - a * 20 + (a < 0 ? side * a * 22 : 0)); ctx.lineTo(x + 22, headY - 45 - a * 20 + (a < 0 ? -side * a * 22 : 0)); ctx.stroke(); };
  brow(cx - 50, o.face.browL, 1); brow(cx + 50, o.face.browR, -1);
  const my = headY + 70; ctx.lineWidth = 8; ctx.fillStyle = "#3a1414";
  const m = o.mouthOpen > 0.15 ? "talk" : o.face.mouth;
  ctx.beginPath();
  if (m === "talk") { ctx.ellipse(cx, my, 26, 6 + 22 * o.mouthOpen, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (m === "smile") { ctx.arc(cx, my - 25, 38, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); }
  else if (m === "grin") { ctx.moveTo(cx - 50, my - 10); ctx.quadraticCurveTo(cx, my + 60, cx + 50, my - 10); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (m === "o") { ctx.ellipse(cx, my, 18, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (m === "open") { ctx.ellipse(cx, my, 32, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (m === "frown") { ctx.arc(cx, my + 30, 34, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
  else if (m === "smirk") { ctx.moveTo(cx - 30, my + 4); ctx.quadraticCurveTo(cx + 10, my + 10, cx + 38, my - 14); ctx.stroke(); }
  else { ctx.moveTo(cx - 28, my); ctx.lineTo(cx + 28, my); ctx.stroke(); }
  if (acc.has("mustache")) { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(cx, my - 22); ctx.quadraticCurveTo(cx - 40, my - 40, cx - 85, my - 2); ctx.quadraticCurveTo(cx - 40, my - 18, cx, my - 8); ctx.quadraticCurveTo(cx + 40, my - 18, cx + 85, my - 2); ctx.quadraticCurveTo(cx + 40, my - 40, cx, my - 22); ctx.fill(); }
  // hat (lift + spin for the hat transfer)
  const top = headY - headR;
  ctx.save(); ctx.translate(cx, top - o.hatLift); ctx.scale(Math.max(0.04, Math.abs(Math.cos(o.hatSpin))), 1); ctx.rotate(Math.sin(o.hatSpin) * 0.12);
  drawHat(ctx, o.hat, o.hatColor, 0, 0); ctx.restore();
  // --- in front: poles held in the right hand, torch
  if (acc.has("lighting_pole") || acc.has("knocker_pole")) {
    const [hx, hy] = handR; const ang = o.reach ? -1.25 : -1.05; const len = 470;
    const tx = hx + Math.cos(ang) * len * 0.62, ty = hy + Math.sin(ang) * len * 0.62;
    const bx = hx - Math.cos(ang) * len * 0.38, by = hy - Math.sin(ang) * len * 0.38;
    ctx.strokeStyle = acc.has("knocker_pole") ? "#7a5a34" : "#b08a3e"; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
    if (acc.has("lighting_pole")) {
      ctx.fillStyle = "#6d5a2c"; ctx.fillRect(tx - 12, ty - 4, 24, 26); // brass wick holder + hook
      ctx.strokeStyle = "#4a3c1e"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(tx + 16, ty + 8, 14, Math.PI, Math.PI * 1.9); ctx.stroke();
      if (o.poleFlame > 0.02) { const fh = 60 * o.poleFlame * (0.9 + 0.2 * o.flick);
        const fg = ctx.createRadialGradient(tx, ty - fh * 0.4, 4, tx, ty - fh * 0.4, fh); fg.addColorStop(0, "rgba(255,250,210,1)"); fg.addColorStop(0.4, "rgba(255,190,70,0.95)"); fg.addColorStop(1, "rgba(255,120,20,0)");
        ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(tx - 16 * o.poleFlame, ty); ctx.quadraticCurveTo(tx - 20, ty - fh * 0.6, tx + (o.flick - 0.5) * 12, ty - fh); ctx.quadraticCurveTo(tx + 20, ty - fh * 0.6, tx + 16 * o.poleFlame, ty); ctx.closePath(); ctx.fill(); }
    } else { ctx.fillStyle = "#3a2a18"; ctx.beginPath(); ctx.arc(tx, ty, 14, 0, Math.PI * 2); ctx.fill(); }
  }
  if (acc.has("pea_shooter")) { // long tube from the mouth, aimed up at a window, held by both hands
    const mx = cx + 20, my = headY + 70; const ang = -0.75;
    ctx.strokeStyle = "#6b4a2a"; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(ang) * 260, my + Math.sin(ang) * 260); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(ang) * 260, my + Math.sin(ang) * 260); ctx.stroke();
    ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(cx + 95, torsoTop + 40); ctx.lineTo(mx + Math.cos(ang) * 120, my + Math.sin(ang) * 120); ctx.stroke();
  }
  if (acc.has("ice_saw")) { // tall two-handed ice saw held upright: T-handle at the hand, toothed blade down to the ice
    const [hx, hy] = handR; ctx.fillStyle = "#9aa3ab"; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(hx - 10, hy + 10); ctx.lineTo(hx + 30, hy + 10); const bot = Math.min(1060, hy + 600); ctx.lineTo(hx + 60, bot); ctx.lineTo(hx - 10, bot); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; for (let y = hy + 40; y < bot - 10; y += 22) { ctx.beginPath(); ctx.moveTo(hx - 10, y); ctx.lineTo(hx - 24, y + 11); ctx.lineTo(hx - 10, y + 22); ctx.fill(); }
    ctx.fillStyle = "#7a5a34"; ctx.fillRect(hx - 50, hy - 12, 110, 24); ctx.strokeRect(hx - 50, hy - 12, 110, 24);
  }
  if (acc.has("pike_pole")) { // long pike pole with an iron hook, angled down-forward into the channel
    const [hx, hy] = handR; const ang = 0.55; const len = 620;
    const tx = hx + Math.cos(ang) * len * 0.75, ty = hy + Math.sin(ang) * len * 0.75, bx = hx - Math.cos(ang) * len * 0.25, by = hy - Math.sin(ang) * len * 0.25;
    ctx.strokeStyle = "#8a6a3e"; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.strokeStyle = "#4a4f55"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + 34, ty + 22); ctx.moveTo(tx, ty); ctx.arc(tx - 6, ty + 26, 22, -Math.PI / 2, Math.PI * 0.6); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(cx - 95, torsoTop + 40); ctx.lineTo(hx - 120, hy - 50); ctx.stroke(); }
  if (acc.has("ice_tongs")) { // iron ice tongs: handle at the hand, two curved jaws gripping a clear block below
    const [hx, hy] = handR; ctx.strokeStyle = "#3d4248"; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(hx - 40, hy); ctx.lineTo(hx + 40, hy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx - 20, hy); ctx.quadraticCurveTo(hx - 120, hy + 120, hx - 70, hy + 210); ctx.moveTo(hx + 20, hy); ctx.quadraticCurveTo(hx + 120, hy + 120, hx + 70, hy + 210); ctx.stroke();
    if (acc.has("tongs_block")) { const bw = 190, bh = 150, by = hy + 150;
      const g = ctx.createLinearGradient(hx - bw / 2, by, hx + bw / 2, by + bh); g.addColorStop(0, "rgba(220,240,252,0.97)"); g.addColorStop(0.5, "rgba(170,210,235,0.95)"); g.addColorStop(1, "rgba(130,180,215,0.97)");
      ctx.fillStyle = g; ctx.strokeStyle = "#5f86a3"; ctx.lineWidth = 6; ctx.fillRect(hx - bw / 2, by, bw, bh); ctx.strokeRect(hx - bw / 2, by, bw, bh);
      ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hx - bw / 2 + 18, by + 18); ctx.lineTo(hx - bw / 2 + 70, by + 18); ctx.moveTo(hx - bw / 2 + 18, by + 18); ctx.lineTo(hx - bw / 2 + 18, by + 60); ctx.stroke();
      if (o.drip > 0) { ctx.fillStyle = "rgba(150,200,235,0.95)"; for (let k = 0; k < 3; k++) { const dy = ((o.drip * 1.7 + k / 3) % 1) * 160; ctx.beginPath(); ctx.ellipse(hx - 50 + k * 50, by + bh + 8 + dy, 7, 11, 0, 0, Math.PI * 2); ctx.fill(); } } }
    ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(cx - 95, torsoTop + 40); ctx.lineTo(hx - 40, hy); ctx.stroke(); }
  if (acc.has("shovel")) { const [hx, hy] = handR; ctx.strokeStyle = "#7a5a34"; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(hx - 140, hy - 120); ctx.lineTo(hx + 90, hy + 110); ctx.stroke();
    ctx.fillStyle = "#6c7176"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hx + 70, hy + 90); ctx.lineTo(hx + 170, hy + 150); ctx.lineTo(hx + 130, hy + 220); ctx.lineTo(hx + 40, hy + 160); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#c79a5c"; ctx.beginPath(); ctx.ellipse(hx + 105, hy + 140, 45, 22, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(cx - 95, torsoTop + 40); ctx.lineTo(hx - 90, hy - 70); ctx.stroke(); }
  if (acc.has("fan")) { const [hx, hy] = handR; ctx.save(); ctx.translate(hx, hy - 20); ctx.rotate(-0.4 + o.act * 0.35);
    ctx.fillStyle = "#e8d9a8"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 120, -Math.PI * 0.85, -Math.PI * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2; for (let k = 1; k < 7; k++) { const a = -Math.PI * 0.85 + k * Math.PI * 0.7 / 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); ctx.stroke(); } ctx.restore(); }
  if (o.st === "plug" && !acc.has("plug_hand") && !o.hand) { const [hx, hy] = handR; // M-027: the reaching hand always shows the brass plug, drawn outside the head silhouette
    ctx.fillStyle = "#f2f2f2"; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(hx, hy, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#c9a14a"; ctx.lineWidth = 4; ctx.fillRect(hx - 9, hy - 58, 18, 44); ctx.strokeRect(hx - 9, hy - 58, 18, 44); ctx.fillStyle = "#e8d08a"; ctx.fillRect(hx - 4, hy - 80, 8, 24); }
  if (acc.has("plug_hand")) { const [hx, hy] = handR; ctx.strokeStyle = "#5a2a1e"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(hx, hy + 20); ctx.quadraticCurveTo(hx - 40, hy + 260, hx - 120, torsoBot + 120); ctx.stroke();
    ctx.fillStyle = "#c9a14a"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.fillRect(hx - 12, hy - 50, 24, 70); ctx.strokeRect(hx - 12, hy - 50, 24, 70); ctx.fillStyle = "#e8d08a"; ctx.fillRect(hx - 5, hy - 82, 10, 34); }
  if (acc.has("pin_hand")) { const [hx, hy] = handR; ctx.save(); ctx.translate(hx, hy); ctx.rotate(o.st === "set" ? 0 : 0.5);
    ctx.fillStyle = "#f6f2e8"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -90); ctx.quadraticCurveTo(22, -88, 18, -60); ctx.quadraticCurveTo(10, -40, 14, -20); ctx.quadraticCurveTo(40, 20, 30, 70); ctx.lineTo(-30, 70); ctx.quadraticCurveTo(-40, 20, -14, -20); ctx.quadraticCurveTo(-10, -40, -18, -60); ctx.quadraticCurveTo(-22, -88, 0, -90); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#b3261e"; ctx.fillRect(-15, -52, 30, 6); ctx.fillRect(-15, -42, 30, 6); ctx.restore(); }
  if (acc.has("bowling_ball") && !(o.st === "bowl" && o.act > 0.55)) { const [hx, hy] = handR; ctx.fillStyle = "#16130f"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(hx, hy + 30, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.beginPath(); ctx.ellipse(hx - 20, hy + 8, 18, 10, -0.5, 0, Math.PI * 2); ctx.fill(); }
  if (acc.has("magazine")) { ctx.fillStyle = "#efe7d3"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.fillRect(cx - 135, torsoTop + 60, 270, 200); ctx.strokeRect(cx - 135, torsoTop + 60, 270, 200);
    ctx.beginPath(); ctx.moveTo(cx, torsoTop + 60); ctx.lineTo(cx, torsoTop + 260); ctx.stroke(); ctx.fillStyle = "rgba(26,26,26,0.6)"; for (let l = 0; l < 7; l++) { ctx.fillRect(cx - 120, torsoTop + 80 + l * 24, 100, 7); ctx.fillRect(cx + 20, torsoTop + 80 + l * 24, 100, 7); } }
  if (acc.has("flash_camera")) { const [hx, hy] = handR; ctx.fillStyle = "#2a2a2c"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.fillRect(hx - 150, hy - 60, 130, 100); ctx.strokeRect(hx - 150, hy - 60, 130, 100);
    ctx.fillStyle = "#555"; ctx.beginPath(); ctx.arc(hx - 85, hy - 10, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#d8dde2"; ctx.beginPath(); ctx.moveTo(hx - 20, hy - 120); ctx.lineTo(hx + 40, hy - 170); ctx.lineTo(hx + 40, hy - 40); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (acc.has("milk_carrier")) { const [hx, hy] = handR; // wire carrier: bail handle in the fist, 4 quart bottles in a galvanised rack
    ctx.strokeStyle = "#8a9094"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx - 70, hy + 70); ctx.quadraticCurveTo(hx, hy - 30, hx + 70, hy + 70); ctx.stroke();
    for (let k = 0; k < 4; k++) { const bx = hx - 66 + k * 44, by = hy + 70;
      ctx.fillStyle = k === 2 && o.st === "deliver" && o.act > 0 ? "rgba(220,235,235,0.5)" : "#f8f6f0"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(bx - 18, by + 120); ctx.lineTo(bx - 18, by + 40); ctx.quadraticCurveTo(bx - 18, by + 20, bx - 9, by + 8); ctx.lineTo(bx - 9, by); ctx.lineTo(bx + 9, by); ctx.lineTo(bx + 9, by + 8); ctx.quadraticCurveTo(bx + 18, by + 20, bx + 18, by + 40); ctx.lineTo(bx + 18, by + 120); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#c8322a"; ctx.fillRect(bx - 10, by - 6, 20, 8); }
    ctx.strokeStyle = "#8a9094"; ctx.lineWidth = 5; ctx.strokeRect(hx - 92, hy + 110, 184, 84); ctx.strokeStyle = INK; }
  if (acc.has("bottle_hand") || o.st === "deliver" || o.st === "pick") { const [hx, hy] = handL; const empty = o.st === "pick"; // the bottle being set down / the empty picked up
    ctx.fillStyle = empty ? "rgba(225,240,240,0.55)" : "#f8f6f0"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(hx - 22, hy + 130); ctx.lineTo(hx - 22, hy + 45); ctx.quadraticCurveTo(hx - 22, hy + 22, hx - 11, hy + 10); ctx.lineTo(hx - 11, hy - 5); ctx.lineTo(hx + 11, hy - 5); ctx.lineTo(hx + 11, hy + 10); ctx.quadraticCurveTo(hx + 22, hy + 22, hx + 22, hy + 45); ctx.lineTo(hx + 22, hy + 130); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (!empty) { ctx.fillStyle = "#c8322a"; ctx.fillRect(hx - 12, hy - 10, 24, 8); } }
  if (acc.has("ladle")) { const [hx, hy] = handR; ctx.strokeStyle = "#8a9094"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 60, hy + 210); ctx.stroke();
    ctx.fillStyle = "#aab0b2"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(hx + 66, hy + 232, 40, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  if (acc.has("doll_hand")) { const [hx, hy] = handL; ctx.fillStyle = "#b0403a"; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.fillRect(hx - 22, hy + 10, 44, 70); ctx.strokeRect(hx - 22, hy + 10, 44, 70);
    ctx.fillStyle = "#e8c9a8"; ctx.beginPath(); ctx.arc(hx, hy - 4, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  if (acc.has("bell_hand")) { const [hx, hy] = handR; ctx.fillStyle = "#3a2414"; ctx.fillRect(hx - 8, hy - 60, 16, 60);
    ctx.fillStyle = "#d9a93c"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hx - 50, hy + 70); ctx.quadraticCurveTo(hx - 36, hy, hx, hy - 4); ctx.quadraticCurveTo(hx + 36, hy, hx + 50, hy + 70); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (acc.has("coins_hand")) { const [hx, hy] = handL; ctx.fillStyle = "#e6e2dc"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(hx, hy, 40, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#b87333"; ctx.beginPath(); ctx.arc(hx - 10, hy - 6, 11, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#c9cdd2"; ctx.beginPath(); ctx.arc(hx + 12, hy - 4, 10, 0, Math.PI * 2); ctx.fill(); }
  if (acc.has("torch")) { const [hx, hy] = handR; ctx.strokeStyle = "#5a3c1e"; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(hx - 10, hy + 60); ctx.lineTo(hx + 20, hy - 120); ctx.stroke();
    const fh = 70 * (0.9 + 0.2 * o.flick); const fg = ctx.createRadialGradient(hx + 22, hy - 150, 4, hx + 22, hy - 150, fh);
    fg.addColorStop(0, "rgba(255,245,200,1)"); fg.addColorStop(0.45, "rgba(255,160,50,0.95)"); fg.addColorStop(1, "rgba(220,70,10,0)");
    ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(hx + 22, hy - 150, 32, fh, 0, 0, Math.PI * 2); ctx.fill(); }
  if (o.hand) { const [hx, hy] = o.hand; // drawn after the head so the gripping hand can never hide behind it
    ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(cx + 95, torsoTop + 40); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = "#f2f2f2"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(hx, hy, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
}

type Props = { def: CharacterDef; shot: ShotCharacter; t: number; groundY?: (x: number, z: number) => number };

const Character2DSingle: React.FC<Props> = ({ def, shot, t, groundY }) => {
  let expr = shot.expression; for (const c of shot.expressionChanges ?? []) if (t >= c.t) expr = c.expression;
  let pose = shot.pose ?? "stand"; for (const c of shot.poseChanges ?? []) if (t >= c.t) pose = c.pose;
  const seed = def.id.length * 13.7;
  const cycle = 2 + 3 * hash(Math.floor(t / 3.5) + seed);
  const blink = (t % cycle) < 0.13;
  const mouthOpen = shot.talking ? Math.max(0, Math.sin(t * 17) * 0.6 + Math.sin(t * 7.1) * 0.4) : 0;
  let pos: Vec3 = shot.position, step = 0, bob = 0;
  if (shot.walk && t >= shot.walk.start) {
    const u = ease("easeInOutCubic", (t - shot.walk.start) / (shot.walk.end - shot.walk.start));
    pos = [0, 1, 2].map((i) => shot.position[i] + (shot.walk!.to[i] - shot.position[i]) * u) as Vec3;
    if (u > 0 && u < 1) { step = shot.hop ? 0 : t * 8; bob = shot.hop ? Math.sin(u * Math.PI) * shot.hop : Math.abs(Math.sin(step)) * 0.04 * def.height; }
  }
  // offGround (on the ladder): the declared y is used instead of the ground
  const y = (shot.offGround ? pos[1] : (groundY ? groundY(pos[0], pos[2]) : pos[1])) + bob;
  const acc = new Set<Accessory>(shot.accessories ?? def.accessories ?? []);
  // pole flame: on unless poleLit === false; dies over 0.5 s after poleOutAt
  const poleFlame = shot.poleLit === false ? 0 : shot.poleOutAt !== undefined ? Math.max(0, Math.min(1, 1 - (t - shot.poleOutAt) / 0.5)) : 1;
  const flick = Math.round(hash(Math.floor(t * 15) + seed) * 4) / 4;
  // hat swap: lift 0..0.35, spin 3 turns, kind switches at the middle, settle back
  let hat = shot.hat ?? def.hat, hatColor = shot.hatColor ?? def.hatColor, hatLift = 0, hatSpin = 0;
  if (shot.hatSwap) { const s = shot.hatSwap, u = Math.max(0, Math.min(1, (t - s.at) / s.dur));
    if (u > 0 && u < 1) { hatLift = Math.sin(u * Math.PI) * 230; hatSpin = ease("easeInOutCubic", u) * Math.PI * 6; }
    if (u >= 0.5) { hat = s.to; hatColor = s.toColor; } }
  const crouch = pose === "crouch", reach = pose === "reach", sit = pose === "sit";
  const dangle = sit ? Math.round(Math.sin(t * 3.2 + seed) * 4) / 4 : 0;
  // action cycle (shot-local, deterministic): saw stroke ~2.2 Hz, pole push ~1.1 Hz, tongs lift ramps once, shovel throw, fan flutter
  const st = shot.state ?? ""; const act = st === "saw" ? Math.sin(t * 14) : st === "push" ? Math.sin(t * 7) : st === "lift" ? Math.min(1, Math.max(0, (t - (shot.actFrom ?? 0)) / 0.8)) * 2 - 1
    : st === "shovel" ? Math.sin(t * 6) : st === "fan" ? Math.sin(t * 16) : st === "sweep" ? Math.sin(t * 9) : st === "set" ? Math.sin(t * 6)
    : st === "plug" ? Math.min(1, Math.max(0, (t - (shot.actFrom ?? 0)) / 0.6)) * 2 - 1 : st === "crank" ? t * 1.3
    : st === "bowl" ? Math.min(1, Math.max(0, (t - (shot.actFrom ?? 0)) / 0.7)) * 2 - 1 : st === "clap" ? Math.sin(t * 13)
    : st === "deliver" || st === "pick" || st === "ladle" ? Math.min(1, Math.max(0, (t - (shot.actFrom ?? 0)) / 0.7)) * 2 - 1 : st === "ring" ? Math.sin(t * 16) : st === "wave" ? Math.sin(t * 9) : 0;
  const drip = acc.has("tongs_block") && shot.dripping ? t : 0;
  const pad = shot.hatSwap ? HAT_PAD : 0;
  const key = `${Math.round(act * 12)}|${Math.round(drip * 20)}|${pad}|${expr}|${blink}|${Math.round(mouthOpen * 6)}|${Math.round(step * 4)}|${pose}|${dangle}|${st}|${hat}|${Math.round(hatLift)}|${Math.round(hatSpin * 20)}|${Math.round(poleFlame * 10)}|${flick}|${[...acc].join(",")}|${shot.handCanvas ? shot.handCanvas.map(Math.round).join(",") : ""}`;
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = TEX_W; c.height = TEX_H + pad;
    drawCharacter(c.getContext("2d")!, { hand: shot.handCanvas, pad, face: FACES[expr], blink, mouthOpen, step, crouch, reach, hat, hatColor, acc, poleFlame, flick, hatLift, hatSpin, outfit: def.outfitColor, trim: def.trimColor, act, drip, sit, st, dangle });
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, def]);
  const h = def.height, w = h * (TEX_W / TEX_H), hp = h * (TEX_H + pad) / TEX_H;
  const depthMat = useMemo(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 }), [tex]);
  const hasFire = (acc.has("lighting_pole") && poleFlame > 0.05) || acc.has("torch");
  if (shot.lying) return ( // asleep in bed: flat cut-out lying along +X, head at -X, seen from the side
    <group position={[pos[0], y, pos[2]]}>
      <mesh position={[0, w * 0.22 + Math.sin(t * 1.7) * 0.006, 0]} rotation-z={Math.PI / 2 + Math.sin(t * 1.7) * 0.01} castShadow customDepthMaterial={depthMat}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.45} roughness={1} metalness={0} alphaTest={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>);
  return (
    <group position={[pos[0], y, pos[2]]}>
      {!shot.offGround && (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0]}>
          <circleGeometry args={[w * 0.42, 32]} />
          <meshBasicMaterial color="#000" transparent opacity={0.5} depthWrite={false} />
        </mesh>)}
      <YBillboard>
        <mesh position={[0, hp / 2, 0]} castShadow customDepthMaterial={depthMat}>
          <planeGeometry args={[w, hp]} />
          <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.5} roughness={1} metalness={0} alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      </YBillboard>
      {/* the pole flame / torch is a real light: it lights the coat, the wall and the lamp glass */}
      {hasFire && <pointLight position={[w * 0.3, h * 0.95, 0.15]} intensity={(1.6 + 0.3 * flick) * (acc.has("torch") ? 1.4 : poleFlame)} distance={4.5} decay={2} color="#ffb04a" />}
    </group>
  );
};

/** Public entry: one character, or a seeded crowd when def.crowd > 1 (background extras). */
export const Character2D: React.FC<Props> = ({ def, shot, t, groundY }) => {
  const n = def.crowd ?? 1; const spread = def.crowdSpread ?? [6, 3];
  const members = useMemo(() => {
    const r = mulberry32(def.id.length * 101 + n);
    const hats: HatKind[] = def.crowdHats ?? ["top_hat", "bonnet", "bowler", "top_hat", "cap"];
    const coats = ["#2c2f3a", "#5a2a2e", "#3b4a3a", "#4a3b2c", "#262626", "#6a5a3c"];
    return Array.from({ length: n }, (_, i) => ({ dx: i === 0 ? 0 : (r() - 0.5) * spread[0], dz: i === 0 ? 0 : -r() * spread[1], h: 0.92 + r() * 0.14, dt: r() * 3,
      hat: hats[Math.floor(r() * hats.length)], coat: coats[Math.floor(r() * coats.length)] }));
  }, [def.id, def.crowdHats, n, spread]);
  if (n <= 1) return <Character2DSingle def={def} shot={shot} t={t} groundY={groundY} />;
  return (<>{members.map((m, i) => {
    const p: Vec3 = [shot.position[0] + m.dx, shot.position[1], shot.position[2] + m.dz];
    const walk = shot.walk ? { ...shot.walk, to: [shot.walk.to[0] + m.dx, shot.walk.to[1], shot.walk.to[2] + m.dz] as Vec3 } : undefined;
    const hat = m.hat; const accessories = hat === "bonnet" ? ["shawl" as Accessory] : (shot.accessories ?? def.accessories);
    return <Character2DSingle key={i} def={{ ...def, id: `${def.id}_${i}`, height: def.height * m.h, outfitColor: m.coat }} shot={{ ...shot, position: p, walk, hat, hatColor: hat === "bonnet" ? "#8a6a4a" : hat === "flat_cap" ? "#5d5446" : "#1c1c1c", accessories }} t={t + m.dt} groundY={groundY} />;
  })}</>);
};
