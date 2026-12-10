import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Channel "Topi Terakhir" (guide 17): small watermark in every shot (top-left, safe area),
 * which grows into the centred outro over the last seconds (from outroFrom).
 */
const Hat: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 0.62} viewBox="0 0 100 62">
    <rect x="28" y="2" width="44" height="44" rx="3" fill="#111" stroke="#fff" strokeWidth="3" />
    <rect x="28" y="34" width="44" height="7" fill="#d9a93c" />
    <ellipse cx="50" cy="50" rx="46" ry="9" fill="#111" stroke="#fff" strokeWidth="3" />
  </svg>
);

export const ChannelBrand: React.FC<{ outroFrom: number; name?: string }> = ({ outroFrom, name = "Topi Terakhir" }) => {
  const f = useCurrentFrame(); const { width, fps } = useVideoConfig(); const s = width / 1080;
  const k = interpolate(f, [outroFrom, outroFrom + Math.round(0.8 * fps)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ek = k * k * (3 - 2 * k);
  const x = interpolate(ek, [0, 1], [60 * s, width / 2]); const y = interpolate(ek, [0, 1], [150 * s, 360 * s]);
  const scale = interpolate(ek, [0, 1], [1, 2.6]); const op = interpolate(ek, [0, 1], [0.72, 1]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {ek > 0 && <AbsoluteFill style={{ background: `rgba(5,7,14,${0.35 * ek})` }} />}
      <div style={{ position: "absolute", left: x, top: y, transform: `translate(${-50 * ek}%, -50%) scale(${scale})`, transformOrigin: ek > 0.5 ? "center" : "left center",
        display: "flex", alignItems: "center", gap: 10 * s, opacity: op, filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.7))" }}>
        <Hat size={46 * s} />
        <span style={{ fontFamily: "Montserrat, Poppins, Arial Black, sans-serif", fontWeight: 900, fontSize: 30 * s, color: "#fff", letterSpacing: 1.5 * s, WebkitTextStroke: `${2 * s}px #000`, paintOrder: "stroke fill", whiteSpace: "nowrap" }}>{name}</span>
      </div>
    </AbsoluteFill>
  );
};
