"use client";

import { useEffect, useRef } from "react";

const IDLE_DELAY = 500;
const HIGHLIGHT_PADDING = 4;

export default function BlockCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    const highlight = highlightRef.current;
    if (!cursor || !highlight) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const root = document.documentElement;
    let x = 0;
    let y = 0;
    let link: Element | null = null;
    let lastRect = "";
    let idleTimer: number | undefined;

    function placeHighlight(left: number, top: number, width: number, height: number, animate: boolean) {
      highlight!.style.transition = animate ? "" : "none";
      highlight!.style.transform = `translate(${left}px, ${top}px)`;
      highlight!.style.width = `${width}px`;
      highlight!.style.height = `${height}px`;
    }

    function update() {
      cursor!.style.transform = `translate(${x}px, ${y}px)`;

      const target = document.elementFromPoint(x, y);
      const nextLink = target?.closest("a, button") ?? null;
      root.dataset.cursor = nextLink ? "link" : target?.closest("p, li, h1, h2") ? "text" : "block";

      if (nextLink) {
        // A link that wraps has one rect per line; highlight the hovered line.
        const rect =
          Array.from(nextLink.getClientRects()).find(
            (r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom,
          ) ?? nextLink.getBoundingClientRect();
        const rectKey = `${rect.left},${rect.top},${rect.width},${rect.height}`;

        if (nextLink !== link || rectKey !== lastRect) {
          if (!link) {
            // Start from the cursor so the highlight grows out of it.
            placeHighlight(x - 5, y - 10, 10, 20, false);
            highlight!.getBoundingClientRect();
          }
          placeHighlight(
            rect.left - HIGHLIGHT_PADDING,
            rect.top - HIGHLIGHT_PADDING,
            rect.width + HIGHLIGHT_PADDING * 2,
            rect.height + HIGHLIGHT_PADDING * 2,
            nextLink !== link, // Same link moving means scrolling: stay attached.
          );
          lastRect = rectKey;
        }
      }
      link = nextLink;
    }

    function handleMove(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      update();
      delete cursor!.dataset.idle;
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        cursor!.dataset.idle = "";
      }, IDLE_DELAY);
    }

    function handleViewportChange() {
      if (root.dataset.cursor) update();
    }

    function handleDown() {
      cursor!.dataset.pressed = "";
    }

    function handleUp() {
      delete cursor!.dataset.pressed;
    }

    function hide() {
      delete root.dataset.cursor;
      link = null;
      handleUp();
    }

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerdown", handleDown);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    window.addEventListener("scroll", handleViewportChange, { passive: true });
    window.addEventListener("resize", handleViewportChange);
    root.addEventListener("pointerleave", hide);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
      window.removeEventListener("scroll", handleViewportChange);
      window.removeEventListener("resize", handleViewportChange);
      root.removeEventListener("pointerleave", hide);
      window.clearTimeout(idleTimer);
      hide();
    };
  }, []);

  return (
    <>
      <div ref={highlightRef} className="cursor-highlight" aria-hidden="true" />
      <div ref={cursorRef} className="block-cursor" aria-hidden="true">
        <span />
      </div>
    </>
  );
}
