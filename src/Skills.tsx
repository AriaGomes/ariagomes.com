import type { SceneProps } from "./types";
import React, { useState } from "react";
import { skillColors } from "./palette";

export const skills: [
  category: string,
  tools: [name: string, icon: string][],
][] = [
  [
    "Frontend",
    [
      ["TypeScript", "typescript"],
      ["JavaScript", "javascript"],
      ["React", "react"],
      ["Next.js", "nextjs"],
      ["Three.js", "threejs"],
      ["Tailwind CSS", "tailwindcss"],
      ["Material UI", "materialui"],
      ["Bootstrap", "bootstrap"],
    ],
  ],
  [
    "Backend",
    [
      ["Node.js", "nodejs"],
      ["Express", "express"],
      ["Socket.IO", "socketio"],
      ["Mongoose", "mongoose"],
      ["PHP", "php"],
      ["Java", "java"],
      ["Python", "python"],
      ["C", "c"],
    ],
  ],
  [
    "Data & tools",
    [
      ["PostgreSQL", "postgresql"],
      ["MySQL", "mysql"],
      ["MongoDB", "mongodb"],
      ["Git", "git"],
      ["Linux", "linux"],
      ["Postman", "postman"],
      ["Ollama", "ollama"],
      ["Hermes Agent", "hermes"],
    ],
  ],
];

// Inline the small marks together so the orbit never waits on individual requests.
const icons = import.meta.glob<string>("./logos/*.{svg,png}", {
  eager: true,
  query: "?inline",
  import: "default",
});
function logo(icon: string) {
  return icons[`./logos/${icon}.svg`] ?? icons[`./logos/${icon}.png`];
}

export function Skills({ state }: SceneProps) {
  const [active, pick] = useState(0);
  const [highlight, mark] = useState<string | null>(null);
  const switchTo = (i: number) => {
    if (state.skill !== i) mark(null);
    state.skill = i;
    state.redraw?.();
    pick(i);
  };
  return (
    <>
      <h2 className="fall">Skills</h2>
      {skills.map(([title, tools], i) => (
        <button
          key={title}
          className="asteroid"
          style={{ "--accent": skillColors[i] }}
          aria-label={title + " — " + tools.map(([name]) => name).join(", ")}
          aria-pressed={active === i}
          onPointerEnter={(e) => {
            if (e.pointerType !== "touch") switchTo(i);
          }}
          onClick={() => switchTo(i)}
          onFocus={() => switchTo(i)}
        >
          <span
            className="ring"
            style={{ "--angle": [-16, 12, -12][i] + "deg" }}
          >
            {tools.map(([name, icon]) => (
              <span
                className="satellite"
                key={icon}
                title={name}
                data-lit={active === i && highlight === name}
                onPointerEnter={(e) => {
                  if (e.pointerType === "touch") return;
                  state.pinnedOrbit = i;
                  switchTo(i);
                  mark(name);
                }}
                onPointerLeave={(e) => {
                  if (state.pinnedOrbit === i) state.pinnedOrbit = null;
                  if (e.pointerType !== "touch") mark(null);
                }}
                onClick={() => {
                  switchTo(i);
                  mark(name);
                }}
              >
                <img
                  loading="eager"
                  data-icon={icon}

                  src={logo(icon)}
                  alt={name}
                />
              </span>
            ))}
          </span>
          <span className="category">{title}</span>
        </button>
      ))}
      <div
        className="legend"
        style={{ "--accent": skillColors[active] }}
        aria-live="polite"
      >
        {skills[active][1].map(([name, icon]) => (
          <span
            key={name}
            data-lit={highlight === name}
            onPointerEnter={() => mark(name)}
            onPointerLeave={() => mark(null)}
          >
            <img loading="eager" data-icon={icon} alt="" src={logo(icon)} />
            {name}
          </span>
        ))}
      </div>
    </>
  );
}
