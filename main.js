import Game from "./Game.js";
import { bindTouchControls, resetInput } from "./input.js";

const canvas = document.getElementById("game");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const statusEl = document.getElementById("status");

const btnStart = document.getElementById("btnStart");
const btnPause = document.getElementById("btnPause");
const btnResume = document.getElementById("btnResume");
const btnRestart = document.getElementById("btnRestart");

// Мобильные кнопки
const btnMobilePlayPause = document.getElementById("btnMobilePlayPause");
const btnMobileRestart = document.getElementById("btnMobileRestart");

const touchControls = document.getElementById("touchControls");

// Вспомогательная функция для обновления иконки на мобильной кнопке
function updateMobilePlayPauseIcon(state) {
  if (state === "playing") {
    btnMobilePlayPause.textContent = "⏸"; // Две палочки
  } else {
    btnMobilePlayPause.textContent = "▶"; // Треугольник (Старт/Продолжить)
  }
}

const game = new Game(canvas, {
  onScore: (score) => { scoreEl.textContent = String(score); },
  onStatus: (status) => { 
    statusEl.textContent = status; 
    // При смене статуса обновляем иконку
    updateMobilePlayPauseIcon(game.state);
  },
  onBest: (best) => { bestEl.textContent = String(best); },
});

// --- Десктопные кнопки ---
btnStart.addEventListener("click", () => {
  resetInput();
  game.start();
});

btnPause.addEventListener("click", () => {
  game.pause();
});

btnResume.addEventListener("click", () => {
  game.resume();
});

btnRestart.addEventListener("click", () => {
  resetInput();
  game.restart();
});

// --- Мобильные кнопки ---
btnMobilePlayPause.addEventListener("click", () => {
  if (game.state === "playing") {
    game.pause();
  } else if (game.state === "paused") {
    game.resume();
  } else if (game.state === "ready" || game.state === "win" || game.state === "lose") {
    resetInput();
    game.start();
  }
});

btnMobileRestart.addEventListener("click", () => {
  resetInput();
  game.restart();
  // На мобилке после "Заново" сразу запускаем игру
  setTimeout(() => game.start(), 50); 
});

// --- Клавиатура ---
window.addEventListener("keydown", (e) => {
  if (e.code === "KeyP") game.togglePause();
  if (e.code === "KeyR") {
    resetInput();
    game.restart();
  }
});

bindTouchControls(touchControls);
game.render();