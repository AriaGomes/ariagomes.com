import type { SceneProps } from "./types";
import React from "react";
import { channels } from "./portfolio";

export function Socials({ state }: SceneProps) {
  function highlight(channel: number) {
    state.channel = channel;
    state.redraw?.();
  }
  return (
    <div className="socials">
      {channels.map(([name, href, Icon], i) => (
        <a
          key={name}
          href={href}
          aria-label={name}
          title={name}
          onPointerEnter={() => highlight(i)}
          onPointerLeave={() => highlight(-1)}
          onFocus={() => highlight(i)}
          onBlur={() => highlight(-1)}
        >
          <Icon />
          <span aria-hidden="true">{name}</span>
        </a>
      ))}
    </div>
  );
}
