// Every pixel Sunny Patch draws: sky, beds, crops, panels, the gardener and the
// tool in their hand. All art is drawn with canvas paths — no image files.
import { CROPS, CROP_ORDER, sellPrice } from './crops.js';
import {
  BEDS, PLOTS_PER_BED, SEASONS, SEASON_COLORS, WEATHER_LABEL,
  basketValue, cropStage, plotX, plotY,
} from './world.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

const CREAM = '#fff8e7';
const PANEL = '#fffdf4';
const INK = '#4a3226';
const MUTED = '#8a6f5c';
const WOOD = '#a9744f';
const WOOD_DARK = '#8a5a3b';
const GREEN = '#5da24a';
const GOLD = '#f2b234';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = '#e8d9b8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one crop at growth stage 0..3, centred at (x, y), about `s` px tall. */
export function drawCrop(ctx, type, stage, x, y, s, wilted, time) {
  const crop = CROPS[type];
  const sway = Math.sin(time / 900 + x * 0.05) * (stage >= 2 ? 2.5 : 1);
  const leafColor = wilted ? '#9a8a6a' : crop.leaf;
  const fruitColor = wilted ? '#a08a72' : crop.fruit;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wilted ? 0.12 : 0);
  if (stage === 0) {
    // A fresh seed mound with two tiny leaves.
    ctx.fillStyle = '#5d3a24';
    ctx.beginPath();
    ctx.ellipse(0, 2, s * 0.22, s * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, -3, 0, s * 0.22, -0.7, leafColor);
    leaf(ctx, 3, 0, s * 0.22, 0.7, leafColor);
  } else if (stage === 1) {
    ctx.strokeStyle = leafColor;
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.12);
    ctx.quadraticCurveTo(sway, -s * 0.1, sway, -s * 0.22);
    ctx.stroke();
    leaf(ctx, sway * 0.5, -s * 0.1, s * 0.3, -0.8, leafColor);
    leaf(ctx, sway * 0.5, -s * 0.12, s * 0.3, 0.8, leafColor);
    leaf(ctx, sway, -s * 0.22, s * 0.26, -0.2, leafColor);
  } else if (stage === 2) {
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      leaf(ctx, 0, s * 0.1, s * 0.42, a, i % 2 ? leafColor : shade(leafColor, -14));
    }
    ctx.fillStyle = leafColor;
    ctx.beginPath();
    ctx.arc(0, s * 0.02, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawMatureCrop(ctx, type, s, leafColor, fruitColor, sway, time);
  }
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

