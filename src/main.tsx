import type { SceneProps, Journey } from "./types";
import React, { useState, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { Orbit, Play, Pause, ChevronsDown } from "lucide-react";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";

import { prepareIcons, revealPage } from "./launch";
import { AssetBoundary } from "./AssetBoundary";
import { Header, Typewriter } from "./Header";
import { Projects } from "./Projects";
import { Skills, skills } from "./Skills";
import { Contact } from "./Contact";
import { pages, initialPage } from "./navigation";
import { useJourney } from "./useJourney";

const Scene = React.lazy(() => import("./Scene"));

function AstronautHandle({ state }: SceneProps) {
  const flight = state.flight;
  function move(e: React.PointerEvent<HTMLButtonElement>) {
    if (flight.pointer !== e.pointerId) return;
    flight.x = e.clientX + flight.dx;
    flight.y = e.clientY + flight.dy;
  }
  return (
    <button
      className="astronaut-handle"
      ref={(el) => {
        flight.handle = el;
      }}
      aria-label="Drag the astronaut or press to launch"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        flight.pointer = e.pointerId;
        flight.dx = flight.x - e.clientX;
        flight.dy = flight.y - e.clientY;
        flight.startX = flight.x;
        flight.startY = flight.y;
      }}
      onPointerMove={move}
      onLostPointerCapture={(e) => {
        if (flight.pointer === e.pointerId) flight.pointer = null;
      }}
      onClick={(e) => {
        if (
          !e.detail ||
          Math.hypot(flight.x - flight.startX, flight.y - flight.startY) < 6
        ) {
          flight.vx = Math.min(innerWidth * 1.6, 1850);
          flight.vy = -innerHeight * 1.1;
          flight.spin = 2 * Math.PI;
        }
      }}
    />
  );
}

function App() {
  const [paused, pause] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [active, setActive] = useState(initialPage);
  const [held, setHeld] = useState(false);
  const [state] = useState<Journey>(() => ({
    paused,
    scanning: false,
    sources: [],
    flight: {
      pointer: null,
      initialized: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      spin: 0,
      dx: 0,
      dy: 0,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
    },
    tracing: false,
    channel: -1,
    longitude: 0,
    project: 0,
    skill: 0,
    orbitTime: skills.map(() => 0),
    pinnedOrbit: null,
    rx: 0,
    ry: 0,
    time: 0,
    progress: initialPage,
    cx: innerWidth / 2,
    cy: innerHeight * 0.33,
    mouse: { x: 0, y: 0 },
    held: false,
    intensity: 0,
  }));
  state.paused = paused;
  state.held = held && !paused;
  useJourney(state, setActive, setHeld);
  useLayoutEffect(() => {
    void prepareIcons();
  }, []);
  useLayoutEffect(() => {
    const section = pages[active];
    const title =
      section === "home"
        ? "Portfolio"
        : section[0].toUpperCase() + section.slice(1);
    document.title = `Aria Gomes - ${title}`;
  }, [active]);
  return (
    <main className={paused ? "paused" : ""}>
      <AssetBoundary onFailure={revealPage}>
        <React.Suspense fallback={null}>
          <Scene state={state} />
        </React.Suspense>
      </AssetBoundary>
      {pages.map((id) => (
        <div key={id} id={id} className="anchor" />
      ))}
      <AstronautHandle state={state} />
      <Header active={active} state={state} />
      <section
        className="panel hero"
        aria-label="Home"
        hidden={initialPage !== 0}
      >
        <h1 className="fall">Aria Gomes</h1>
        <div className="fall">
          <Typewriter paused={paused} />
        </div>
      </section>
      <section
        className="panel work"
        aria-label="Projects"
        hidden={initialPage !== 1}
      >
        <Projects state={state} />
      </section>
      <section
        className="panel abilities"
        aria-label="Skills"
        hidden={initialPage !== 2}
      >
        <Skills state={state} />
      </section>
      <section
        className="panel contact"
        aria-label="Contact"
        hidden={initialPage !== 3}
      >
        <Contact state={state} />
      </section>
      <footer>
        {!paused && (
          <button
            className="boost"
            aria-pressed={held}
            aria-label="Hold to intensify"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setHeld(true);
            }}
            onLostPointerCapture={() => setHeld(false)}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") setHeld(true);
            }}
            onKeyUp={(e) => {
              if (e.key === " " || e.key === "Enter") setHeld(false);
            }}
            onBlur={(e) => {
              if (e.relatedTarget) setHeld(false);
            }}
          >
            <Orbit size={18} />
            <span aria-hidden="true">Hold to intensify</span>
          </button>
        )}
        <div className="steps" inert={active === 0 && !paused}>
          {pages.map((id, i) => (
            <a
              key={id}
              href={"#" + id}
              aria-label={id}
              aria-current={active === i ? "location" : undefined}
            />
          ))}
        </div>
        <a className="next" href={"#" + pages[(active + 1) % pages.length]}>
          {["Scroll to explore", "Skills", "Contact", "Back to top"][active]}
          <ChevronsDown size={21} className={active === 3 ? "reverse" : ""} />
        </a>
        <button
          className="motion"
          title={paused ? "Resume motion" : "Pause motion"}
          aria-label={paused ? "Resume motion" : "Pause motion"}
          onClick={() => {
            setHeld(false);
            pause(!paused);
          }}
        >
          {paused ? <Play size={17} /> : <Pause size={17} />}
        </button>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
