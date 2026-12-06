"use strict";

(() => {
  const root = document.documentElement;
  const settings = document.querySelector("#appearance");
  const motion = document.querySelector("#motion-enabled");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const storageKey = "world-mythology-atlas.appearance";
  const defaults = { skin: "egyptian", mode: "day", motion: "on" };

  function loadAppearance() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return {
        skin: saved?.skin === "plain" ? "plain" : defaults.skin,
        mode: saved?.mode === "night" ? "night" : defaults.mode,
        motion: saved?.motion === "off" ? "off" : defaults.motion,
      };
    } catch {
      return { ...defaults };
    }
  }

  function setAppearance(value) {
    Object.assign(root.dataset, value);
    const pageColor = getComputedStyle(root).getPropertyValue("--page").trim();
    if (pageColor) themeColor.content = pageColor;

    for (const name of ["skin", "mode"]) {
      for (const input of settings.querySelectorAll('input[name="' + name + '"]')) {
        input.checked = value[name] === input.value;
      }
    }
    motion.disabled = reducedMotion.matches;
    motion.checked = value.motion === "on" && !reducedMotion.matches;
    motion.title = reducedMotion.matches ? "已采用系统的减少动态效果设置" : "";
    document.dispatchEvent(new Event("atlas:appearance"));
  }

  const appearance = loadAppearance();
  setAppearance(appearance);
  reducedMotion.addEventListener("change", () => setAppearance(appearance));

  settings.addEventListener("change", event => {
    const input = event.target;
    if (input === motion) appearance.motion = input.checked ? "on" : "off";
    else if (input.name === "skin" || input.name === "mode") appearance[input.name] = input.value;
    else return;

    setAppearance(appearance);
    try {
      localStorage.setItem(storageKey, JSON.stringify(appearance));
    } catch {
      // Some local file contexts disable storage.
    }
  });

  document.addEventListener("click", event => {
    if (settings.open && !settings.contains(event.target)) settings.open = false;
  });
  settings.addEventListener("keydown", event => {
    if (!settings.open || event.key !== "Escape") return;
    event.preventDefault();
    settings.open = false;
    settings.querySelector("summary").focus();
  });
})();
