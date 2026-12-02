import { useEffect } from "react";

const EDITABLE =
  "input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea, select, [contenteditable=true]";
const MARGIN = 16;

function resetPadding() {
  document.body.style.paddingBottom = "";
}

// Browsers do not always scroll a focused field above the virtual keyboard, so
// scroll the page until the whole form, submit button included, is visible.
function revealActive() {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement) || !el.matches(EDITABLE)) return;

  // A fixed drawer or dialog cannot scroll the window; its own scroller can.
  if (el.closest("[role=dialog]")) {
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    return;
  }

  const vv = window.visualViewport;
  const visibleTop = vv ? vv.offsetTop : 0;
  const visibleBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
  const overlay = Math.max(0, window.innerHeight - visibleBottom);
  document.body.style.paddingBottom = overlay > 0 ? `${overlay}px` : "";

  const container = el.closest("form") ?? el;
  const rect = container.getBoundingClientRect();
  const field = el.getBoundingClientRect();
  const fits = rect.height + MARGIN * 2 <= visibleBottom - visibleTop;
  const wanted = fits ? rect.bottom + MARGIN - visibleBottom : field.top - visibleTop - MARGIN * 3;
  const delta = Math.min(wanted, field.top - visibleTop - MARGIN);
  if (delta > 1) window.scrollBy({ top: delta, behavior: "smooth" });
}

export function KeyboardAware() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = (delay: number) => {
      clearTimeout(timer);
      timer = setTimeout(revealActive, delay);
    };
    const onFocusIn = (e: FocusEvent) => {
      if (e.target instanceof HTMLElement && e.target.matches(EDITABLE)) schedule(350);
    };
    const onFocusOut = () =>
      setTimeout(() => {
        if (!document.activeElement?.matches?.(EDITABLE)) resetPadding();
      }, 100);
    const onViewportResize = () => {
      const vv = window.visualViewport;
      if (vv && window.innerHeight - vv.height < 1) resetPadding();
      schedule(50);
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    window.visualViewport?.addEventListener("resize", onViewportResize);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      window.visualViewport?.removeEventListener("resize", onViewportResize);
      resetPadding();
    };
  }, []);

  return null;
}