function drawMatureCrop(ctx, type, s, leafColor, fruitColor, sway, time) {
  if (type === 'radish') {
    for (let i = 0; i < 4; i += 1) leaf(ctx, 0, -s * 0.08, s * 0.4, -0.9 + i * 0.6, leafColor);
    ctx.fillStyle = fruitColor;
    ctx.beginPath();
    ctx.arc(0, s * 0.1, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(-s * 0.08, s * 0.02, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'lettuce') {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      leaf(ctx, Math.cos(a) * s * 0.1, s * 0.05 + Math.sin(a) * s * 0.08, s * 0.4, a - Math.PI / 2, i % 2 ? leafColor : shade(leafColor, 18));
    }
    ctx.fillStyle = '#c4e88a';
    ctx.beginPath();
    ctx.arc(0, -s * 0.02, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'carrot') {
    for (let i = 0; i < 5; i += 1) leaf(ctx, 0, -s * 0.14, s * 0.42, -1 + i * 0.5, leafColor);
    ctx.fillStyle = fruitColor;
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, s * 0.02);
    ctx.lineTo(s * 0.16, s * 0.02);
    ctx.lineTo(0, s * 0.34);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'strawberry') {
    for (let i = 0; i < 5; i += 1) leaf(ctx, 0, s * 0.08, s * 0.36, -1.1 + i * 0.55, leafColor);
    for (const [dx, dy] of [[-0.2, 0.12], [0.18, 0.1], [0, 0.26]]) {
      ctx.fillStyle = fruitColor;
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, s * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(dx * s - 1, dy * s - 3, 2, 2);
    }
  } else if (type === 'tomato') {
    ctx.strokeStyle = '#3a6b2f';
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.3);
    ctx.quadraticCurveTo(sway, 0, sway, -s * 0.3);
    ctx.stroke();
    leaf(ctx, sway * 0.5, -s * 0.08, s * 0.34, -0.9, leafColor);
    leaf(ctx, sway * 0.5, -s * 0.16, s * 0.34, 0.9, leafColor);
    for (const [dx, dy] of [[-0.18, -0.05], [0.16, -0.14], [0, 0.08]]) {
      ctx.fillStyle = fruitColor;
      ctx.beginPath();
      ctx.arc((sway + dx * s), dy * s, s * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.arc(sway + dx * s - s * 0.04, dy * s - s * 0.04, s * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'pumpkin') {
    for (let i = 0; i < 4; i += 1) leaf(ctx, -s * 0.2, s * 0.1, s * 0.4, -1.2 + i * 0.8, leafColor);
    ctx.fillStyle = fruitColor;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.14, s * 0.36, s * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,50,0,0.5)';
    ctx.lineWidth = 2;
    for (const dx of [-0.18, 0, 0.18]) {
      ctx.beginPath();
      ctx.ellipse(dx * s, s * 0.14, s * 0.07, s * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4a7a35';
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.08);
    ctx.quadraticCurveTo(s * 0.05, -s * 0.2, s * 0.14, -s * 0.2);
    ctx.stroke();
  } else if (type === 'kale') {
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + time / 4000;
      ctx.save();
      ctx.translate(Math.cos(a) * s * 0.08, s * 0.05 + Math.sin(a) * s * 0.06);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 ? leafColor : shade(leafColor, 20);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.2, s * 0.13, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

/** A watering can, drawn at (x, y) with its spout pointing left-down. */
export function drawWateringCan(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5b8dd9';
  rr(ctx, -s * 0.42, -s * 0.28, s * 0.84, s * 0.56, s * 0.12);
  ctx.fill();
  ctx.strokeStyle = '#3a6aa8';
  ctx.lineWidth = s * 0.05;
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, -s * 0.1);
  ctx.lineTo(-s * 0.78, s * 0.08);
  ctx.lineTo(-s * 0.72, s * 0.2);
  ctx.lineTo(-s * 0.36, s * 0.12);
  ctx.closePath();
  ctx.fillStyle = '#5b8dd9';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-s * 0.76, s * 0.14, s * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = '#7fb3e8';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.42, -s * 0.18, s * 0.16, 0, Math.PI);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-s * 0.3, -s * 0.2, s * 0.5, s * 0.08);
  ctx.restore();
}

function drawGloveIcon(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e8a34c';
  rr(ctx, -s * 0.3, -s * 0.1, s * 0.6, s * 0.42, s * 0.12);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    rr(ctx, -s * 0.3 + i * s * 0.15, -s * 0.34, s * 0.12, s * 0.3, s * 0.06);
    ctx.fill();
  }
  ctx.fillStyle = '#c47f2e';
  ctx.fillRect(-s * 0.3, s * 0.22, s * 0.6, s * 0.1);
  ctx.restore();
}

function drawSprayIcon(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#7fb069';
  rr(ctx, -s * 0.22, -s * 0.1, s * 0.44, s * 0.44, s * 0.08);
  ctx.fill();
  ctx.fillStyle = '#5a8a4a';
  ctx.fillRect(-s * 0.12, -s * 0.34, s * 0.24, s * 0.26);
  ctx.fillStyle = '#3a5a30';
  ctx.fillRect(-s * 0.3, -s * 0.4, s * 0.34, s * 0.1);
  ctx.fillStyle = '#bfe3ff';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(-s * 0.42 - i * s * 0.08, -s * 0.44 - i * s * 0.04, s * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSeedPacket(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#fffdf4';
  rr(ctx, -s * 0.3, -s * 0.36, s * 0.6, s * 0.72, s * 0.06);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.05;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.26);
  ctx.lineTo(s * 0.16, -s * 0.02);
  ctx.lineTo(0, s * 0.2);
  ctx.lineTo(-s * 0.16, -s * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98a1b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#c98a1b';
  ctx.font = `bold ${r}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', 0, 1);
  ctx.restore();
}

function drawSun(ctx, x, y, r, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffd94d';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + time / 9000;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25);
    ctx.lineTo(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.25, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCloud(ctx, x, y, s, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, s * 0.5, 0, Math.PI * 2);
  ctx.arc(x + s * 0.45, y + s * 0.08, s * 0.38, 0, Math.PI * 2);
  ctx.arc(x - s * 0.45, y + s * 0.1, s * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The gardener, standing in the left panel, holding the selected tool. */
function drawGardener(ctx, x, y, s, tool, time) {
  ctx.save();
  ctx.translate(x, y);
  const bob = Math.sin(time / 700) * 1.5;
  // Body: green apron over a cream shirt.
  ctx.fillStyle = '#f3e2c7';
  rr(ctx, -s * 0.3, -s * 0.1 + bob, s * 0.6, s * 0.62, s * 0.16);
  ctx.fill();
  ctx.fillStyle = GREEN;
  rr(ctx, -s * 0.26, s * 0.08 + bob, s * 0.52, s * 0.44, s * 0.1);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f3c99b';
  ctx.beginPath();
  ctx.arc(0, -s * 0.32 + bob, s * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c268';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.46 + bob, s * 0.44, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -s * 0.48 + bob, s * 0.24, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c98a3a';
  ctx.fillRect(-s * 0.24, -s * 0.52 + bob, s * 0.48, s * 0.05);
  // Eyes and smile.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-s * 0.09, -s * 0.33 + bob, s * 0.028, 0, Math.PI * 2);
  ctx.arc(s * 0.09, -s * 0.33 + bob, s * 0.028, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -s * 0.26 + bob, s * 0.09, 0.2, Math.PI - 0.2);
  ctx.stroke();
  // Arms reaching out, holding the tool.
  ctx.strokeStyle = '#f3e2c7';
  ctx.lineWidth = s * 0.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.24, -s * 0.02 + bob);
  ctx.lineTo(s * 0.28, s * 0.16 + bob);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s * 0.24, -s * 0.02 + bob);
  ctx.lineTo(s * 0.34, s * 0.14 + bob);
  ctx.stroke();
  // The tool in hand.
  ctx.save();
  ctx.translate(s * 0.42, s * 0.1 + bob);
  if (tool === 'water') drawWateringCan(ctx, 0, 0, s * 0.62);
  else if (tool === 'glove') drawGloveIcon(ctx, 0, 0, s * 0.62);
  else if (tool === 'spray') drawSprayIcon(ctx, 0, 0, s * 0.62);
  else drawSeedPacket(ctx, 0, 0, s * 0.62, '#7cc24a');
  ctx.restore();
  ctx.restore();
}

function skyGradient(ctx, season, weather) {
  const stops = [
    ['#bfe3ff', '#e8f6ff'],
    ['#bfe6ff', '#fff3c4'],
    ['#ffd9a0', '#ffeec2'],
    ['#cfe0ee', '#eef4f8'],
  ][season];
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, weather === 'rainy' ? '#a9bcc9' : stops[0]);
  g.addColorStop(1, weather === 'rainy' ? '#d7e2e8' : stops[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTopBar(ctx, state, time, ui) {
  panel(ctx, 8, 8, VIEW_W - 16, 60);
  text(ctx, 'Sunny Patch', 24, 38, 24, '#3a7a2e', '800');
  text(ctx, 'a cozy garden game', 24, 56, 11, MUTED, '500');
  // Coins and level.
  drawCoin(ctx, 250, 38, 13);
  text(ctx, `${state.coins}`, 268, 43, 20, INK, '800');
  text(ctx, 'coins', 268 + `${state.coins}`.length * 12, 43, 12, MUTED, '500');
  const xpNeed = state.level * 50;
  text(ctx, `Level ${state.level}`, 380, 32, 14, INK, '700');
  rr(ctx, 380, 38, 110, 9, 4);
  ctx.fillStyle = '#e8dcc8';
  ctx.fill();
  rr(ctx, 380, 38, 110 * Math.min(1, state.xp / xpNeed), 9, 4);
  ctx.fillStyle = GREEN;
  ctx.fill();
  text(ctx, `${state.xp}/${xpNeed} XP`, 496, 46, 11, MUTED, '500');
  // Season calendar: 4 seasons x 7 days.
  const calX = 560;
  const calY = 18;
  const cell = 15;
  text(ctx, `${SEASONS[state.season]} · Day ${state.day}`, calX, 30, 13, INK, '700');
  for (let s = 0; s < 4; s += 1) {
    for (let d = 0; d < 7; d += 1) {
      const x = calX + (s * 7 + d) * cell;
      const y = calY + 16;
      const isCurrent = s === state.season && d === state.dayInSeason - 1;
      const isPast = s < state.season || (s === state.season && d < state.dayInSeason - 1);
      ctx.fillStyle = isCurrent ? INK : SEASON_COLORS[s];
      ctx.globalAlpha = isCurrent ? 1 : isPast ? 0.45 : 0.85;
      rr(ctx, x, y, cell - 2, 16, 3);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (isCurrent) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(x + (cell - 2) / 2, y + 8, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (s < 3) {
      ctx.fillStyle = '#d9c9a8';
      ctx.fillRect(calX + (s + 1) * 7 * cell - 1, calY + 16, 2, 16);
    }
  }
  // Weather today and tomorrow.
  const wx = 1020;
  text(ctx, `Today: ${WEATHER_LABEL[state.weather]}`, wx, 30, 13, INK, '700');
  text(ctx, `Tomorrow: ${WEATHER_LABEL[state.tomorrow]}`, wx, 50, 12, MUTED, '500');
  // End Day button.
  ui.endDayBtn = { x: 1150, y: 18, w: 110, h: 40 };
  rr(ctx, 1150, 18, 110, 40, 10);
  ctx.fillStyle = '#3a7a2e';
  ctx.fill();
  text(ctx, 'End Day  ▶', 1205, 44, 15, '#fff', '700', 'center');
  text(ctx, '[Space]', 1205, 62, 9, '#cfe8c2', '500', 'center');
}

function drawSeedShop(ctx, state, ui) {
  panel(ctx, 8, 76, 232, 430);
  text(ctx, 'Seed Shop', 20, 100, 16, INK, '800');
  text(ctx, 'click a seed, then a bed', 20, 118, 11, MUTED, '500');
  let y = 132;
  ui.seedRows = [];
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const owned = state.seeds[id] || 0;
    const locked = state.level < crop.unlock;
    const selected = state.selected.tool === 'seed' && state.selected.crop === id;
    if (selected) {
      rr(ctx, 14, y - 4, 220, 40, 8);
      ctx.fillStyle = '#e3f2d5';
      ctx.fill();
    }
    ctx.globalAlpha = locked ? 0.45 : 1;
    drawCrop(ctx, id, 2, 38, y + 16, 30, false, 0);
    text(ctx, crop.name, 58, y + 14, 13, INK, '700');
    text(ctx, `${crop.days}d · sells ${crop.sell} · ${crop.cost}c`, 58, y + 30, 11, MUTED, '500');
    text(ctx, `x${owned}`, 150, y + 22, 14, owned > 0 ? INK : '#c05a3a', '800');
    // Buy buttons.
    ui.seedRows.push({ id, buy1: { x: 182, y: y + 2, w: 22, h: 30 }, buy5: { x: 208, y: y + 2, w: 22, h: 30 } });
    rr(ctx, 182, y + 2, 22, 30, 5);
    ctx.fillStyle = locked ? '#d8cbb2' : '#3a7a2e';
    ctx.fill();
    text(ctx, '+1', 193, y + 22, 10, '#fff', '700', 'center');
    rr(ctx, 208, y + 2, 22, 30, 5);
    ctx.fillStyle = locked ? '#d8cbb2' : '#2e6b25';
    ctx.fill();
    text(ctx, '+5', 219, y + 22, 10, '#fff', '700', 'center');
    if (locked) text(ctx, `Lv ${crop.unlock}`, 150, y + 36, 10, '#c05a3a', '700');
    else if (state.season === crop.fav) text(ctx, '★ in season!', 150, y + 36, 10, '#c98a1b', '700');
    ctx.globalAlpha = 1;
    y += 44;
  }
}

function drawToolbelt(ctx, state, ui) {
  panel(ctx, 8, 514, 232, 96);
  text(ctx, 'Tools', 20, 536, 14, INK, '800');
  const tools = [
    { id: 'seed', label: 'Seeds', key: '1-7' },
    { id: 'water', label: 'Water', key: 'Q' },
    { id: 'glove', label: 'Glove', key: 'E' },
    { id: 'spray', label: 'Spray', key: 'R' },
  ];
  ui.toolBtns = [];
  tools.forEach((tool, i) => {
    const x = 16 + i * 56;
    const y = 544;
    const active = state.selected.tool === tool.id;
    rr(ctx, x, y, 50, 52, 9);
    ctx.fillStyle = active ? '#dcefc8' : '#f4ead2';
    ctx.fill();
    ctx.strokeStyle = active ? GREEN : '#d9c9a8';
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.stroke();
    ctx.save();
    ctx.translate(x + 25, y + 20);
    if (tool.id === 'seed') drawSeedPacket(ctx, 0, 0, 30, '#7cc24a');
    else if (tool.id === 'water') drawWateringCan(ctx, 0, 0, 30);
    else if (tool.id === 'glove') drawGloveIcon(ctx, 0, 0, 30);
    else drawSprayIcon(ctx, 0, 0, 30);
    ctx.restore();
    text(ctx, tool.label, x + 25, y + 46, 10, INK, '700', 'center');
    ui.toolBtns.push({ id: tool.id, x, y, w: 50, h: 52 });
  });
}

function drawGardenerPanel(ctx, state, time) {
  panel(ctx, 8, 618, 232, 106);
  drawGardener(ctx, 52, 690, 62, state.selected.tool, time);
  const label = { seed: 'Seeds', water: 'Watering Can', glove: 'Harvest Glove', spray: 'Bug Spray' }[state.selected.tool];
  text(ctx, 'In hand:', 104, 664, 12, MUTED, '600');
  text(ctx, label, 104, 686, 15, INK, '800');
  if (state.selected.tool === 'seed') {
    text(ctx, CROPS[state.selected.crop].name, 104, 706, 12, '#3a7a2e', '700');
  } else {
    text(ctx, 'click a bed to use it', 104, 706, 11, MUTED, '500');
  }
}

function soilColor(moisture) {
  const t = moisture;
  const r = Math.round(138 - 52 * t);
  const g = Math.round(90 - 34 * t);
  const b = Math.round(59 - 20 * t);
  return `rgb(${r},${g},${b})`;
}

function drawBeds(ctx, state, time, mouse) {
  // Grass field.
  rr(ctx, 248, 84, 784, 632, 16);
  ctx.fillStyle = state.season === 3 ? '#b9cdb0' : '#8fce6a';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 40; i += 1) {
    const gx = 260 + ((i * 173) % 760);
    const gy = 96 + ((i * 97) % 600);
    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Clouds and birds drift over the field.
  drawCloud(ctx, 320 + ((time / 60) % 900), 110, 60, 0.8);
  drawCloud(ctx, 900 - ((time / 90) % 700), 130, 44, 0.6);
  ctx.strokeStyle = 'rgba(74,50,38,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const bx = 420 + i * 160 + ((time / 50 + i * 200) % 240) - 120;
    const by = 100 + i * 14 + Math.sin(time / 800 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by);
    ctx.quadraticCurveTo(bx, by - 6, bx + 8, by);
    ctx.stroke();
  }
  if (state.weather === 'rainy') drawSun(ctx, 990, 130, 20, time);
  else drawSun(ctx, 990, 130, 26, time);

  for (let bed = 0; bed < BEDS; bed += 1) {
    const bedX = 256;
    const bedY = 96 + bed * 152;
    rr(ctx, bedX, bedY, 768, 140, 10);
    ctx.fillStyle = WOOD;
    ctx.fill();
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      const idx = bed * PLOTS_PER_BED + col;
      const plot = state.plots[idx];
      const px = 268 + col * 130;
      const py = bedY + 8;
      rr(ctx, px, py, 120, 124, 8);
      ctx.fillStyle = soilColor(plot.moisture);
      ctx.fill();
      // A dry bed is a paler brown; wet beds show a droplet below.
      // Moisture droplet.
      if (plot.moisture > 0.6) {
        ctx.fillStyle = '#7fb3e8';
        ctx.beginPath();
        ctx.arc(px + 108, py + 14, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(px + 106, py + 12, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (plot.weed) {
        ctx.strokeStyle = '#2f6b2f';
        ctx.lineWidth = 3;
        for (let i = 0; i < 5; i += 1) {
          const a = -Math.PI / 2 + (i - 2) * 0.4;
          ctx.beginPath();
          ctx.moveTo(px + 60, py + 90);
          ctx.lineTo(px + 60 + Math.cos(a) * 26, py + 90 + Math.sin(a) * 30);
          ctx.stroke();
        }
      }
      if (plot.crop) {
        const stage = plot.crop.dead ? 2 : cropStage(plot.crop);
        drawCrop(ctx, plot.crop.type, stage, px + 60, py + 78, 84, plot.crop.wilted || plot.crop.dead, time);
        if (plot.crop.dead) {
          text(ctx, 'dead', px + 60, py + 118, 11, '#e8dcc8', '700', 'center');
        } else if (plot.crop.growth >= 1) {
          // Ripe glow.
          ctx.strokeStyle = 'rgba(255,215,77,0.9)';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 5]);
          rr(ctx, px + 4, py + 4, 112, 116, 8);
          ctx.stroke();
          ctx.setLineDash([]);
          text(ctx, 'RIPE!', px + 60, py + 20, 12, '#ffd94d', '800', 'center');
        }
      }
      if (plot.pest) {
        ctx.fillStyle = '#3a2a1a';
        for (const [dx, dy] of [[-8, -14], [4, -20], [10, -8]]) {
          ctx.beginPath();
          ctx.arc(px + 60 + dx + Math.sin(time / 300 + dx) * 2, py + 40 + dy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#d94f4f';
        ctx.beginPath();
        ctx.arc(px + 102, py + 108, 10, 0, Math.PI * 2);
        ctx.fill();
        text(ctx, '!', px + 102, py + 112, 13, '#fff', '800', 'center');
      }
      // Hover / keyboard cursor.
      const hovered = state.hover === idx || (state.kbActive && state.kbCursor === idx);
      if (hovered) {
        ctx.strokeStyle = state.kbActive && state.kbCursor === idx ? '#fff' : 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 3;
        rr(ctx, px + 2, py + 2, 116, 120, 8);
        ctx.stroke();
      }
    }
  }
}

function drawRightPanel(ctx, state, ui) {
  panel(ctx, 1040, 76, 232, 300);
  text(ctx, 'Harvest Basket', 1052, 100, 16, INK, '800');
  let y = 122;
  let any = false;
  for (const id of CROP_ORDER) {
    const n = state.basket[id] || 0;
    if (!n) continue;
    any = true;
    drawCrop(ctx, id, 3, 1072, y + 8, 26, false, 0);
    text(ctx, `${CROPS[id].name} x${n}`, 1090, y + 14, 13, INK, '700');
    text(ctx, `${sellPrice(CROPS[id], state.season) * n} coins`, 1090, y + 30, 11, MUTED, '500');
    y += 34;
  }
  if (!any) {
    text(ctx, 'Empty — harvest a ripe', 1052, y + 6, 12, MUTED, '500');
    text(ctx, 'crop with the glove.', 1052, y + 24, 12, MUTED, '500');
    y += 44;
  }
  text(ctx, `Basket value: ${basketValue(state)} coins`, 1052, y + 16, 13, INK, '800');
  ui.sellBtn = { x: 1052, y: y + 26, w: 208, h: 36 };
  rr(ctx, 1052, y + 26, 208, 36, 9);
  ctx.fillStyle = basketValue(state) > 0 ? '#3a7a2e' : '#c9bda6';
  ctx.fill();
  text(ctx, 'Sell Harvest  [S]', 1156, y + 50, 14, '#fff', '700', 'center');

  panel(ctx, 1040, 388, 232, 208);
  text(ctx, 'Garden Goals', 1052, 412, 16, INK, '800');
  let gy = 430;
  for (const goal of state.goals) {
    text(ctx, goal.text, 1052, gy, 12, INK, '700');
    text(ctx, `${Math.min(goal.progress, goal.target)}/${goal.target}  ·  +${goal.reward} coins`, 1052, gy + 16, 11, MUTED, '500');
    rr(ctx, 1052, gy + 22, 208, 7, 3);
    ctx.fillStyle = '#e8dcc8';
    ctx.fill();
    rr(ctx, 1052, gy + 22, 208 * Math.min(1, goal.progress / goal.target), 7, 3);
    ctx.fillStyle = GREEN;
    ctx.fill();
    gy += 52;
  }
  text(ctx, `${SEASONS[state.season]} favourite:`, 1052, gy + 6, 12, INK, '700');
  const favs = CROP_ORDER.filter((id) => CROPS[id].fav === state.season).map((id) => CROPS[id].name).join(' · ');
  text(ctx, favs, 1052, gy + 24, 12, '#c98a1b', '700');
  text(ctx, 'grow 50% faster, sell +25%', 1052, gy + 40, 11, MUTED, '500');
}

function drawBottomBar(ctx, state) {
  panel(ctx, 8, 732, VIEW_W - 16, 60);
  const last = state.log[0] || '';
  text(ctx, last, 20, 758, 14, INK, '600');
  text(ctx, state.log[1] || '', 20, 778, 12, MUTED, '500');
  text(ctx, '1-7 seeds · Q water · E glove · R spray · Space end day · S sell · M mute · H help', 1272, 766, 12, MUTED, '500', 'right');
}

function drawCursorTool(ctx, state, mouse) {
  if (!mouse || mouse.x < 248 || mouse.x > 1032 || mouse.y < 84 || mouse.y > 716) return;
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.translate(mouse.x + 14, mouse.y - 6);
  const s = 44;
  if (state.selected.tool === 'water') {
    ctx.rotate(-0.25);
    drawWateringCan(ctx, 0, 0, s);
  } else if (state.selected.tool === 'glove') drawGloveIcon(ctx, 0, 0, s);
  else if (state.selected.tool === 'spray') drawSprayIcon(ctx, 0, 0, s);
  else drawSeedPacket(ctx, 0, 0, s, CROPS[state.selected.crop].leaf);
  ctx.restore();
}

function drawParticles(ctx, state, dt) {
  for (const p of state.particles) {
    p.t += dt;
    if (p.kind === 'drops') {
      for (let i = 0; i < 8; i += 1) {
        const dx = ((i * 13) % 70) - 35;
        const dy = (p.t * 0.35 + i * 9) % 50;
        ctx.strokeStyle = 'rgba(90,160,230,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x + dx, p.y - 30 + dy);
        ctx.lineTo(p.x + dx - 3, p.y - 18 + dy);
        ctx.stroke();
      }
    } else if (p.kind === 'sparkle') {
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + p.t / 300;
        const r = 12 + p.t * 0.05;
        ctx.strokeStyle = `rgba(255,215,77,${Math.max(0, 1 - p.t / 700)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * r - 5, p.y + Math.sin(a) * r);
        ctx.lineTo(p.x + Math.cos(a) * r + 5, p.y + Math.sin(a) * r);
        ctx.stroke();
      }
    } else if (p.kind === 'sprout') {
      ctx.fillStyle = `rgba(124,194,74,${Math.max(0, 1 - p.t / 600)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y - p.t * 0.04, 6 + p.t * 0.02, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'burst') {
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        const r = p.t * 0.09;
        ctx.fillStyle = ['#f2b234', '#7cc24a', '#5b8dd9', '#e23b4e'][i % 4];
        ctx.globalAlpha = Math.max(0, 1 - p.t / 800);
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
  state.particles = state.particles.filter((p) => p.t < 900);
  for (const f of state.floaters) {
    f.t += dt;
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1200);
    text(ctx, f.text, f.x, f.y - f.t * 0.05, 15, '#2e6b25', '800', 'center');
    ctx.globalAlpha = 1;
  }
  state.floaters = state.floaters.filter((f) => f.t < 1200);
}

function drawSummary(ctx, state, ui) {
  ctx.fillStyle = 'rgba(40,28,18,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const s = state.summary;
  panel(ctx, 400, 200, 480, 340);
  text(ctx, `Day ${s.day} — ${s.season} — done`, 640, 244, 24, INK, '800', 'center');
  let y = 286;
  const lines = [];
  if (s.rained) lines.push('Rain fell overnight — every bed is soaked.');
  if (s.grown.length) lines.push(`${s.grown.length} crop${s.grown.length > 1 ? 's' : ''} ripened: ${[...new Set(s.grown)].join(', ')}.`);
  if (s.wilted.length) lines.push(`${s.wilted.length} plant${s.wilted.length > 1 ? 's' : ''} wilted from thirst — water them!`);
  if (s.died.length) lines.push(`${s.died.length} plant${s.died.length > 1 ? 's' : ''} died of thirst. Clear them with the glove.`);
  if (!lines.length) lines.push('A quiet night in the garden.');
  for (const line of lines) {
    text(ctx, line, 640, y, 14, INK, '600', 'center');
    y += 26;
  }
  y += 8;
  text(ctx, `Tomorrow: ${WEATHER_LABEL[s.weather]}`, 640, y, 14, MUTED, '600', 'center');
  y += 30;
  text(ctx, `Coins: ${state.coins}  ·  Level ${state.level}  ·  Harvested: ${state.stats.harvested}`, 640, y, 14, INK, '700', 'center');
  ui.summaryBtn = { x: 540, y: 452, w: 200, h: 44 };
  rr(ctx, 540, 452, 200, 44, 10);
  ctx.fillStyle = '#3a7a2e';
  ctx.fill();
  text(ctx, `Start Day ${state.day}`, 640, 480, 16, '#fff', '700', 'center');
}

function drawHelp(ctx, ui) {
  ctx.fillStyle = 'rgba(40,28,18,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 380, 150, 520, 460);
  text(ctx, 'How to play Sunny Patch', 640, 196, 22, INK, '800', 'center');
  const lines = [
    'Pick a seed in the shop, click an empty bed to plant it.',
    'Water every day — dry crops stop growing, then wilt.',
    'Rain waters everything for free. Cloudy days dry slower.',
    'Click a ripe crop with the glove to harvest it, then sell.',
    'Aphids stop growth: spray them off. Weeds block planting.',
    'Each season has favourite crops: they grow 50% faster',
    'and sell for 25% more. Winter is for hardy kale.',
    'Finish garden goals for coin bonuses and level up',
    'to unlock strawberries, kale and pumpkins.',
    '',
    'Mouse: click beds, shop and buttons.',
    'Keys: 1-7 seeds · Q water · E glove · R spray',
    'Arrow keys move the bed cursor · Enter uses the tool',
    'Space ends the day · S sells the basket · M mutes',
  ];
  let y = 232;
  for (const line of lines) {
    text(ctx, line, 640, y, 14, line === '' ? MUTED : INK, '600', 'center');
    y += 26;
  }
  ui.helpBtn = { x: 540, y: 540, w: 200, h: 40 };
  rr(ctx, 540, 540, 200, 40, 10);
  ctx.fillStyle = '#3a7a2e';
  ctx.fill();
  text(ctx, 'Back to the garden', 640, 566, 15, '#fff', '700', 'center');
}

/** Draw the whole game. `ui` is filled with the current buttons for input.js. */
export function drawScene(ctx, state, time, mouse, ui) {
  skyGradient(ctx, state.season, state.weather);
  drawTopBar(ctx, state, time, ui);
  drawSeedShop(ctx, state, ui);
  drawToolbelt(ctx, state, ui);
  drawGardenerPanel(ctx, state, time);
  drawBeds(ctx, state, time, mouse);
  drawRightPanel(ctx, state, ui);
  drawBottomBar(ctx, state);
  drawParticles(ctx, state, 16);
  if (!state.summary && !state.helpOpen) drawCursorTool(ctx, state, mouse);
  // Hover tooltip over a bed.
  if (state.hover >= 0 && !state.summary && !state.helpOpen) {
    const plot = state.plots[state.hover];
    let tip = 'Empty bed — plant a seed!';
    if (plot.weed) tip = 'Weedy bed — clear it with the glove.';
    else if (plot.crop) {
      const crop = CROPS[plot.crop.type];
      if (plot.crop.dead) tip = `${crop.name} — dead. Clear it with the glove.`;
      else if (plot.crop.growth >= 1) tip = `${crop.name} is RIPE — harvest it!`;
      else tip = `${crop.name} — ${Math.round(plot.crop.growth * 100)}% grown${plot.crop.wilted ? ' · wilted!' : ''}${plot.pest ? ' · aphids!' : ''}`;
    }
    const tx = Math.min(1010, Math.max(260, plotX(state.hover) - 90));
    const ty = Math.max(90, plotY(state.hover) - 92);
    ctx.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
    const tw = Math.min(400, ctx.measureText(tip).width + 24);
    ctx.fillStyle = 'rgba(40,28,18,0.88)';
    rr(ctx, tx, ty, tw, 30, 8);
    ctx.fill();
    text(ctx, tip, tx + 12, ty + 20, 13, '#fff', '600');
  }
  if (state.summary) drawSummary(ctx, state, ui);
  if (state.helpOpen) drawHelp(ctx, ui);
}
