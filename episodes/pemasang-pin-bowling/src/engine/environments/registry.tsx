import React from "react";
import type { KitProps } from "../../types";
import { BowlingAlleyKit, alleyGroundY } from "./BowlingAlleyKit";
import { StreetKit, streetGroundY } from "./StreetKit";

/** Locked location kits (kit.json → locations), each with a fixed seed set in the storyboard. StreetKit reused from library (penyala-lampu-gas). */
export const KITS: Record<string, { Component: React.FC<KitProps>; groundY: (x: number, z: number) => number }> = {
  bowling_alley: { Component: BowlingAlleyKit as React.FC<KitProps>, groundY: alleyGroundY },
  street: { Component: StreetKit as React.FC<KitProps>, groundY: streetGroundY },
};
