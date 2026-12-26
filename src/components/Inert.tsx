import { useLayoutEffect, useRef, type ReactNode } from 'react';

// Blocks focus, clicks and screen readers while something covers the content,
// then gives focus back to the element that had it.
// React 18 has no typed `inert` prop, so the attribute is set on the element.
export default function Inert({ when, children }: { when: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<Element | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (when) {
      const active = document.activeElement;
      lastFocused.current = root.contains(active) ? active : null;
    }
    root.toggleAttribute('inert', when);
    if (!when) {
      const target = lastFocused.current;
      lastFocused.current = null;
      if (target instanceof HTMLElement || target instanceof SVGElement) target.focus({ preventScroll: true });
    }
  }, [when]);

  return <div ref={ref} className="absolute inset-0">{children}</div>;
}
