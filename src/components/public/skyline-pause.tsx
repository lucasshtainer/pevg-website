"use client";
import { useEffect } from "react";

/** Stops the walking figures when nobody can see them. */
export function SkylinePause() {
  useEffect(() => {
    const svg = document.getElementById("skyline");
    if (!svg) return;
    let onScreen = true;
    const update = () => svg.classList.toggle("is-paused", !onScreen || document.hidden);
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      update();
    });
    watcher.observe(svg);
    document.addEventListener("visibilitychange", update);
    return () => {
      watcher.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return null;
}
