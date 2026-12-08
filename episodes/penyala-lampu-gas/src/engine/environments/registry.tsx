import React from "react";
import type { KitProps } from "../../types";
import { StreetKit, streetGroundY } from "./StreetKit";

/** Locked location kits (kit.json → locations). One street component, four locations, each with a fixed seed. */
const street = { Component: StreetKit as React.FC<KitProps>, groundY: streetGroundY };
export const KITS: Record<string, { Component: React.FC<KitProps>; groundY: (x: number, z: number) => number }> = {
  london_street: street,
  dark_london_1700s: street,
  pall_mall_1807: street,
  birmingham_street: street,
};
