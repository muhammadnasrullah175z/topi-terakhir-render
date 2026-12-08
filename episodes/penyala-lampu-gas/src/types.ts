export type Vec3 = [number, number, number];
export type Expression = "neutral" | "smirk" | "wink" | "shocked" | "angry" | "sad" | "smug" | "scared" | "laughing" | "thinking" | "deadpan" | "tired";
export type EasingName = "linear" | "easeInOutCubic" | "easeOutQuart" | "easeOutBack" | "easeInCubic";

/** Hat = identity (guide 17). peaked_cap = lamplighter's uniform cap, flat_cap = knocker-up (next episode). */
export type HatKind = "cap" | "top_hat" | "cowboy" | "helmet" | "chef" | "none" | "peaked_cap" | "flat_cap" | "bonnet" | "bowler";
export type Accessory = "ladder_shoulder" | "lighting_pole" | "knocker_pole" | "torch" | "mustache" | "scarf" | "shawl" | "lamp_badge";
export interface CharacterDef {
  id: string; name: string; hat: HatKind; hatColor: string; outfitColor: string; height: number;
  accessories?: Accessory[]; trimColor?: string;
  /** >1 renders a seeded crowd of this character (background extras) */
  crowd?: number; crowdSpread?: [number, number]; proportions?: string; notes?: string;
}
export interface HatSwap { at: number; dur: number; to: HatKind; toColor: string }
export interface ShotCharacter {
  id: string; position: Vec3; facing?: number; expression: Expression; talking?: boolean; talkFrom?: number; talkUntil?: number;
  expressionChanges?: { t: number; expression: Expression }[];
  walk?: { to: Vec3; start: number; end: number };
  /** shot-level pose: reach = both arms up (lighting / climbing), crouch = bent legs */
  pose?: "stand" | "crouch" | "reach";
  poseChanges?: { t: number; pose: "stand" | "crouch" | "reach" }[];
  /** declared on purpose when the feet are not on the ground (on the ladder); the reason is required */
  offGround?: string;
  /** shot-level overrides (after the hat transfer, or a shot without the ladder) */
  hat?: HatKind; hatColor?: string; accessories?: Accessory[];
  /** lighting pole flame: lit from the start unless poleLit false; goes out at poleOutAt (shot-local s) */
  poleLit?: boolean; poleOutAt?: number;
  /** stage 5: the hat lifts, spins and becomes the next profession's hat */
  hatSwap?: HatSwap;
  state?: string;
}
export interface ShotCameraDef { fov: number; path: Vec3[]; target: Vec3[]; easing: EasingName; shake?: { t: number; strength: number }[]; }
export interface ShotExtra {
  type: "ladder" | "pole" | "flame" | "timer" | "arc_lamp" | "glow" | "window_tap";
  p: Vec3;
  /** ladder: lean target top point + appear/lift window (shot-local s) */
  top?: Vec3; lift?: [number, number];
  /** pole: p = hand end, top = wick end at the end of lift (it rises from 0.45 m lower) */
  /** flame: lit window (shot-local) */ window?: [number, number];
  /** arc lamp: switch-on time (shot-local s) */ on?: number;
  /** timer: clock hand reaches the trigger at this shot-local time */ trigger?: number;
  color?: string; intensity?: number; size?: number;
}
export interface Shot {
  id: string; stage: 1 | 2 | 3 | 4 | 5; part: number; status?: "TODO" | "DONE"; start: number; duration: number;
  narration: string; purpose: string; action?: string; scale?: string; cameraPlan?: string; ground_y?: number;
  environment: { kit: string; seed: number; props?: Record<string, unknown> }; lighting: string;
  characters: ShotCharacter[]; camera: ShotCameraDef; extras?: ShotExtra[];
  transition_out: "hard_cut" | "dissolve"; cutType?: "continuous" | "new_angle";
  world?: { time_of_day: string; sun_direction: number[]; weather?: string };
  partEnd?: { calm: boolean; type: "cut" | "still_character" | "camera_rest" };
  continuityExceptions?: { field: string; reason: string }[];
  hatTransfer?: { fromHat: string; toHat: string; nextProfession: string };
  props?: string[];
}
export interface EpisodeInfo { slug: string; title: string; kitVersion: string; durationInFrames: number; profession: string; aliases: string[]; next_profession: string; music?: { bpm: number; key: string; file?: string; planFrames?: number }; parts: { n: number; title: string; stage: number; narration?: string; timestamps?: string; measuredDuration?: number }[]; outro?: { fromFrame: number } }
export interface Storyboard { title: string; episode: EpisodeInfo; fps: number; width: number; height: number; dissolveFrames: number; characters: CharacterDef[]; shots: Shot[]; captions?: { text: string; from: number; durationInFrames: number; emphasis?: boolean }[]; audio?: { vo?: string[]; music?: string; musicVolume?: number }; }
/** Every environment kit: deterministic from seed, t = episode time, props = per-shot overrides. */
export interface KitProps { seed: number; t: number; props?: Record<string, unknown> }
