import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";

/**
 * M-047 wild wall (film-set technique, operator-lift CHECK render 2). The lift car is 1.5 x 1.6 m and a head is 0.5 m wide, so a
 * medium close-up needs the lens 1.9-2.9 m from the face: beyond the car wall. Shots list the camera-side wall in
 * environment.props.wild ("left" | "right" | "back"); that wall (car wall + the shaft wall on the same side, rails, panels on it)
 * keeps casting shadows (the shadow pass ignores colorWrite) but is not drawn, so the light in the car stays identical.
 * continuity.py M-047 checks that the lens is beyond the hidden wall and the whole frustum passes through the wall's own rectangle.
 */
export const Wild: React.FC<{ hide: boolean; children: React.ReactNode }> = ({ hide, children }) => {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!m) return;
      for (const mm of Array.isArray(m) ? m : [m]) { mm.colorWrite = !hide; mm.depthWrite = !hide; }
    });
  });
  return <group ref={ref}>{children}</group>;
};
export const wildSides = (props: Record<string, unknown> | undefined): Set<string> => new Set(((props?.wild as string[] | undefined) ?? []));
