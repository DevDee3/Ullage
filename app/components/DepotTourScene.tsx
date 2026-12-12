"use client";

import { useEffect, useRef } from "react";
import { box, gate, ground, hut, pipe, tankArt, tree } from "@/lib/art";

export function DepotTourScene() {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svg.current) return;
    svg.current.innerHTML =
      ground() +
      hut(-4, -2.4, "#ff8a65") + tree(-4, .6) + tree(-3, 2) + tree(-1.4, -2.4) +
      hut(4.6, -2.4, "#7a6ff0") + tankArt(1) + tree(4.6, 1) + tree(6, 2.2) + tree(6.2, -.4) +
      pipe([[2.4, 2.1, .7], [2.4, 3.2, .7], [2.4, 3.2, 0]], 11, "#ffd84d") +
      box(2.2, 3.05, 0, .4, .35, .5, "#ff5a36", "#ff5a36", "#d6431f") +
      gate(0, "#8d88a8");
  }, []);

  return <svg ref={svg} className="tour-scene" viewBox="-540 -175 1040 520" role="img" aria-label="The Ullage depot yard with its tank, road and closed gate" preserveAspectRatio="xMidYMid meet" />;
}
