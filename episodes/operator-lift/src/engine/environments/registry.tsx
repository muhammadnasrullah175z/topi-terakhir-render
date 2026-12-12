import React from "react";
import type { KitProps } from "../../types";
import { LobbyKit } from "./LobbyKit";
import { CarKit, ShaftViewKit } from "./CarKit";
import { PalaceKit } from "./PalaceKit";
import { StreetKit, streetGroundY } from "./StreetKit";
import { LighthouseKit, lighthouseGroundY } from "./LighthouseKit";

/** Locked location kits for operator-lift (kit.json → locations), each with a fixed seed set in the storyboard.
 * lobby grows the teaser seed/operator-lift (penyeru-kota); car/shaft, palace, street, lighthouse (teaser seed/penjaga-mercusuar) new.
 * car = inside view (camera rides with the car, shaft slides); shaft = fixed shaft, car rises. */
export const KITS: Record<string, { Component: React.FC<KitProps>; groundY: (x: number, z: number) => number }> = {
  lobby: { Component: LobbyKit as React.FC<KitProps>, groundY: () => 0 },
  car: { Component: CarKit as React.FC<KitProps>, groundY: () => 0 },
  shaft: { Component: ShaftViewKit, groundY: () => 0 },
  palace: { Component: PalaceKit, groundY: () => 0 },
  street: { Component: StreetKit, groundY: streetGroundY },
  lighthouse: { Component: LighthouseKit, groundY: lighthouseGroundY },
};
