import { useEffect } from 'react';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('input, textarea, [contenteditable="true"]'));
}

/**
 * Prevents non-admin users from copying text/HTML, opening right-click context menus,
 * saving page source, or using DevTools/Print shortcuts, while keeping form inputs editable.
 */
export function useContentProtection(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || typeof document === 'undefined' || typeof window === 'undefined') return;

    const onCopyOrCut = (e: ClipboardEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      if (e.clipboardData) {
        e.clipboardData.setData('text/plain', '');
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };

    const onSelectStart = (e: Event) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };

    const onDragStart = (e: DragEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      // Block F12 DevTools
      if (e.key === 'F12') {
        e.preventDefault();
        return;
      }

      // Block DevTools shortcuts: Ctrl+Shift+I/J/C or Cmd+Opt+I/J/C
      if (
        (e.ctrlKey && e.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
        (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(key))
      ) {
        e.preventDefault();
        return;
      }

      // Block View Source (Ctrl/Cmd+U), Save Page HTML (Ctrl/Cmd+S), Print (Ctrl/Cmd+P)
      if (mod && ['u', 's', 'p'].includes(key)) {
        e.preventDefault();
        return;
      }

      // Block Copy / Cut / Select All outside editable inputs
      if (mod && ['c', 'x', 'a'].includes(key) && !isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    document.addEventListener('copy', onCopyOrCut, true);
    document.addEventListener('cut', onCopyOrCut, true);
    document.addEventListener('contextmenu', onContextMenu, true);
    document.addEventListener('selectstart', onSelectStart, true);
    document.addEventListener('dragstart', onDragStart, true);
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('copy', onCopyOrCut, true);
      document.removeEventListener('cut', onCopyOrCut, true);
      document.removeEventListener('contextmenu', onContextMenu, true);
      document.removeEventListener('selectstart', onSelectStart, true);
      document.removeEventListener('dragstart', onDragStart, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [enabled]);
}
