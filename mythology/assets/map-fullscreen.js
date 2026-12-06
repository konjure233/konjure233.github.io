"use strict";

(() => {
  const button = document.getElementById("map-fullscreen");
  const layout = button?.closest(".atlas-layout");
  const browse = document.getElementById("browse");
  const browseButton = document.getElementById("fullscreen-browse");
  if (!layout || !browse || !browseButton) return;

  let mode = null;
  let transitioning = false;
  let originalScroll;
  const background = [];

  function setBrowseOpen(open) {
    const restoreFocus = mode && !open && browse.contains(document.activeElement);
    layout.classList.toggle("map-fullscreen-browse", open);
    browseButton.setAttribute("aria-expanded", String(open));
    browseButton.textContent = open ? "收起目录" : "浏览地区";
    if (restoreFocus) browseButton.focus({ preventScroll: true });
  }

  function hideBackground() {
    for (let branch = layout; branch !== document.body; branch = branch.parentElement) {
      for (const sibling of branch.parentElement.children) {
        if (sibling === branch || sibling.hasAttribute("inert")) continue;
        sibling.setAttribute("inert", "");
        background.push(sibling);
      }
    }
  }

  function activate(nextMode) {
    if (mode) return;
    mode = nextMode;
    layout.classList.add("map-fullscreen-active");
    setBrowseOpen(false);
    if (mode === "fallback") {
      layout.classList.add("map-fullscreen-fallback");
      hideBackground();
    }
    document.documentElement.classList.add("map-fullscreen-open");
    layout.setAttribute("role", "dialog");
    layout.setAttribute("aria-label", "世界地图");
    layout.setAttribute("aria-modal", "true");
    button.setAttribute("aria-label", "退出地图全屏");
    button.title = "退出地图全屏";
    button.focus({ preventScroll: true });
  }

  function deactivate() {
    if (!mode) return;
    mode = null;
    setBrowseOpen(false);
    layout.classList.remove("map-fullscreen-active", "map-fullscreen-fallback");
    document.documentElement.classList.remove("map-fullscreen-open");
    for (const sibling of background.splice(0)) sibling.removeAttribute("inert");
    for (const attribute of ["role", "aria-label", "aria-modal"]) layout.removeAttribute(attribute);
    button.setAttribute("aria-label", "地图全屏");
    button.title = "地图全屏";
    button.focus({ preventScroll: true });
    if (originalScroll) window.scrollTo({ ...originalScroll, behavior: "instant" });
  }

  function syncNativeFullscreen() {
    if (document.fullscreenElement === layout) activate("native");
    else if (mode === "native") deactivate();
  }

  async function toggleFullscreen() {
    if (transitioning) return;
    transitioning = true;
    try {
      if (mode === "native") {
        await document.exitFullscreen().catch(syncNativeFullscreen);
      } else if (mode === "fallback") {
        deactivate();
      } else {
        originalScroll = { top: window.scrollY, left: window.scrollX };
        if (document.fullscreenEnabled && typeof layout.requestFullscreen === "function") {
          try {
            await layout.requestFullscreen();
            syncNativeFullscreen();
            return;
          } catch {
            // Embedded or restricted browsing contexts can deny native fullscreen.
          }
        }
        activate("fallback");
      }
    } finally {
      transitioning = false;
    }
  }

  function handleKeys(event) {
    if (!mode || event.defaultPrevented) return;
    if (event.key === "Escape" && mode === "fallback") {
      event.preventDefault();
      deactivate();
    } else if (event.key === "Tab") {
      const controls = [...layout.querySelectorAll("a[href], button, input, select, textarea, [tabindex]")]
        .filter(control => control.tabIndex >= 0 && !control.disabled && control.getClientRects().length);
      if (!controls.length) return;

      const boundary = event.shiftKey ? controls.at(0) : controls.at(-1);
      if (document.activeElement === boundary || !layout.contains(document.activeElement)) {
        event.preventDefault();
        const next = event.shiftKey ? controls.at(-1) : controls.at(0);
        next.focus();
      }
    }
  }

  button.addEventListener("click", toggleFullscreen);
  browseButton.addEventListener("click", () => {
    if (mode) setBrowseOpen(!layout.classList.contains("map-fullscreen-browse"));
  });
  layout.addEventListener("atlas:open-fullscreen-browse", () => {
    if (mode) setBrowseOpen(true);
  });
  document.addEventListener("fullscreenchange", syncNativeFullscreen);
  document.addEventListener("keydown", handleKeys);
})();
