// Motion helpers. Everything respects prefers-reduced-motion.
import { flushSync } from 'svelte';

export const motionOK = () =>
  typeof matchMedia === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isDesktop = () => typeof matchMedia === 'function' && matchMedia('(min-width: 900px)').matches;

/** Run a state change inside a View Transition (direction-aware), or instantly if unsupported. */
export function transition(dir: 'fwd' | 'back', apply: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!doc.startViewTransition || !motionOK()) return apply();
  document.documentElement.dataset.dir = dir;
  doc.startViewTransition(() => flushSync(apply));
}

/** Spring-ish easing for sheets. */
export const springOut = (t: number) => 1 - Math.pow(1 - t, 4) * Math.cos(t * Math.PI * 0.35);
