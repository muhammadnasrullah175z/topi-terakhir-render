import React from "react";
import type { KitProps } from "../../types";
import { ExchangeKit } from "./ExchangeKit";
import { StreetKit, streetGroundY } from "./StreetKit";

/** Locked location kits (kit.json → locations), each with a fixed seed set in the storyboard. StreetKit reused from library (penyala-lampu-gas). */
export const KITS: Record<string, { Component: React.FC<KitProps>; groundY: (x: number, z: number) => number }> = {
  exchange: { Component: ExchangeKit as React.FC<KitProps>, groundY: () => 0 },
  street: { Component: StreetKit as React.FC<KitProps>, groundY: streetGroundY },
};
