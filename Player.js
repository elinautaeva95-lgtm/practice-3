export default class Player {
  constructor(x, y) {
    this.w = 36;
    this.h = 44;

    this.ACCEL = 2200;
    this.MAX_SPEED = 320;
    this.FRICTION = 2400;
    this.GRAVITY = 1800;
    this.JUMP_SPEED = -620;
    this.MAX_FALL = 1400;

    this.animTime = 0;
    this.reset(x, y);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.alive = true;
    this.facing = 1;
    this.animTime = 0;
  }

  update(dt, input) {
    if (!this.alive || dt <= 0) return;

    const left = input.isLeft();
    const right = input.isRight();

    if (left && !right) {
      this.vx -= this.ACCEL * dt;
      this.facing = -1;
    } else if (right && !left) {
      this.vx += this.ACCEL * dt;
      this.facing = 1;
    } else {
      if (this.vx > 0) this.vx = Math.max(0, this.vx - this.FRICTION * dt);
      else if (this.vx < 0) this.vx = Math.min(0, this.vx + this.FRICTION * dt);
    }
    if (this.vx > this.MAX_SPEED) this.vx = this.MAX_SPEED;
    if (this.vx < -this.MAX_SPEED) this.vx = -this.MAX_SPEED;

    if (input.consumeJump() && this.onGround) {
      this.vy = this.JUMP_SPEED;
      this.onGround = false;
    }

    this.vy += this.GRAVITY * dt;
    if (this.vy > this.MAX_FALL) this.vy = this.MAX_FALL;

    const speed = Math.abs(this.vx);
    this.animTime += dt * (this.onGround ? Math.max(1, speed / 60) : 4);
  }

  draw(ctx) {
    const { x, y, w, h, facing } = this;
    const cx = x + w / 2;
    const bottom = y + h;

    ctx.save();
    ctx.globalAlpha = this.onGround ? 0.35 : 0.15;
    ctx.fillStyle = "#120a1c";
    ctx.beginPath();
    ctx.ellipse(cx, bottom + 4, w * 0.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const kimono = this.alive ? "#f5c8a8" : "#6d5a72";
    const accent = this.alive ? "#7a4b6a" : "#4a3c50";
    const scarf = this.alive ? "#ff8a6a" : "#7b5560";
    const skin = this.alive ? "#ffe0c4" : "#c8b8b8";

    const stride =
      this.onGround && Math.abs(this.vx) > 20
        ? Math.sin(this.animTime * 9) * 3
        : 0;
    const bob = !this.onGround ? 0 : Math.sin(this.animTime * 9) * 1.2;

    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 6, bottom - 10);
    ctx.lineTo(cx - 6 + stride, bottom - 1);
    ctx.moveTo(cx + 6, bottom - 10);
    ctx.lineTo(cx + 6 - stride, bottom - 1);
    ctx.stroke();

    ctx.fillStyle = kimono;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.42, bottom - 8 + bob);
    ctx.lineTo(cx + w * 0.42, bottom - 8 + bob);
    ctx.lineTo(cx + w * 0.32, y + 12 + bob);
    ctx.lineTo(cx - w * 0.32, y + 12 + bob);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.fillRect(cx - w * 0.34, y + h * 0.5 + bob, w * 0.68, 5);

    ctx.strokeStyle = scarf;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * facing, y + 14 + bob);
    ctx.quadraticCurveTo(cx - 22 * facing, y + 18 + bob, cx - 26 * facing, y + 10 + bob);
    ctx.stroke();

    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(cx, y + 12 + bob, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2a1f38";
    ctx.beginPath();
    ctx.arc(cx, y + 10 + bob, 12, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 9 * facing, y + 4 + bob, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#1a1024";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    const eyeY = y + 14 + bob;
    if (!this.onGround) {
      ctx.beginPath();
      ctx.moveTo(cx - 6, eyeY);
      ctx.lineTo(cx - 2, eyeY);
      ctx.moveTo(cx + 2, eyeY);
      ctx.lineTo(cx + 6, eyeY);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#1a1024";
      ctx.beginPath();
      ctx.arc(cx - 4, eyeY, 1.6, 0, Math.PI * 2);
      ctx.arc(cx + 4, eyeY, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(255, 140, 130, 0.35)";
    ctx.beginPath();
    ctx.arc(cx - 7, eyeY + 5, 3, 0, Math.PI * 2);
    ctx.arc(cx + 7, eyeY + 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}