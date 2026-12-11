import React from "react";
import type { KitProps } from "../../types";
import { RouteKit, routeGroundY } from "./RouteKit";
import { KitchenKit } from "./KitchenKit";
import { MarketKit } from "./MarketKit";
import { StreetKit, streetGroundY } from "./StreetKit";

/** Locked location kits (kit.json → locations), each with a fixed seed set in the storyboard.
 * route/kitchen/market new (pengantar-susu); KitchenKit room shell from library kit/bowling-alley 2.0; StreetKit (penyala-lampu-gas)
 * reused as the stage-5 teaser location of the next profession (town crier), stored as library seed/penyeru-kota. */
export const KITS: Record<string, { Component: React.FC<KitProps>; groundY: (x: number, z: number) => number }> = {
  route: { Component: RouteKit as React.FC<KitProps>, groundY: routeGroundY },
  kitchen: { Component: KitchenKit as React.FC<KitProps>, groundY: () => 0 },
  market: { Component: MarketKit as React.FC<KitProps>, groundY: () => 0 },
  street: { Component: StreetKit as React.FC<KitProps>, groundY: streetGroundY },
};
