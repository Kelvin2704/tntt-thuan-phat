// Ref-counted, iOS Safari-safe body scroll lock shared across BottomSheet & full-screen overlays.
// Prevents the underlying page from scrolling or rubber-banding while preserving exact scrollY,
// even when multiple sheets are stacked (e.g. SearchableSelect or ConfirmSheet inside a FormSheet).

const lockStack: string[] = [];
let savedScrollY = 0;
let prevStyles: {
  htmlOverflow: string;
  htmlOverscroll: string;
  bodyPosition: string;
  bodyTop: string;
  bodyLeft: string;
  bodyRight: string;
  bodyWidth: string;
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
  savedScrollY = window.scrollY || html.scrollTop || body.scrollTop || 0;
  const scrollbarGap = window.innerWidth - html.clientWidth;

  prevStyles = {
    htmlOverflow: html.style.overflow,
    htmlOverscroll: html.style.overscrollBehavior,
    bodyPosition: body.style.position,
    bodyTop: body.style.top,
    bodyLeft: body.style.left,
    bodyRight: body.style.right,
    bodyWidth: body.style.width,
    bodyOverflow: body.style.overflow,
    bodyOverscroll: body.style.overscrollBehavior,
    bodyPaddingRight: body.style.paddingRight,
  };

  html.style.overflow = 'hidden';
  html.style.overscrollBehavior = 'none';

  body.style.position = 'fixed';
  body.style.top = `-${savedScrollY}px`;
  body.style.left = '0';
  body.style.right = '0';
  body.style.width = '100%';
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
  const restoreY = savedScrollY;
  const styles = prevStyles;
  prevStyles = null;

  html.style.overflow = styles.htmlOverflow;
  html.style.overscrollBehavior = styles.htmlOverscroll;

  body.style.position = styles.bodyPosition;
  body.style.top = styles.bodyTop;
  body.style.left = styles.bodyLeft;
  body.style.right = styles.bodyRight;
  body.style.width = styles.bodyWidth;
  body.style.overflow = styles.bodyOverflow;
  body.style.overscrollBehavior = styles.bodyOverscroll;
  body.style.paddingRight = styles.bodyPaddingRight;

  window.scrollTo(0, restoreY);
}
