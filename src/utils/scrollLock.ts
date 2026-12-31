// Ref-counted body scroll lock shared across BottomSheet & full-screen overlays.
// Uses overflow + overscroll-behavior lock (WITHOUT body position:fixed, which causes
// iOS Safari visual-viewport hit-test misalignment when virtual keyboards open/close
// inside fixed BottomSheets). Combined with BottomSheet's non-passive touchmove guard,
// the underlying page stays locked on both mobile Safari and desktop.

const lockStack: string[] = [];
let prevStyles: {
  htmlOverflow: string;
  htmlOverscroll: string;
  bodyOverflow: string;
  bodyOverscroll: string;
  bodyPaddingRight: string;
} | null = null;

export function lockBodyScroll(token: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (lockStack.includes(token)) return;

  const isFirst = lockStack.length === 0;
  lockStack.push(token);

  if (!isFirst) return;

  const html = document.documentElement;
  const body = document.body;
  const scrollbarGap = window.innerWidth - html.clientWidth;

  prevStyles = {
    htmlOverflow: html.style.overflow,
    htmlOverscroll: html.style.overscrollBehavior,
    bodyOverflow: body.style.overflow,
    bodyOverscroll: body.style.overscrollBehavior,
    bodyPaddingRight: body.style.paddingRight,
  };

  html.style.overflow = 'hidden';
  html.style.overscrollBehavior = 'none';

  body.style.overflow = 'hidden';
  body.style.overscrollBehavior = 'none';
  if (scrollbarGap > 0) {
    body.style.paddingRight = `${scrollbarGap}px`;
  }
}

export function unlockBodyScroll(token: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const idx = lockStack.lastIndexOf(token);
  if (idx >= 0) lockStack.splice(idx, 1);

  if (lockStack.length > 0 || !prevStyles) return;

  const html = document.documentElement;
  const body = document.body;
  const styles = prevStyles;
  prevStyles = null;

  html.style.overflow = styles.htmlOverflow;
  html.style.overscrollBehavior = styles.htmlOverscroll;

  body.style.overflow = styles.bodyOverflow;
  body.style.overscrollBehavior = styles.bodyOverscroll;
  body.style.paddingRight = styles.bodyPaddingRight;
}
