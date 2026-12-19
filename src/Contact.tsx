import type { SceneProps, Journey } from "./types";
import React, { useRef } from "react";

function updateLongitude(control: HTMLElement, state: Journey) {
  state.redraw?.();
  const angle = state.longitude;
  if (Math.abs(angle) > Math.PI)
    state.longitude = Math.atan2(Math.sin(angle), Math.cos(angle));
  control.setAttribute(
    "aria-valuenow",
    String(Math.round((state.longitude * 180) / Math.PI)),
  );
}

export function Contact({ state }: SceneProps) {
  const drag = useRef<number | null>(null);

  return (
    <>
      <h2>Get in touch</h2>
      <div className="social-target" aria-hidden="true" />
      <div
        className="globe-control"
        role="slider"
        aria-label="Rotate Earth"
        aria-valuemin={-180}
        aria-valuemax={180}
        aria-valuenow={0}
        tabIndex={0}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = e.clientX;
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onPointerMove={(e) => {
          if (drag.current === null) return;
          state.longitude -= ((e.clientX - drag.current) * 4) / innerWidth;
          drag.current = e.clientX;
          updateLongitude(e.currentTarget, state);
        }}
        onKeyDown={(e) => {
          if (
            ![
              "ArrowLeft",
              "ArrowRight",
              "ArrowUp",
              "ArrowDown",
              "Home",
              "End",
            ].includes(e.key)
          )
            return;
          e.preventDefault();
          if (e.key === "Home") state.longitude = -Math.PI;
          else if (e.key === "End") state.longitude = Math.PI;
          else
            state.longitude += ["ArrowRight", "ArrowUp"].includes(e.key)
              ? 0.15
              : -0.15;
          updateLongitude(e.currentTarget, state);
        }}
      />
    </>
  );
}
