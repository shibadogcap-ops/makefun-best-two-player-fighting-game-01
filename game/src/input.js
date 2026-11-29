// Keyboard input for both players on one keyboard. Uses e.code so layouts stay
// sane. Edge-triggered "pressed" state is cleared once per rendered frame by
// endFrame().

const P1_MAP = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};

const P2_MAP = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: ['Numpad1', 'Comma'], heavy: ['Numpad2', 'Period'], special: ['Numpad3', 'Slash'],
};

const PREVENT = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
  'Numpad1', 'Numpad2', 'Numpad3', 'Numpad0', 'Slash', 'Comma', 'Period',
]);

export class Input {
  constructor() {
    this.downSet = new Set();
    this.pressedSet = new Set();
    this.listeners = [];
  }

  attach(target) {
    const onKey = (e) => {
      if (e.type === 'keydown') {
        if (PREVENT.has(e.code)) e.preventDefault();
        if (!e.repeat) {
          this.downSet.add(e.code);
          this.pressedSet.add(e.code);
        }
      } else {
        this.downSet.delete(e.code);
      }
    };
    target.addEventListener('keydown', onKey);
    target.addEventListener('keyup', onKey);
    target.addEventListener('blur', () => this.downSet.clear());
  }

  down(code) { return this.downSet.has(code); }
  pressed(code) { return this.pressedSet.has(code); }
  endFrame() { this.pressedSet.clear(); }

  // Snapshot of one player's intents for this frame.
  player(n) {
    if (n === 1) {
      const m = P1_MAP;
      return {
        left: this.down(m.left), right: this.down(m.right),
        up: this.pressed(m.up), down: this.down(m.down),
        jab: this.pressed(m.jab), heavy: this.pressed(m.heavy), special: this.pressed(m.special),
      };
    }
    const m = P2_MAP;
    const anyDown = (codes) => codes.some((c) => this.down(c));
    const anyPressed = (codes) => codes.some((c) => this.pressed(c));
    return {
      left: this.down(m.left), right: this.down(m.right),
      up: this.pressed(m.up), down: this.down(m.down),
      jab: anyPressed(m.jab), heavy: anyPressed(m.heavy), special: anyPressed(m.special),
    };
  }

  // Global (non-player) keys.
  global(action) {
    if (action === 'confirm') return this.pressed('Enter') || this.pressed('NumpadEnter');
    if (action === 'pause') return this.pressed('Escape') || this.pressed('KeyP');
    if (action === 'mute') return this.pressed('KeyM');
    return false;
  }
}
