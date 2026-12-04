"use client";

import { useEffect, useEffectEvent, type RefObject } from "react";

// Dropdown/popup ke bahar click ya Esc dabane par onClose chalata hai.
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open]);
}

// Drawer/modal ke liye: dismiss + focus andar laana, Tab ko andar rakhna, body scroll lock, close par focus wapas.
export function useDialog(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  useDismiss(ref, true, onClose);

  useEffect(() => {
    const panel = ref.current;
    const prev = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (panel && !panel.contains(document.activeElement)) panel.focus();

    function trapTab(e: KeyboardEvent) {
      if (e.key !== "Tab" || !panel) return;
      const items = panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex='-1'])");
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", trapTab);
    return () => {
      document.removeEventListener("keydown", trapTab);
      document.body.style.overflow = overflow;
      prev?.focus();
    };
  }, [ref]);
}
