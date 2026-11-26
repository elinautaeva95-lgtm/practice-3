// Управление: клавиатура + экранные кнопки (с удержанием)
const keys = { left: false, right: false, jump: false };
let jumpRequested = false;
let active = false;

function setKey(action, pressed) {
  if (!(action in keys)) return;
  if (action === "jump" && pressed && !keys.jump) jumpRequested = true;
  keys[action] = pressed;
}

export function setActive(value) {
  active = !!value;
  if (!active) {
    keys.left = keys.right = keys.jump = false;
    jumpRequested = false;
  }
}

window.addEventListener(
  "keydown",
  (e) => {
    let action = null;
    switch (e.code) {
      case "ArrowLeft":
      case "KeyA":
        action = "left";
        break;
      case "ArrowRight":
      case "KeyD":
        action = "right";
        break;
      case "Space":
      case "KeyW":
      case "ArrowUp":
        action = "jump";
        break;
    }
    if (!action) return;
    if (active) e.preventDefault();
    setKey(action, true);
  },
  { passive: false }
);

window.addEventListener("keyup", (e) => {
  switch (e.code) {
    case "ArrowLeft":
    case "KeyA":
      setKey("left", false);
      break;
    case "ArrowRight":
    case "KeyD":
      setKey("right", false);
      break;
    case "Space":
    case "KeyW":
    case "ArrowUp":
      setKey("jump", false);
      break;
  }
});

export function bindTouchControls(container) {
  if (!container) return;
  container.querySelectorAll(".touch-btn").forEach((btn) => {
    const action = btn.dataset.action;
    const press = (e) => {
      e.preventDefault();
      btn.classList.add("is-pressed");
      setKey(action, true);
    };
    const release = (e) => {
      if (e) e.preventDefault();
      btn.classList.remove("is-pressed");
      setKey(action, false);
    };
    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("pointerleave", release);
    btn.addEventListener("lostpointercapture", release);
  });
}

export function isLeft() {
  return keys.left;
}
export function isRight() {
  return keys.right;
}
export function consumeJump() {
  if (jumpRequested) {
    jumpRequested = false;
    return true;
  }
  return false;
}
export function resetInput() {
  keys.left = keys.right = keys.jump = false;
  jumpRequested = false;
  document.querySelectorAll(".touch-btn.is-pressed").forEach((b) => {
    b.classList.remove("is-pressed");
  });
}