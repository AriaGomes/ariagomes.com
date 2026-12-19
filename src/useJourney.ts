import type { Journey } from "./types";
import { useLayoutEffect, useRef } from "react";
import { pages, pageKey, initialPage } from "./navigation";
import { rockPosition, smooth } from "./orbit";

export function useJourney(
  state: Journey,
  setActive: (i: number) => void,
  setHeld: (held: boolean) => void,
) {
  const wake = useRef<() => void>(null);
  useLayoutEffect(() => {
    wake.current?.();
  }, [state.paused]);
  useLayoutEffect(() => {
    const panels = [...document.querySelectorAll<HTMLElement>(".panel")];
    document
      .getElementById(pages[initialPage])!
      .scrollIntoView({ behavior: "instant" });
    let remembered = -1;
    function remember(index: number) {
      if (index === remembered) return;
      remembered = index;
      try {
        localStorage.setItem(pageKey, pages[index]);
      } catch {
        /* Continue without persistence. */
      }
    }
    // Use the snapped destination, even when the 3D animation is still catching up.
    function scrollPosition() {
      const distance = document.documentElement.scrollHeight - innerHeight;
      if (distance <= 0) return state.progress;
      return Math.min(1, Math.max(0, scrollY / distance)) * (pages.length - 1);
    }
    function savePosition() {
      const position = scrollPosition();
      const index = Math.round(position);
      if (pages[index] && Math.abs(position - index) < 0.01) remember(index);
    }
    savePosition();
    const footer = document.querySelector<HTMLElement>("footer")!;
    const nav = document.querySelector<HTMLElement>("nav")!;
    const marker = nav.querySelector<HTMLElement>(".nav-marker")!;
    const links = [...nav.querySelectorAll<HTMLElement>("a")];
    const socials = document.querySelector<HTMLElement>("header .socials")!;
    const destination = document.querySelector<HTMLElement>(".social-target")!;
    const contact = panels[3];
    // Use the same scroll position for the 3D scene, marker and social links.
    function positionHeader(progress: number) {
      if (nav.offsetWidth) {
        const from = Math.floor(progress);
        const phase = progress - from;
        const center = (link: HTMLElement) =>
          link.offsetLeft + link.offsetWidth / 2;
        const x = center(links[from]);
        const next = center(links[Math.min(from + 1, links.length - 1)]);
        marker.style.transform =
          "translateX(" +
          (x + (next - x) * smooth(phase)) +
          "px) scaleX(" +
          (1 + 2 * Math.sin(phase * Math.PI)) +
          ")";
        links.forEach((link, i) => {
          link.style.setProperty(
            "--focus",
            String(1 - smooth(Math.abs(i - progress))),
          );
        });
      }
      const travel = smooth((progress - 2.24) / 0.74);
      if (travel === 0) {
        if (socials.style.transform) socials.removeAttribute("style");
        return;
      }
      const header = socials.offsetParent;
      if (!(header instanceof HTMLElement)) return;
      const dx =
        contact.offsetLeft +
        destination.offsetLeft +
        destination.offsetWidth / 2 -
        header.offsetLeft -
        socials.offsetLeft -
        socials.offsetWidth / 2;
      const dy =
        contact.offsetTop +
        destination.offsetTop +
        destination.offsetHeight / 2 -
        header.offsetTop -
        socials.offsetTop -
        socials.offsetHeight / 2;
      socials.style.transform =
        "translate(" + dx * travel + "px," + dy * travel + "px)";
      socials.style.setProperty("--travel", String(travel));
    }
    const rows = panels.map((panel) => [
      ...panel.querySelectorAll<HTMLElement>(".fall"),
    ]);
    const rocks = [...document.querySelectorAll<HTMLElement>(".asteroid")].map(
      (button) => ({
        button,
        logos: [...button.querySelectorAll<HTMLElement>(".satellite")],
      }),
    );
    const target = { x: 0, y: 0 };
    let frame: number | null = null,
      last = performance.now(),
      prev = -1;
    function isBackground(e: PointerEvent) {
      return (
        e.target instanceof Element &&
        !e.target.closest("a,button,[role=slider]")
      );
    }
    let holdTimer: number | undefined;
    let suppressClick = false;
    let touch: {
      id: number;
      x: number;
      y: number;
      page: number;
      axis: "x" | "y" | null;
    } | null = null;

    function move(e: PointerEvent) {
      if (e.pointerType === "touch") {
        if (!touch || touch.id !== e.pointerId) return;
        const dx = Math.abs(e.clientX - touch.x),
          dy = Math.abs(e.clientY - touch.y);
        if (!touch.axis && Math.hypot(dx, dy) > 10) {
          touch.axis = dy > dx ? "y" : "x";
          clearTimeout(holdTimer);
          setHeld(false);
          state.tracing = false;
          suppressClick = true;
        }
        // Let horizontal drags rotate the globe or sculpture. Reserve
        // vertical motion for section changes, even over those controls.
        if (touch.axis === "y") {
          if (
            e.target instanceof Element &&
            e.target.closest(".globe-control,.sculpture")
          )
            e.stopPropagation();
          return;
        }
        if (!isBackground(e)) return;
      }
      state.tracing = isBackground(e);
      target.x = e.clientX / innerWidth - 0.5;
      target.y = 0.5 - e.clientY / innerHeight;
    }
    function down(e: PointerEvent) {
      if (e.target instanceof Element && e.target.closest("#launch")) return;
      suppressClick = false;
      if (e.pointerType === "touch") {
        if (!e.isPrimary) {
          cancel();
          return;
        }
        if (
          (window.visualViewport?.scale ?? 1) > 1 ||
          (e.target instanceof Element &&
            e.target.closest(".boost,.astronaut-handle"))
        )
          return;
        touch = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          page: Math.round(scrollPosition()),
          axis: null,
        };
        if (!isBackground(e)) return;
        holdTimer = window.setTimeout(() => {
          if (!state.paused && touch && !touch.axis) setHeld(true);
        }, 250);
      } else if (!state.paused && isBackground(e)) setHeld(true);
      move(e);
    }
    function up() {
      clearTimeout(holdTimer);
      touch = null;
      setHeld(false);
    }
    function cancel() {
      up();
      state.tracing = false;
      target.x = target.y = 0;
    }
    function release(e: PointerEvent) {
      if (e.pointerType !== "touch") {
        up();
        return;
      }
      if (touch?.id === e.pointerId) {
        const dy = touch.y - e.clientY;
        const dx = touch.x - e.clientX;
        const threshold = Math.max(38, Math.min(64, innerHeight * 0.065));
        if (
          touch.axis !== "x" &&
          Math.abs(dy) >= threshold &&
          Math.abs(dy) > Math.abs(dx)
        ) {
          suppressClick = true;
          const next = pages[touch.page + Math.sign(dy)];
          if (next)
            document
              .getElementById(next)
              ?.scrollIntoView({ behavior: "instant" });
        }
      }
      cancel();
    }
    // Recalculate settled layout only when controls or viewport dimensions change.
    let lastProgress = -1,
      lastPaused = state.paused;
    function schedule() {
      if (frame === null) frame = requestAnimationFrame(render);
    }
    wake.current = schedule;
    const invalidate = () => {
      lastProgress = -1;
      schedule();
    };
    const observer = new ResizeObserver(invalidate);
    observer.observe(nav);
    observer.observe(footer);
    observer.observe(destination);
    function render(now: number) {
      frame = null;
      if (!state.paused) schedule();
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.12));
      last = now;
      const w = innerWidth,
        h = innerHeight,
        mobile = w / h < 0.95;
      const y = scrollPosition();
      const s = 1 - Math.exp(-dt * 10);
      state.progress += state.paused
        ? y - state.progress
        : Math.min(dt * 1.35, Math.max(-dt * 1.35, (y - state.progress) * s));
      if (Math.abs(y - state.progress) < 0.0005) state.progress = y;
      const p = state.progress;
      if (Math.round(p) !== prev) {
        prev = Math.round(p);
        setActive(prev);
      }
      const side = smooth(p / 0.88) * (1 - smooth((p - 2.1) / 0.9));
      for (const key of ["x", "y"] as const)
        state.mouse[key] = state.paused
          ? 0
          : state.mouse[key] + (target[key] - state.mouse[key]) * s;
      state.cx = w * (0.5 + (mobile ? 0 : 0.28) * side + state.mouse.x * 0.042);
      state.cy =
        h *
        ((mobile ? 0.313 : 0.329) +
          (mobile ? -0.132 : 0.162) * side -
          state.mouse.y * 0.04);
      if (state.paused) state.redraw?.();
      const settled =
        p === lastProgress &&
        lastPaused === state.paused &&
        Number.isInteger(p);
      if (settled && (p !== 2 || state.paused)) return;
      lastProgress = p;
      lastPaused = state.paused;
      state.sources.length = 0;
      panels.forEach((panel, i) => {
        const d = p - i;
        const visible = d > -0.87 && d < 0.87;
        if (!settled) {
          panel.hidden = !visible;
          panel.inert = Math.abs(d) > 0.49;
        }
        if (!visible) return;
        const enter = i === 3 ? smooth((-d - 0.02) / 0.77) : 0;

        if (i === 2) {
          panel.style.opacity = String(smooth((0.81 - Math.abs(d)) / 0.54));
          rocks.forEach(({ button, logos }, k) => {
            const { x, y, size, scale, exit } = rockPosition(state, k, w, h);
            button.style.width = size + "px";
            button.style.transform =
              "translate(" +
              x +
              "px," +
              y +
              "px) translate(-50%,-50%) scale(" +
              scale +
              ")";
            logos.forEach((logo, n) => {
              const a =
                (2 * Math.PI * n) / logos.length +
                state.orbitTime[k] * 0.148 +
                k;
              const depth = Math.sin(a);
              // Keep translation independent of the hover scale so that the
              // icon grows around its center without moving under the pointer.
              logo.style.translate = `calc(-50% + ${50 * Math.cos(a)}cqw) calc(-50% + ${50 * depth}cqh)`;
              logo.style.transform = `scale(${1 + 0.14 * depth})`;
            });
            if (exit > 0)
              state.sources[k] = { x, y, opacity: Math.sin(exit * Math.PI) };
          });
          if (state.paused) {
            rows[i].forEach((el) => (el.style.transform = ""));
            return;
          }
        } else if (state.paused) {
          panel.style.opacity = String(1 - smooth(Math.abs(d) * 2));
          panel.style.transform = "";
          rows[i].forEach((el) => (el.style.transform = ""));
          return;
        } else {
          panel.style.opacity = String(
            (1 - enter) * (1 - smooth((d - 0.62) / 0.21)),
          );
          panel.style.transform = enter
            ? "translateY(" + enter * h * 0.61 + "px)"
            : "";
        }
        if (i === 3) return;
        // The first three dust trails on Skills belong to the asteroids.
        const sourceOffset = i === 2 ? rocks.length : 0;
        // Follow the same path to the horizon in either scroll direction.
        const distance = Math.abs(d);
        rows[i].forEach((el, j) => {
          const t = smooth((distance - 0.008 - j * 0.04) / 0.6);
          if (t === 0) {
            el.style.transform = "none";
            return;
          }
          const dx =
            state.cx - panel.offsetLeft - el.offsetLeft - el.offsetWidth * 0.5;
          const dy =
            state.cy - panel.offsetTop - el.offsetTop - el.offsetHeight * 0.5;
          const arc = Math.sin(t * Math.PI);
          const nearHorizon = i === 2 && mobile;
          const x =
            dx * t + arc * (nearHorizon ? 0.17 : i === 0 ? -0.14 : 0.062) * w;
          const y =
            dy * t +
            arc * (nearHorizon ? 0.035 : j % 2 === 0 ? -0.105 : 0.07) * h;
          if (t > 0 && t < 1)
            state.sources[sourceOffset + j] = {
              x: state.cx - dx + x,
              y: state.cy - dy + y,
              opacity: arc,
            };
          el.style.transform =
            "translate(" +
            x +
            "px," +
            y +
            "px) rotate(" +
            (j % 2 ? -1 : 1) * t * t * 96 +
            "deg) scale(" +
            (1 - t * t) +
            ")";
        });
      });
      if (settled) return;
      // Keep one orbit control mounted, including during reversed scrolls.
      const compact = smooth(p / 0.84);
      footer.style.setProperty("--compact", String(compact));
      footer.style.setProperty("--caption", String(1 - smooth(p / 0.42)));
      footer.style.setProperty(
        "--steps",
        String(state.paused ? 1 : smooth((p - 0.48) / 0.4)),
      );
      positionHeader(p);
    }
    // Translate a short wheel notch or a trackpad gesture into one section.
    let amount = 0,
      lastWheel = 0,
      lockedUntil = 0;
    function wheel(e: WheelEvent) {
      if (document.getElementById("root")?.inert) {
        e.preventDefault();
        return;
      }
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))
        return;
      e.preventDefault();
      const now = performance.now();
      const continuing = now - lastWheel < 140;
      lastWheel = now;
      if (now < lockedUntil) {
        if (continuing) lockedUntil = Math.max(lockedUntil, now + 140);
        return;
      }
      if (!continuing || Math.sign(e.deltaY) !== Math.sign(amount)) amount = 0;
      amount +=
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (Math.abs(amount) < 32) return;
      const next = Math.round(scrollPosition()) + Math.sign(amount);
      if (pages[next])
        document
          .getElementById(pages[next])!
          .scrollIntoView({ behavior: "instant" });
      amount = 0;
      lockedUntil = now + 790;
    }

    function hashchange() {
      const id = location.hash.slice(1).toLowerCase();
      if (pages.includes(id))
        document.getElementById(id)!.scrollIntoView({ behavior: "instant" });
    }
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener("resize", invalidate, { signal });
    window.addEventListener("wheel", wheel, { passive: false, signal });
    window.addEventListener("scroll", savePosition, { signal });
    window.addEventListener("scroll", schedule, { signal });
    window.addEventListener(
      "pagehide",
      () => {
        up();
        savePosition();
      },
      { signal },
    );
    window.addEventListener("hashchange", hashchange, { signal });

    window.addEventListener("pointermove", move, { signal, capture: true });
    window.addEventListener("pointerdown", down, { signal });
    window.addEventListener(
      "pointerout",
      (e) => {
        if (!e.relatedTarget) state.tracing = false;
      },
      { signal },
    );
    window.addEventListener("pointerup", release, { signal });
    window.addEventListener(
      "click",
      (e) => {
        if (suppressClick && e.detail > 0) {
          suppressClick = false;
          e.preventDefault();
          e.stopPropagation();
        }
      },
      { capture: true, signal },
    );
    window.addEventListener("pointercancel", cancel, { signal });
    window.addEventListener("blur", cancel, { signal });
    render(last);
    return () => {
      wake.current = null;
      if (frame !== null) cancelAnimationFrame(frame);
      clearTimeout(holdTimer);
      controller.abort();
      observer.disconnect();
    };
  }, [state]);
}
