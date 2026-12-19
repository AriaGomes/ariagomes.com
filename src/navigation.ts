export const pages = ["home", "projects", "skills", "contact"];

export const pageKey = "aria-portfolio:last-section";
function restorePage() {
  const fragment = location.hash.slice(1).toLowerCase();
  let saved;
  try {
    saved = localStorage.getItem(pageKey);
  } catch {
    /* Storage may be blocked. */
  }
  if (!saved || !pages.includes(saved))
    return Math.max(0, pages.indexOf(fragment));
  // Prevent native fragment navigation from overriding the saved position after mount.
  if (fragment && fragment !== saved) {
    history.replaceState(history.state, "", "#" + saved);
  }
  return pages.indexOf(saved);
}

history.scrollRestoration = "manual";
export const initialPage = restorePage();
