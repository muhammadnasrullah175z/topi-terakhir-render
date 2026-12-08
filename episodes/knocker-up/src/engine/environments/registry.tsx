import React from "react";
import type { KitProps } from "../../types";
import { MillTownKit, millGroundY } from "./MillTownKit";
import { BedroomKit, bedroomGroundY } from "./BedroomKit";
import { IceLakeKit, iceGroundY } from "./IceLakeKit";

/** Locked location kits (kit.json → locations), each with a fixed seed set in the storyboard. */
export const KITS: Record<string, { Component: React.FC<KitProps>; groundY: (x: number, z: number) => number }> = {
  mill_street: { Component: MillTownKit as React.FC<KitProps>, groundY: millGroundY },
  bedroom: { Component: BedroomKit as React.FC<KitProps>, groundY: bedroomGroundY },
  ice_lake: { Component: IceLakeKit as React.FC<KitProps>, groundY: iceGroundY },
};
