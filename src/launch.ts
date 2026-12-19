const loader = document.getElementById("launch");
const root = document.getElementById("root")!;
root.inert = true;

// Decode the skill icons while the renderer and model are still loading.
let icons: Promise<unknown> | undefined;
export function prepareIcons() {
  const images = document.querySelectorAll<HTMLImageElement>(".panel img");
  return (icons ??= Promise.allSettled(
    Array.from(images, (img) => img.decode()),
  ));
}

export async function revealPage() {
  if (!loader || loader.classList.contains("ready")) return;
  await Promise.all([document.fonts.ready, prepareIcons()]);
  // Allow font metrics and the final canvas layout to reach the compositor.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      root.inert = false;
      window.dispatchEvent(new Event("portfolio-ready"));
      loader.classList.add("ready");
      window.setTimeout(() => loader.remove(), 500);
    }),
  );
}
