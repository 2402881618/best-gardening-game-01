// Mouse and keyboard controls for Sunny Patch. Hit-testing reads the button
// rectangles render.js fills into `ui` each frame; actions call world.js.
import { CROPS, CROP_ORDER } from './crops.js';
import {
  TOOL_GLOVE, TOOL_SEED, TOOL_SPRAY, TOOL_WATER,
  applyTool, buySeeds, endDay, plotAt, sellBasket,
} from './world.js';

function inside(r, x, y) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function soundFor(result, tool) {
  if (!result.ok) return 'error';
  if (tool === TOOL_SEED) return 'plant';
  if (tool === TOOL_WATER) return 'water';
  if (tool === TOOL_SPRAY) return 'spray';
  return 'harvest';
}

/** Click at logical canvas point (x, y). Returns true when it did something. */
export function handleClick(state, ui, x, y, sfx) {
  if (state.helpOpen) {
    if (inside(ui.helpBtn, x, y)) {
      state.helpOpen = false;
      return true;
    }
    return true; // Any click outside the button still closes nothing; keep help open.
  }
  if (state.summary) {
    if (inside(ui.summaryBtn, x, y)) {
      state.summary = null;
      sfx('day');
      return true;
    }
    return true;
  }
  if (inside(ui.endDayBtn, x, y)) {
    endDay(state);
    sfx('day');
    return true;
  }
  if (inside(ui.sellBtn, x, y)) {
    const result = sellBasket(state);
    if (result.msg) state.log.unshift(result.msg);
    sfx(result.ok ? 'coin' : 'error');
    return true;
  }
  for (const row of ui.seedRows || []) {
    if (inside(row.buy1, x, y)) {
      const result = buySeeds(state, row.id, 1);
      state.log.unshift(result.msg);
      sfx(result.ok ? 'coin' : 'error');
      return true;
    }
    if (inside(row.buy5, x, y)) {
      const result = buySeeds(state, row.id, 5);
      state.log.unshift(result.msg);
      sfx(result.ok ? 'coin' : 'error');
      return true;
    }
    // Clicking the row itself selects that seed.
    if (x >= 14 && x <= 176 && y >= row.buy1.y - 2 && y <= row.buy1.y + 32) {
      if (state.level >= CROPS[row.id].unlock) {
        state.selected = { tool: TOOL_SEED, crop: row.id };
        return true;
      }
    }
  }
  for (const btn of ui.toolBtns || []) {
    if (inside(btn, x, y)) {
      state.selected = { tool: btn.id, crop: state.selected.crop };
      sfx('plant');
      return true;
    }
  }
  const plot = plotAt(x, y);
  if (plot >= 0) {
    const levelBefore = state.level;
    const result = applyTool(state, plot);
    if (state.level > levelBefore) sfx('levelup');
    else sfx(soundFor(result, state.selected.tool));
    return true;
  }
  return false;
}

/** Mouse move at logical canvas point (x, y): hover a bed. */
export function handleMove(state, x, y) {
  state.hover = plotAt(x, y);
  state.kbActive = false;
}

/** Keyboard input. `key` is the KeyboardEvent key, lower-cased where useful. */
export function handleKey(state, ui, key, sfx) {
  if (state.helpOpen) {
    if (key === 'h' || key === 'escape' || key === ' ') state.helpOpen = false;
    return;
  }
  if (state.summary) {
    if (key === ' ' || key === 'enter' || key === 'escape') {
      state.summary = null;
      sfx('day');
    }
    return;
  }
  if (key >= '1' && key <= '7') {
    const id = CROP_ORDER[Number(key) - 1];
    if (id && state.level >= CROPS[id].unlock) {
      state.selected = { tool: TOOL_SEED, crop: id };
      sfx('plant');
    }
    return;
  }
  switch (key) {
    case 'q':
      state.selected = { tool: TOOL_WATER, crop: state.selected.crop };
      sfx('water');
      break;
    case 'e':
      state.selected = { tool: TOOL_GLOVE, crop: state.selected.crop };
      sfx('harvest');
      break;
    case 'r':
      state.selected = { tool: TOOL_SPRAY, crop: state.selected.crop };
      sfx('spray');
      break;
    case ' ':
      endDay(state);
      sfx('day');
      break;
    case 's': {
      const result = sellBasket(state);
      if (result.msg) state.log.unshift(result.msg);
      sfx(result.ok ? 'coin' : 'error');
      break;
    }
    case 'm':
      state.muted = !state.muted;
      state.log.unshift(state.muted ? 'Sound off.' : 'Sound on.');
      break;
    case 'h':
      state.helpOpen = true;
      break;
    case 'arrowup':
      moveCursor(state, 0, -1);
      break;
    case 'arrowdown':
      moveCursor(state, 0, 1);
      break;
    case 'arrowleft':
      moveCursor(state, -1, 0);
      break;
    case 'arrowright':
      moveCursor(state, 1, 0);
      break;
    case 'enter': {
      const levelBefore = state.level;
      const result = applyTool(state, state.kbCursor);
      if (state.level > levelBefore) sfx('levelup');
      else sfx(soundFor(result, state.selected.tool));
      break;
    }
    default:
      break;
  }
}

function moveCursor(state, dx, dy) {
  state.kbActive = true;
  const cols = 6;
  const col = state.kbCursor % cols;
  const row = Math.floor(state.kbCursor / cols);
  const nextCol = Math.max(0, Math.min(cols - 1, col + dx));
  const nextRow = Math.max(0, Math.min(3, row + dy));
  state.kbCursor = nextRow * cols + nextCol;
  state.hover = state.kbCursor;
}
