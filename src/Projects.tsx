import type { SceneProps } from "./types";
import React, { useRef, useState } from "react";
import { Github } from "lucide-react";
import { spectra } from "./palette";
import { github, projects } from "./portfolio";

export function Projects({ state }: SceneProps) {
  const [picked, select] = useState(0);
  const drag = useRef<[number, number] | null>(null);
  const [title, desc, stack, path] = projects[picked];
  return (
    <>
      <h2 className="fall">Projects</h2>
      <div className="fall options" style={{ "--accent": spectra[picked] }}>
        {projects.map(([name, , , , Icon], i) => (
          <button
            key={name}
            aria-pressed={picked === i}
            onClick={() => {
              state.project = i;
              state.rx = state.ry = 0;
              select(i);
              state.redraw?.();
            }}
          >
            <Icon />
            {name}
          </button>
        ))}
      </div>
      <div
        className="fall summary"
        style={{ "--accent": spectra[picked] }}
        aria-live="polite"
      >
        <p>{desc}</p>
        <small>{stack}</small>
        <div className="links">
          <a
            href={github + "/" + path}
            target="_blank"
            rel="noreferrer"
            aria-label={title + " on GitHub"}
          >
            <Github size={18} />
            View code
          </a>
          {picked === 0 && (
            <a
              href="https://ascii-playground.vercel.app"
              target="_blank"
              rel="noreferrer"
            >
              Live demo
            </a>
          )}
        </div>
      </div>
      <button
        className="sculpture"
        onPointerEnter={() => (state.scanning = true)}
        onPointerLeave={() => (state.scanning = false)}
        aria-label={"Rotate " + title + " sculpture. Drag or use arrow keys."}
        onPointerDown={(e) => {
          drag.current = [e.clientX, e.clientY];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onPointerMove={(e) => {
          if (!drag.current) return;
          state.ry += (e.clientX - drag.current[0]) * 0.014;
          state.rx += (e.clientY - drag.current[1]) * 0.014;
          state.redraw?.();
          drag.current = [e.clientX, e.clientY];
        }}
        onKeyDown={(e) => {
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            state.redraw?.();
            state.ry +=
              e.key === "ArrowLeft" ? -0.25 : e.key === "ArrowRight" ? 0.25 : 0;
            state.rx +=
              e.key === "ArrowUp" ? -0.25 : e.key === "ArrowDown" ? 0.25 : 0;
          }
        }}
      />
    </>
  );
}
