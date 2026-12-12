export type Vec3 = [number, number, number];
export type Expression = "neutral" | "smirk" | "wink" | "shocked" | "angry" | "sad" | "smug" | "scared" | "laughing" | "thinking" | "deadpan" | "tired" | "asleep";
export type EasingName = "linear" | "easeInOutCubic" | "easeOutQuart" | "easeOutBack" | "easeInCubic" | "easeOutCubic";

/** Hat = identity (guide 17). peaked_cap (white) = milkman (this episode), tricorn = town crier (next episode). */
export type HatKind = "cap" | "top_hat" | "cowboy" | "helmet" | "chef" | "none" | "peaked_cap" | "flat_cap" | "bonnet" | "bowler" | "knit_cap" | "headset" | "fedora" | "tricorn" | "pillbox" | "cloche" | "keeper_cap";
export type Accessory = "ladder_shoulder" | "lighting_pole" | "knocker_pole" | "torch" | "mustache" | "scarf" | "shawl" | "lamp_badge" | "pea_shooter" | "ice_saw" | "pole_shoulder" | "pike_pole" | "ice_tongs" | "tongs_block" | "shovel" | "fan" | "apron" | "pin_hand" | "bowling_ball" | "suspenders" | "magazine" | "flash_camera" | "coins_hand" | "long_skirt" | "hair_bun" | "high_collar" | "plug_hand" | "frock_coat" | "sleeve_garters" | "shawl_knit" | "milk_carrier" | "bow_tie" | "change_belt" | "ladle" | "doll_hand" | "bell_hand" | "bottle_hand" | "pinafore" | "crier_sash" | "breeches_boots" | "scroll_hand" | "newspaper_hand" | "hammer_hand" | "staff_hand" | "quill_hand" | "news_bag" | "white_gloves" | "epaulettes" | "aiguillette" | "service_stripes" | "placard_hand" | "beard" | "axe_hand";
export interface CharacterDef {
  id: string; name: string; hat: HatKind; hatColor: string; outfitColor: string; height: number;
  accessories?: Accessory[]; trimColor?: string;
  /** >1 renders a seeded crowd of this character (background extras) */
  crowd?: number; crowdSpread?: [number, number]; crowdHats?: HatKind[]; proportions?: string; notes?: string;
}
export interface HatSwap { at: number; dur: number; to: HatKind; toColor: string }
export interface ShotCharacter {
  id: string; position: Vec3; facing?: number; expression: Expression; talking?: boolean; talkFrom?: number; talkUntil?: number;
  expressionChanges?: { t: number; expression: Expression }[];
  walk?: { to: Vec3; start: number; end: number };
  /** shot-level pose: reach = both arms up (lighting / climbing), crouch = bent legs */
  pose?: "stand" | "crouch" | "reach" | "sit";
  poseChanges?: { t: number; pose: "stand" | "crouch" | "reach" | "sit" }[];
  /** walk with a jump: peak height (m) of the arc added over the walk (pin boy hopping down into / up out of the pit) */
  hop?: number;
  /** declared on purpose when the feet are not on the ground (on the ladder); the reason is required */
  offGround?: string;
  /** shot-level overrides (after the hat transfer, or a shot without the ladder) */
  hat?: HatKind; hatColor?: string; accessories?: Accessory[];
  /** lighting pole flame: lit from the start unless poleLit false; goes out at poleOutAt (shot-local s) */
  poleLit?: boolean; poleOutAt?: number;
  /** stage 5: the hat lifts, spins and becomes the next profession's hat */
  hatSwap?: HatSwap;
  /** lying in bed: the billboard lies flat along +X (head at -X), covered by the bed blanket; declared offGround */
  lying?: boolean;
  state?: string;
  /** offGround riders (Otis platform, car in the shaft view): feet height keys [shot-local t, y] */
  rideY?: [number, number][];
  /** state "lift": when the tongs lift starts (shot-local s); dripping: the block in the tongs drips */
  actFrom?: number; dripping?: boolean;
  /** runtime only (StoryboardShot): canvas position of the right hand, aimed at the 3D plug tip (M-027) */
  handCanvas?: [number, number];
}
export interface ShotCameraDef { fov: number; path: Vec3[]; target: Vec3[]; easing: EasingName; shake?: { t: number; strength: number }[]; }
export interface ShotExtra {
  type: "ladder" | "pole" | "flame" | "timer" | "arc_lamp" | "glow" | "knock_pole" | "window_wake" | "peas" | "coins" | "alarm_clock" | "horse_plow" | "splash" | "crack" | "block_float" | "tong_lift" | "sawdust" | "flies" | "ship" | "chips" | "breath" | "pins" | "ball" | "flying_pin" | "flash" | "wall_clock" | "coins" | "magazine" | "spotter" | "sign" | "cord_plug" | "jack_lamp" | "candlestick" | "strowger" | "document" | "snow" | "milk_bottle" | "bottles" | "milk_crate" | "milk_box" | "dip_can" | "doll" | "milk_wagon" | "order_card" | "carton" | "car" | "hand_bell" | "glow" | "stall" | "cow" | "pigeons" | "tapestry" | "register" | "players_stage" | "notice" | "news_stack" | "lift" | "school_kids_gate" | "scroll_sheet" | "penny" | "hand_path" | "mail_sacks" | "placard";
  /** pins: mode standing|strike|rise|fallen|spot, keep = pin indices left standing; wall_clock: hour; sign/magazine: text */
  mode?: string; keep?: number[]; omit?: number[]; hour?: number; text?: string; rot?: Vec3;
  p: Vec3;
  /** ladder: lean target top point + appear/lift window (shot-local s) */
  top?: Vec3; lift?: [number, number];
  /** pole: p = hand end, top = wick end at the end of lift (it rises from 0.45 m lower) */
  /** flame: lit window (shot-local) */ window?: [number, number];
  /** window_wake: light-on time (shot-local s) */ on?: number;
  /** timer: clock hand reaches the trigger at this shot-local time */ trigger?: number;
  /** knock_pole: p = hand end, top = window point, taps = shot-local tap times, raise = [from, to] lift window */
  taps?: number[]; raise?: [number, number];
  /** alarm_clock: ring = [start, end] shot-local; broken = hand stops at `stopAt`; window_wake: on = light time, head = silhouette appears */
  ring?: [number, number]; broken?: boolean; stopAt?: number; head?: boolean;
  /** peas: launch times (shot-local), flying from p to top; coins: drop times */
  times?: number[];
  color?: string; intensity?: number; size?: number;
  /** horse_plow / ship: travel end point + [start, end] shot-local; splash/crack/chips/sawdust: start time */
  to?: Vec3; span?: [number, number]; at?: number; dir?: number;
  /** milk_box: open window + close time; milk_crate / bottles: n; milk_wagon: name, truck */
  open?: [number, number]; close?: number; n?: number; name?: string; full?: boolean; truck?: boolean;
  /** cord_plug: id of the character whose right hand carries this plug (hand follows the tip, M-027) */
  hand?: string;
  /** hand_path: world-space keys [shot-local t, x, y, z] the right hand of `hand` follows inside span (lever, gate, button) */
  keys?: number[][];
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
  /** shadow-lift grade (SVG gamma exponent < 1) for shots darker than the references (C-06c) */
  grade?: number;
  /** caption centre as a fraction of frame height for this shot (default 0.7): lower it in CU so words never cover the face */
  captionY?: number;
}
export interface EpisodeInfo { slug: string; title: string; kitVersion: string; durationInFrames: number; profession: string; aliases: string[]; next_profession: string; music?: { bpm: number; key: string; file?: string; planFrames?: number }; parts: { n: number; title: string; stage: number; narration?: string; timestamps?: string; measuredDuration?: number }[]; outro?: { fromFrame: number } }
export interface Storyboard { title: string; episode: EpisodeInfo; fps: number; width: number; height: number; dissolveFrames: number; characters: CharacterDef[]; shots: Shot[]; captions?: { text: string; from: number; durationInFrames: number; emphasis?: boolean }[]; audio?: AudioPlan; }
/** Sound design (guide 12): music with narration-driven ducking, continuous ambience bed, action SFX at explicit frames. */
export interface AudioPlan {
  vo?: string[]; music?: string;
  /** baseline music gain in pauses and the multiplier applied during speech (10^(-6/20) by default) */
  musicBase?: number; duckGain?: number; attackFrames?: number; releaseFrames?: number;
  /** measured speech spans on the episode timeline (frames, from the word timestamps + part offsets) */
  speechSpans?: [number, number][];
  /** one continuous ambience bed (all locations, crossfaded) covering frame 0 to the last frame */
  ambience?: { file: string; volume: number; coverage: [number, number] };
  sfx?: { name: string; file: string; from: number; durationInFrames: number; volume: number; shot?: string }[];
}
/** Every environment kit: deterministic from seed, t = episode time, props = per-shot overrides. */
export interface KitProps { seed: number; t: number; props?: Record<string, unknown> }
