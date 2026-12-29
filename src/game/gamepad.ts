/**
 * Universal Gamepad + D-Pad + Android TV spatial focus navigation helper.
 * Works identically for Web Gamepad API, keyboard arrow keys, and Android TV D-Pad events.
 */

export type NavDirection = 'up' | 'down' | 'left' | 'right';
export type ControllerAction =
  | NavDirection
  | 'confirm'
  | 'back'
  | 'pause'
  | 'prevTab'
  | 'nextTab';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]):not([aria-hidden="true"]), [data-gp-focusable="true"]:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])';

function isVisible(el: HTMLElement): boolean {
  if (!el || !el.isConnected) return false;
  if (el.offsetParent === null && window.getComputedStyle(el).position !== 'fixed') return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 4 && rect.height > 4;
}

export function getActiveFocusScope(): HTMLElement {
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).filter(isVisible);
  if (dialogs.length > 0) return dialogs[dialogs.length - 1];
  return document.body;
}

export function getFocusableElements(scope?: HTMLElement): HTMLElement[] {
  const root = scope || getActiveFocusScope();
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(isVisible);
}

export function focusElement(el: HTMLElement | null) {
  if (!el) return;
  document.querySelectorAll('.gp-focused').forEach((node) => node.classList.remove('gp-focused'));
  el.classList.add('gp-focused');
  el.focus({ preventScroll: true });
  try {
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  } catch {
    // ignore older WebView scrollIntoView quirks
  }
}

export function clearGamepadFocus() {
  document.querySelectorAll('.gp-focused').forEach((node) => node.classList.remove('gp-focused'));
}

export function moveSpatialFocus(dir: NavDirection): HTMLElement | null {
  const items = getFocusableElements();
  if (items.length === 0) return null;

  const active = document.activeElement as HTMLElement | null;
  if (!active || !items.includes(active)) {
    focusElement(items[0]);
    return items[0];
  }

  const aRect = active.getBoundingClientRect();
  const ax = aRect.left + aRect.width / 2;
  const ay = aRect.top + aRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of items) {
    if (el === active) continue;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dx = cx - ax;
    const dy = cy - ay;

    let primary = 0;
    let ortho = 0;
    if (dir === 'right') {
      if (dx <= 6) continue;
      primary = dx;
      ortho = Math.abs(dy);
    } else if (dir === 'left') {
      if (dx >= -6) continue;
      primary = -dx;
      ortho = Math.abs(dy);
    } else if (dir === 'down') {
      if (dy <= 6) continue;
      primary = dy;
      ortho = Math.abs(dx);
    } else if (dir === 'up') {
      if (dy >= -6) continue;
      primary = -dy;
      ortho = Math.abs(dx);
    }

    const score = primary + ortho * 2.25;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  if (best) {
    focusElement(best);
    return best;
  }
  return active;
}

export function activateFocusedElement(): boolean {
  const scope = getActiveFocusScope();
  const items = getFocusableElements(scope);
  const active = document.activeElement as HTMLElement | null;
  if (active && items.includes(active)) {
    if (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA') {
      active.focus();
      return true;
    }
    active.click();
    return true;
  }
  if (items.length > 0) {
    focusElement(items[0]);
    return true;
  }
  return false;
}

export function startGamepadPolling(onAction: (action: ControllerAction) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  let rafId = 0;
  const prevButtons: Record<number, boolean> = {};
  let lastDir: NavDirection | null = null;
  let nextRepeatAt = 0;

  const loop = (now: number) => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = Array.from(pads || []).find((p) => p && p.connected);
    if (pad) {
      const btn = (idx: number) => Boolean(pad.buttons[idx]?.pressed || (pad.buttons[idx]?.value ?? 0) > 0.5);
      const justPressed = (idx: number) => {
        const cur = btn(idx);
        const was = Boolean(prevButtons[idx]);
        prevButtons[idx] = cur;
        return cur && !was;
      };

      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      let dir: NavDirection | null = null;
      if (btn(12) || ay < -0.52) dir = 'up';
      else if (btn(13) || ay > 0.52) dir = 'down';
      else if (btn(14) || ax < -0.52) dir = 'left';
      else if (btn(15) || ax > 0.52) dir = 'right';

      if (dir) {
        if (dir !== lastDir || now >= nextRepeatAt) {
          onAction(dir);
          nextRepeatAt = now + (dir !== lastDir ? 260 : 120);
          lastDir = dir;
        }
      } else {
        lastDir = null;
      }

      if (justPressed(0) || justPressed(2) || justPressed(7)) onAction('confirm'); // A / X / RT
      if (justPressed(1) || justPressed(3)) onAction('back'); // B / Y
      if (justPressed(9) || justPressed(8)) onAction('pause'); // Start / Select
      if (justPressed(4)) onAction('prevTab'); // LB
      if (justPressed(5)) onAction('nextTab'); // RB
    }
    rafId = window.requestAnimationFrame(loop);
  };

  rafId = window.requestAnimationFrame(loop);
  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
  };
}
