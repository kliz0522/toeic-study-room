export function dockPosition(x, left, width, count) {
  return Math.min(count - 1, Math.max(0, (x - left) / (width / count) - 0.5));
}

export function bindDockDrag(dock) {
  const buttons = [...dock.querySelectorAll('button[data-nav]')];
  const hasTouchEvents = 'ontouchstart' in dock;
  let drag = null;
  let suppressClickUntil = 0;

  function begin(x, id, touch, directTap = touch) {
    if (drag) return;
    suppressClickUntil = 0;
    const first = buttons[0].getBoundingClientRect();
    const last = buttons.at(-1).getBoundingClientRect();
    if (first.width === 0) return;
    drag = { id, touch, directTap, x, left: first.left, width: last.right - first.left,
      moved: false, preview: null };
    dock.classList.add('is-pressing');
    update(x, true);
  }

  function update(x, snap = false) {
    const current = dockPosition(x, drag.left, drag.width, buttons.length);
    const position = snap ? Math.round(current) : current;
    dock.style.setProperty('--dock-drag-slot', position);
    const button = buttons[Math.round(position)];
    if (drag.preview !== button) {
      drag.preview?.removeAttribute('data-preview');
      button.setAttribute('data-preview', '');
      drag.preview = button;
    }
    return position;
  }

  function move(x) {
    if (!drag.moved) {
      if (Math.abs(x - drag.x) < 4) return false;
      drag.moved = true;
      if (!drag.touch) dock.setPointerCapture(drag.id);
      dock.classList.add('is-dragging');
    }
    update(x);
    return true;
  }

  function finish(x, cancelled) {
    const swiped = drag.moved;
    let target = null;
    if (!cancelled && drag.moved) target = buttons[Math.round(update(x))];
    else if (!cancelled && drag.directTap) target = drag.preview;
    drag.preview?.removeAttribute('data-preview');
    drag = null;
    if (target) {
      suppressClickUntil = performance.now() + 450;
      if (swiped) target.setAttribute('data-dock-swipe', '');
      target.click();
      target.removeAttribute('data-dock-swipe');
    }
    dock.classList.remove('is-dragging', 'is-pressing');
    dock.style.removeProperty('--dock-drag-slot');
  }

  function matchesPointer(event) {
    return drag && !drag.touch && drag.id === event.pointerId;
  }

  dock.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0 && !(hasTouchEvents && event.pointerType === 'touch')) {
      begin(event.clientX, event.pointerId, false, event.pointerType === 'touch');
    }
  });
  dock.addEventListener('pointermove', event => {
    if (matchesPointer(event)) move(event.clientX);
  });
  dock.addEventListener('pointerup', event => {
    if (matchesPointer(event)) finish(event.clientX, false);
  });
  const cancelPointer = event => {
    if (matchesPointer(event)) finish(event.clientX, true);
  };
  dock.addEventListener('pointercancel', cancelPointer);
  dock.addEventListener('lostpointercapture', cancelPointer);
  dock.addEventListener('pointerleave', event => {
    if (matchesPointer(event) && !drag.moved) finish(event.clientX, true);
  });

  function changedTouch(event) {
    if (drag?.touch) return Array.from(event.changedTouches).find(touch => touch.identifier === drag.id);
  }

  if (hasTouchEvents) {
    dock.addEventListener('touchstart', event => {
      if (event.touches.length !== 1) return;
      const touch = event.changedTouches[0];
      // 先處理手勢，避免點擊被用來停止慣性捲動。
      if (event.cancelable) event.preventDefault();
      begin(touch.clientX, touch.identifier, true);
    }, { passive: false });
    // 觸控移出導覽列時仍保留原始目標。
    dock.addEventListener('touchmove', event => {
      const touch = changedTouch(event);
      if (touch && move(touch.clientX) && event.cancelable) event.preventDefault();
    }, { passive: false });
    dock.addEventListener('touchend', event => {
      const touch = changedTouch(event);
      if (!touch) return;
      if (event.cancelable) event.preventDefault();
      finish(touch.clientX, false);
    }, { passive: false });
    dock.addEventListener('touchcancel', event => {
      const touch = changedTouch(event);
      if (touch) finish(touch.clientX, true);
    });
    dock.addEventListener('contextmenu', event => {
      if (drag?.touch) event.preventDefault();
    });
  }

  dock.addEventListener('click', event => {
    // 手勢已切換頁面，保留鍵盤觸發的點擊。
    if (event.isTrusted && event.detail > 0 && performance.now() < suppressClickUntil) {
      event.stopImmediatePropagation();
    }
  }, true);
}

export function bindAndroidDockViewport(dock) {
  const viewport = window.visualViewport;
  if (!viewport) return;

  let frame = 0;
  let previousEnd;
  function update() {
    frame = 0;
    const end = Math.round(viewport.height + viewport.offsetTop);
    if (end > 0 && end !== previousEnd) {
      dock.style.setProperty('--dock-viewport-end', end + 'px');
      previousEnd = end;
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  viewport.addEventListener('resize', schedule);
  viewport.addEventListener('scroll', schedule);
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  update();
}
