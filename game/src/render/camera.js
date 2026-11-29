// The camera maps world metres (y up) to the 1024 x 640 logical screen (y down). During a test
// it eases toward the vehicle so the action fills the frame; a shake decays after big snaps.

export const VIEW_W = 1024;
export const VIEW_H = 640;

export class Camera {
  constructor(x = 0, y = 0, zoom = 32) {
    this.x = x;
    this.y = y;
    this.zoom = zoom; // pixels per metre
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.offsetY = 0; // screen-space nudge to keep the scene clear of the HUD
  }

  set(x, y, zoom) {
    this.x = x;
    this.y = y;
    this.zoom = zoom;
  }

  sx(wx) {
    return (wx - this.x) * this.zoom + VIEW_W / 2 + this.shakeX;
  }

  sy(wy) {
    return (this.y - wy) * this.zoom + VIEW_H / 2 + this.offsetY + this.shakeY;
  }

  toWorld(px, py) {
    return { x: (px - VIEW_W / 2 - this.shakeX) / this.zoom + this.x, y: this.y - (py - VIEW_H / 2 - this.offsetY - this.shakeY) / this.zoom };
  }

  /** Ease toward a target centre and zoom. */
  follow(tx, ty, tz, k = 0.08) {
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;
    this.zoom += (tz - this.zoom) * k;
  }

  addShake(amount) {
    this.shake = Math.min(14, this.shake + amount);
  }

  /** Decay the shake; its offsets come from a deterministic wobble of the frame counter. */
  updateShake(frame) {
    this.shake *= 0.88;
    if (this.shake < 0.05) this.shake = 0;
    this.shakeX = Math.sin(frame * 2.7) * this.shake;
    this.shakeY = Math.cos(frame * 3.3) * this.shake * 0.7;
  }
}
