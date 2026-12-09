import React from "react";
import type { KitProps } from "../../types";
import { IceLakeKit, iceGroundY } from "./IceLakeKit";
import { TownMarketKit, marketGroundY } from "./TownMarketKit";
import { IceHouseKit, iceHouseGroundY } from "./IceHouseKit";
import { HarborKit, harborGroundY } from "./HarborKit";
import { KitchenKit, kitchenGroundY } from "./KitchenKit";

/** Locked location kits (kit.json → locations), each with a fixed seed set in the storyboard. */
export const KITS: Record<string, { Component: React.FC<KitProps>; groundY: (x: number, z: number) => number }> = {
  ice_lake: { Component: IceLakeKit as React.FC<KitProps>, groundY: iceGroundY },
  town_market: { Component: TownMarketKit as React.FC<KitProps>, groundY: marketGroundY },
  ice_house: { Component: IceHouseKit as React.FC<KitProps>, groundY: iceHouseGroundY },
  harbor: { Component: HarborKit as React.FC<KitProps>, groundY: harborGroundY },
  kitchen: { Component: KitchenKit as React.FC<KitProps>, groundY: kitchenGroundY },
};
