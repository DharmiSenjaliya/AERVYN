import { useEffect, useRef } from 'react';
import InputDeviceManager, { INPUT_DEVICES } from './InputDeviceManager';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled]):not([aria-hidden="true"])',
  'a[href]:not([aria-hidden="true"])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"]):not([disabled])'
].join(', ');

function getTopNavigationContainer() {
  if (typeof document === 'undefined') return null;
  const dialogs = Array.from(document.querySelectorAll('[role="dialog"], [data-gamepad-overlay="true"], .aervyn-modal-surface'));
  for (let i = dialogs.length - 1; i >= 0; i--) {
    const el = dialogs[i];
    if (el.offsetParent !== null || getComputedStyle(el).position === 'fixed') {
      return el;
    }
  }
  return document.getElementById('root') || document.body;
}

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
    const style = getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && el.getClientRects().length > 0;
  });
}

/**
 * Global Controller UI Navigation Bridge
 * Mount once at app root so D-Pad/Stick navigation, A confirm, B back/cancel,
 * visible console focus rings, and submenu focus restoration work seamlessly across menus,
 * pause overlays, settings, inventory, dialogue, puzzles, victory, and game-over screens.
 */
export default function GamepadMenuController() {
  const focusStackRef = useRef([]);

  useEffect(() => {
    const moveFocus = (direction) => {
      const container = getTopNavigationContainer();
      const items = getFocusableElements(container);
      if (items.length === 0) return;

      const current = document.activeElement;
      let idx = items.indexOf(current);

      if (idx === -1) {
        idx = 0;
      } else if (direction === 'down' || direction === 'right') {
        idx = (idx + 1) % items.length;
      } else if (direction === 'up' || direction === 'left') {
        idx = (idx - 1 + items.length) % items.length;
      }

      document.querySelectorAll('.aervyn-gamepad-focused').forEach((el) => el.classList.remove('aervyn-gamepad-focused'));
      const target = items[idx];
      if (target) {
        if (current && current !== target && container !== document.body && !container.contains(current)) {
          focusStackRef.current.push(current);
        }
        target.classList.add('aervyn-gamepad-focused');
        target.focus({ preventScroll: false });
        target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };

    const handleConfirm = () => {
      const container = getTopNavigationContainer();
      const items = getFocusableElements(container);
      const active = items.includes(document.activeElement) ? document.activeElement : items[0];
      if (!active) return;

      active.classList.add('aervyn-gamepad-focused');
      active.click();
    };

    const handleCancel = () => {
      const container = getTopNavigationContainer();
      // Dispatch Escape or trigger explicit modal close / back button
      const closeBtn = container?.querySelector('[aria-label="Close modal"], [data-gamepad-back="true"]');
      if (closeBtn) {
        closeBtn.click();
      } else {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }

      setTimeout(() => {
        const prev = focusStackRef.current.pop();
        if (prev && document.contains(prev) && InputDeviceManager.activeDevice === INPUT_DEVICES.GAMEPAD) {
          prev.classList.add('aervyn-gamepad-focused');
          prev.focus({ preventScroll: true });
        }
      }, 60);
    };

    const onNav = (e) => moveFocus(e.detail?.direction || 'down');

    window.addEventListener('aervyn:gamepad-nav', onNav);
    window.addEventListener('aervyn:gamepad-confirm', handleConfirm);
    window.addEventListener('aervyn:gamepad-cancel', handleCancel);

    return () => {
      window.removeEventListener('aervyn:gamepad-nav', onNav);
      window.removeEventListener('aervyn:gamepad-confirm', handleConfirm);
      window.removeEventListener('aervyn:gamepad-cancel', handleCancel);
    };
  }, []);

  return null;
}
