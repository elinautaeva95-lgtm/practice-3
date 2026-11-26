import Player from "./Player.js";
import { aabb, resolvePlayerPlatforms } from "./collision.js";
import * as Input from "./input.js";

const WIDTH = 960;
const HEIGHT = 540;
const MAX_DT = 0.05;
const STORAGE_KEY = "catSaveBest";

const STATE = {
  READY: "ready",
  PLAYING: "playing",
  PAUSED: "paused",
  WIN: "win",
  LOSE: "lose",
};

function readBest() {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    const n = v == null ? 0 : parseInt(v, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function writeBest(value) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
    return true;
  } catch {
    return false;
  }
}

export default class Game {
  constructor(canvas, { onScore, onStatus, onBest } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onScore = onScore || (() => {});
    this.onStatus = onStatus || (() => {});
    this.onBest = onBest || (() => {});

    this.state = STATE.READY;
    this.lastTime = 0;
    this.rafId = null;

    this.stars = Array.from({ length: 70 }, () => ({
      x: Math.random() * WIDTH,
      y: Math.random() * (HEIGHT * 0.55),
      r: Math.random() * 1.4 + 0.4,
      tw: Math.random() * Math.PI * 2,
    }));
    this.petals = Array.from({ length: 22 }, () => ({
      x: Math.random() * WIDTH,
      y: Math.random() * HEIGHT,
      s: Math.random() * 1.5 + 0.8,
      vy: Math.random() * 18 + 10,
      vx: Math.random() * 14 - 7,
      phase: Math.random() * Math.PI * 2,
    }));
    this.time = 0;

    this.best = readBest();
    this.onBest(this.best);

    this.bindVisibility();
    this.setupLevel();
    this.render();
  }

  setupLevel() {
    const groundY = HEIGHT - 60;

    this.platforms = [
      { x: 0, y: groundY, w: WIDTH, h: 60 },
      { x: 120, y: groundY - 90, w: 150, h: 18 },
      { x: 330, y: groundY - 170, w: 140, h: 18 },
      { x: 540, y: groundY - 90, w: 140, h: 18 },
      { x: 740, y: groundY - 170, w: 140, h: 18 },
      { x: 250, y: groundY - 260, w: 130, h: 18 },
    ];

    this.items = [
      { x: 380, y: groundY - 210, w: 22, h: 22, collected: false, t: 0 },
      { x: 300, y: groundY - 300, w: 22, h: 22, collected: false, t: 0 },
      { x: 800, y: groundY - 210, w: 22, h: 22, collected: false, t: 0 },
    ];

    this.hazard = { x: 700, y: groundY - 24, w: 60, h: 24 };
    this.finish = { x: WIDTH - 70, y: groundY - 50, w: 46, h: 50 };

    this.player = new Player(50, groundY - 44);
    this.score = 0;
    this.onScore(this.score);
  }

  start() {
    if (this.state === STATE.PLAYING) return;
    if (this.state === STATE.WIN || this.state === STATE.LOSE) return;
    this.state = STATE.PLAYING;
    Input.setActive(true);
    this.onStatus("Игра идёт");
    this.lastTime = 0;
    this.startLoop();
  }

  pause() {
    if (this.state !== STATE.PLAYING) return;
    this.state = STATE.PAUSED;
    Input.setActive(false);
    Input.resetInput();
    this.onStatus("Пауза");
  }

  resume() {
    if (this.state !== STATE.PAUSED) return;
    this.state = STATE.PLAYING;
    Input.setActive(true);
    this.onStatus("Игра идёт");
    this.lastTime = 0;
  }

  togglePause() {
    if (this.state === STATE.PLAYING) this.pause();
    else if (this.state === STATE.PAUSED) this.resume();
  }

  restart() {
    this.stopLoop();
    this.setupLevel();
    this.state = STATE.READY;
    Input.setActive(false);
    Input.resetInput();
    this.onStatus("Нажми «Старт»");
    this.render();
  }

