import { useEffect, type RefObject } from 'react';

export function useHeaderHeightVar(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => document.documentElement.style.setProperty('--app-header-height', `${el.getBoundingClientRect().height}px`);
    sync();
    window.addEventListener('resize', sync);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    observer?.observe(el);
    return () => {
      window.removeEventListener('resize', sync);
      observer?.disconnect();
    };
  }, [ref]);
}
