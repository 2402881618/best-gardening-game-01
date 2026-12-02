// Sunny Patch bootstrap: size the canvas, run the loop, wire mouse and keyboard.
// ?shot=start|play|harvest|autumn&seed=N stages a screenshot scene instead of a
// fresh game; without it the game starts on Spring day 1.
import { newWorld } from './world.js';
import { drawScene, VIEW_W, VIEW_H } from './render.js';
import { handleClick, handleKey, handleMove } from './input.js';
import { playSound, unlockAudio } from './audio.js';
import { worldForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '') || (Date.now() % 2147483647);

const state = shot ? worldForShot(shot, seed) : newWorld(seed);
const ui = {};
const mouse = { x: -100, y: -100 };

let scale = 1;
let offsetX = 0;
let offsetY = 0;
let dpr = 1;

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  offsetX = (window.innerWidth - VIEW_W * scale) / 2;
  offsetY = (window.innerHeight - VIEW_H * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left - offsetX) / scale,
    y: (clientY - rect.top - offsetY) / scale,
  };
}

function sfx(name) {
  playSound(name, state.muted);
}

canvas.addEventListener('pointermove', (event) => {
  const p = toLogical(event.clientX, event.clientY);
  mouse.x = p.x;
  mouse.y = p.y;
  handleMove(state, p.x, p.y);
});
canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  const p = toLogical(event.clientX, event.clientY);
  mouse.x = p.x;
  mouse.y = p.y;
  handleClick(state, ui, p.x, p.y, sfx);
});
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === ' ' || key.startsWith('arrow')) event.preventDefault();
  unlockAudio();
  handleKey(state, ui, key, sfx);
});

let lastStatus = '';
function announce() {
  const text = `Day ${state.day}, ${state.coins} coins, level ${state.level}. ${state.log[0] || ''}`;
  if (text !== lastStatus) {
    lastStatus = text;
    statusEl.textContent = text;
  }
}

function frame(now) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
  drawScene(ctx, state, now, mouse, ui);
  announce();
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);
