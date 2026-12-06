"use strict";

(() => {
  const navigation = document.getElementById("site-nav");
  if (!navigation) return;
  const trigger = navigation.querySelector("summary");

  navigation.addEventListener("click", event => {
    if (event.target.closest("a[href]")) navigation.open = false;
  });

  document.addEventListener("click", event => {
    if (navigation.open && !navigation.contains(event.target)) navigation.open = false;
  });

  document.addEventListener("keydown", event => {
    if (!navigation.open || event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    navigation.open = false;
    trigger.focus({ preventScroll: true });
  });
})();
