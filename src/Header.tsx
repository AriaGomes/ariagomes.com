import type { SceneProps } from "./types";
import React, { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Socials } from "./Socials";
import { pages } from "./navigation";

const roles = [
  "Full Stack Developer",
  "Software Developer",
  "Web Developer",
  "Open Source Contributor",
];

export function Typewriter({ paused }: { paused: boolean }) {
  const [text, setText] = useState(roles[0]);
  useEffect(() => {
    if (paused) {
      setText(roles[0]);
      return;
    }
    let i = 0,
      n = roles[0].length,
      back = true,
      timer: ReturnType<typeof setTimeout>;
    function next() {
      const word = roles[i];
      n += back ? -1 : 1;
      setText(word.slice(0, n));
      let delay = back ? 29 : 65;
      if (n === word.length) {
        back = true;
        delay = 1700;
      }
      if (!n) {
        i = (i + 1) % roles.length;
        back = false;
        delay = 160;
      }
      timer = setTimeout(next, delay);
    }
    // Keep the first role intact while the scene is behind the loader.
    setText(roles[0]);
    const start = () => {
      timer = setTimeout(next, 2100);
    };
    if (document.getElementById("root")?.inert)
      window.addEventListener("portfolio-ready", start, { once: true });
    else start();
    return () => {
      window.removeEventListener("portfolio-ready", start);
      clearTimeout(timer);
    };
  }, [paused]);
  return (
    <div className="role">
      <span className="sr-only">{roles[0]}</span>
      <span aria-hidden="true">{text}</span>
    </div>
  );
}

export function Header({ active, state }: SceneProps & { active: number }) {
  const [open, show] = useState(false);
  return (
    <header onKeyDown={(e) => e.key === "Escape" && show(false)}>
      <nav className={open ? "open" : ""}>
        {pages.map((id, i) => (
          <a
            key={id}
            href={"#" + id}
            aria-current={i === active ? "location" : undefined}
            onClick={() => show(false)}
          >
            {id}
          </a>
        ))}
        <span aria-hidden="true" className="nav-marker" />
      </nav>
      <Socials state={state} />
      <button
        className="menu"
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => show(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </header>
  );
}