  bindVisibility() {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.state === STATE.PLAYING) {
        this.pause();
        this.onStatus("Пауза (вкладка неактивна)");
      }
    });
    window.addEventListener("blur", () => {
      if (this.state === STATE.PLAYING) this.pause();
    });
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastTime = 0;
  }

  loop(timestamp) {
    this.rafId = null;

    if (this.lastTime === 0) this.lastTime = timestamp;
    let dt = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;
    if (dt > MAX_DT) dt = MAX_DT;
    if (dt < 0) dt = 0;

    if (this.state === STATE.PLAYING) this.update(dt);

    this.time += dt;
    this.updatePetals(dt);
    this.render();

    if (this.state === STATE.PLAYING || this.state === STATE.PAUSED) {
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    } else {
      this.lastTime = 0;
    }
  }

  updatePetals(dt) {
    for (const p of this.petals) {
      p.y += p.vy * dt;
      p.x += p.vx * dt + Math.sin(this.time * 0.8 + p.phase) * 8 * dt;
      if (p.y > HEIGHT + 10) {
        p.y = -10;
        p.x = Math.random() * WIDTH;
      }
      if (p.x < -10) p.x = WIDTH + 10;
      if (p.x > WIDTH + 10) p.x = -10;
    }
  }

  update(dt) {
    const p = this.player;
    p.update(dt, Input);
    resolvePlayerPlatforms(p, this.platforms, dt);

    if (p.y > HEIGHT + 100) {
      this.lose("Ты упал в пропасть…");
      return;
    }
    if (aabb(p, this.hazard)) {
      this.lose("Вода холодная — не перепрыгнул.");
      return;
    }

    for (const item of this.items) {
      if (item.collected) continue;
      item.t += dt;
      if (aabb(p, item)) {
        item.collected = true;
        this.score += 1;
        this.onScore(this.score);
      }
    }

    if (aabb(p, this.finish)) {
      if (this.score >= this.items.length) this.win();
      else this.onStatus(`Собери все рыбки (${this.score}/3)`);
    }
  }

  win() {
    this.state = STATE.WIN;
    Input.setActive(false);
    Input.resetInput();
    this.stopLoop();
    this.onStatus("Победа! Кот спасён 🐱");
    if (this.score > this.best) {
      this.best = this.score;
      const ok = writeBest(this.best);
      this.onBest(this.best);
      if (!ok) this.onStatus("Победа! (Рекорд не сохранён)");
    }
  }

  lose(reason) {
    this.state = STATE.LOSE;
    Input.setActive(false);
    Input.resetInput();
    this.player.alive = false;
    this.stopLoop();
    this.onStatus(reason + " Нажми «Заново»");
    this.render();
  }

  render() {
    const ctx = this.ctx;
    const t = this.time;

    // Небо
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#1a1535");
    sky.addColorStop(0.55, "#2c1e42");
    sky.addColorStop(1, "#3a2540");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Луна
    const moonX = WIDTH - 150;
    const moonY = 110;
    ctx.save();
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 120);
    moonGlow.addColorStop(0, "rgba(255, 230, 200, 0.55)");
    moonGlow.addColorStop(1, "rgba(255, 230, 200, 0)");
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff1d0";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(220, 200, 170, 0.55)";
    ctx.beginPath();
    ctx.arc(moonX - 14, moonY - 8, 9, 0, Math.PI * 2);
    ctx.arc(moonX + 12, moonY + 6, 7, 0, Math.PI * 2);
    ctx.arc(moonX + 2, moonY + 18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Звёзды
    for (const s of this.stars) {
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + s.tw);
      ctx.globalAlpha = tw;
      ctx.fillStyle = "#ffe9c8";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Горы
    this.drawMountains(ctx, HEIGHT - 120, "#241a35", 0.9);
    this.drawMountains(ctx, HEIGHT - 80, "#1a1230", 1.1);

    // Пагоды
    this.drawPagoda(ctx, 80, HEIGHT - 130, 0.9);
    this.drawPagoda(ctx, 250, HEIGHT - 150, 0.7);
    this.drawPagoda(ctx, 500, HEIGHT - 140, 1.0);

    // Лепестки
    for (const p of this.petals) {
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(this.time + p.phase) * 0.8);
      ctx.fillStyle = "#ffc4d6";
      ctx.beginPath();
      ctx.ellipse(0, 0, p.s * 2.2, p.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Платформы
    for (const p of this.platforms) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(p.x + 3, p.y + 4, p.w, p.h);
      const wood = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      wood.addColorStop(0, "#4b2f26");
      wood.addColorStop(1, "#2f1c17");
      ctx.fillStyle = wood;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#ffb478";
      ctx.fillRect(p.x, p.y, p.w, 3);
      ctx.fillStyle = "rgba(255, 170, 120, 0.35)";
      ctx.fillRect(p.x, p.y - 2, p.w, 8);
    }

    // Опасная зона — вода
    this.drawWater(ctx, this.hazard);

    // Рыбки
    for (const item of this.items) {
      if (item.collected) continue;
      const bob = Math.sin(item.t * 3 + item.x) * 3;
      const cx = item.x + item.w / 2;
      const cy = item.y + item.h / 2 + bob;

      const aura = ctx.createRadialGradient(cx, cy, 1, cx, cy, 20);
      aura.addColorStop(0, "rgba(255, 220, 130, 0.55)");
      aura.addColorStop(1, "rgba(255, 220, 130, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.ellipse(cx, cy, item.w / 2, item.h / 2.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ff9f1c";
      ctx.beginPath();
      ctx.moveTo(cx + item.w / 2, cy);
      ctx.lineTo(cx + item.w / 2 + 7, cy - 6);
      ctx.lineTo(cx + item.w / 2 + 7, cy + 6);
      ctx.closePath();
      ctx.fill();
    }

    // Кот (финиш)
    this.drawCat(ctx, this.finish);

    // Игрок
    this.player.draw(ctx);

    // Оверлей состояний
    if (this.state !== STATE.PLAYING) {
      ctx.fillStyle = "rgba(6, 12, 24, 0.55)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = "#e8eefc";
      ctx.textAlign = "center";
      ctx.font = "bold 34px Segoe UI, sans-serif";

      let text = "";
      if (this.state === STATE.READY) text = "Нажми «Старт» 🐟";
      if (this.state === STATE.PAUSED) text = "Пауза";
      if (this.state === STATE.WIN) text = "Победа! Кот спасён 🐱";
      if (this.state === STATE.LOSE) text = "Поражение";

      ctx.fillText(text, WIDTH / 2, HEIGHT / 2 - 20);

      ctx.font = "18px Segoe UI, sans-serif";
      ctx.fillStyle = "#8fd6ff";
      ctx.fillText(
        `Рыбки: ${this.score} / ${this.items.length}   ·   Рекорд: ${this.best}`,
        WIDTH / 2,
        HEIGHT / 2 + 16
      );

      if (this.state === STATE.WIN || this.state === STATE.LOSE) {
        ctx.fillStyle = "#ffd166";
        ctx.font = "bold 18px Segoe UI, sans-serif";
        ctx.fillText("Нажми «Заново», чтобы сыграть ещё", WIDTH / 2, HEIGHT / 2 + 52);
      }
      ctx.textAlign = "start";
    }
  }

  drawMountains(ctx, baseY, color, scale) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    ctx.lineTo(0, baseY);
    for (let x = 0; x <= WIDTH; x += 80) {
      const y = baseY - Math.sin(x * 0.01 + 1.2) * 30 * scale - 20 * scale;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  drawPagoda(ctx, x, baseY, scale) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#2e2140";

    // Основание
    ctx.fillRect(-25, 20, 50, 60);

    // Ярусы крыш (3 уровня)
    for (let i = 0; i < 3; i++) {
      const y = i * -22;
      const w = 55 - i * 12;
      ctx.beginPath();
      ctx.moveTo(-w, y);
      ctx.lineTo(w, y);
      ctx.lineTo(w - 6, y - 12);
      ctx.lineTo(-w + 6, y - 12);
      ctx.closePath();
      ctx.fill();
    }

    // Шпиль
    ctx.fillRect(-2, -80, 4, 20);
    ctx.restore();
  }

  drawWater(ctx, h) {
    ctx.save();
    // Вода
    const g = ctx.createLinearGradient(0, h.y, 0, h.y + h.h);
    g.addColorStop(0, "#3a5f8a");
    g.addColorStop(1, "#1c3250");
    ctx.fillStyle = g;
    ctx.fillRect(h.x, h.y, h.w, h.h);

    // Рябь
    ctx.strokeStyle = "rgba(180, 220, 255, 0.5)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const yy = h.y + 5 + i * 5;
      ctx.beginPath();
      for (let xx = h.x; xx < h.x + h.w; xx += 10) {
        const wy = yy + Math.sin(xx * 0.2 + this.time * 3) * 1.5;
        if (xx === h.x) ctx.moveTo(xx, wy);
        else ctx.lineTo(xx, wy);
      }
      ctx.stroke();
    }
    // Отражение луны
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = "#fff1d0";
    ctx.beginPath();
    ctx.ellipse(h.x + h.w / 2, h.y + h.h / 2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCat(ctx, f) {
    const cx = f.x + f.w / 2;
    const cy = f.y + f.h / 2;
    const wobble = Math.sin(this.time * 2) * 1.5;

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, f.y + f.h + 2, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#c88b4a";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6 + wobble, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(cx, cy - 12 + wobble, 16, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 22 + wobble);
    ctx.lineTo(cx - 6, cy - 34 + wobble);
    ctx.lineTo(cx - 2, cy - 20 + wobble);
    ctx.closePath();
    ctx.moveTo(cx + 14, cy - 22 + wobble);
    ctx.lineTo(cx + 6, cy - 34 + wobble);
    ctx.lineTo(cx + 2, cy - 20 + wobble);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#8a5528";
    ctx.fillRect(cx - 8, cy - 20 + wobble, 16, 3);
    ctx.fillRect(cx - 6, cy - 8 + wobble, 12, 2);

    ctx.fillStyle = "#0d1b2e";
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 12 + wobble, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy - 12 + wobble, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff6b81";
    ctx.beginPath();
    ctx.arc(cx, cy - 6 + wobble, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}