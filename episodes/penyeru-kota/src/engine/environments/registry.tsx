import React from "react";
import type { KitProps } from "../../types";
import { SquareKit, squareGroundY } from "./SquareKit";
import { ChapelKit } from "./ChapelKit";
import { InnKit } from "./InnKit";
import { LobbyKit } from "./LobbyKit";

/** Locked location kits (kit.json → locations), each with a fixed seed set in the storyboard.
 * square grows the library seed/penyeru-kota street (seed 89, TerraceHouse facades from penyala-lampu-gas); chapel/inn new;
 * InnKit room shell from KitchenKit (pengantar-susu, library kit/bowling-alley 2.0); lobby = teaser seed/operator-lift. */
export const KITS: Record<string, { Component: React.FC<KitProps>; groundY: (x: number, z: number) => number }> = {
  square: { Component: SquareKit as React.FC<KitProps>, groundY: squareGroundY },
  chapel: { Component: ChapelKit as React.FC<KitProps>, groundY: () => 0 },
  inn: { Component: InnKit as React.FC<KitProps>, groundY: () => 0 },
  lobby: { Component: LobbyKit as React.FC<KitProps>, groundY: () => 0 },
};
