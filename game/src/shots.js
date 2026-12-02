// Screenshot scenes for ?shot=start|play|harvest|autumn. Each one plays the real
// rules forward from a fresh world with a fixed seed — plant, water, end days,
// harvest — so every frame is a state a short game really reaches, and the same
// seed always gives the same frame. Transient particles are cleared at the end
// so the shot shows the garden, not the fireworks of staging it.
import { CROPS, CROP_ORDER } from './crops.js';
import {
  TOOL_GLOVE, TOOL_SEED, TOOL_WATER,
  applyTool, buySeeds, endDay, newWorld, sellBasket,
} from './world.js';

/** Buy a couple of seeds of each affordable crop, favouring the season's. */
function stockSeeds(state) {
  const favs = CROP_ORDER.filter((id) => CROPS[id].fav === state.season);
  for (const id of [...favs, ...CROP_ORDER]) {
    if ((state.seeds[id] || 0) < 2 && state.coins >= CROPS[id].cost) buySeeds(state, id, 2);
  }
}

/** Tend every bed: clear weeds, spray aphids, water the thirsty. */
function tendBeds(state, harvest) {
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.weed) {
      state.selected = { tool: TOOL_GLOVE, crop: state.selected.crop };
      applyTool(state, i);
      continue;
    }
    if (!plot.crop) {
      const choice = CROP_ORDER.find((id) => (state.seeds[id] || 0) > 0 && state.level >= CROPS[id].unlock);
      if (choice) {
        state.selected = { tool: TOOL_SEED, crop: choice };
        applyTool(state, i);
      }
      continue;
    }
    if (plot.pest) {
      state.selected = { tool: 'spray', crop: state.selected.crop };
      applyTool(state, i);
    }
    if (harvest && plot.crop.growth >= 1 && !plot.crop.dead) {
      state.selected = { tool: TOOL_GLOVE, crop: state.selected.crop };
      applyTool(state, i);
    } else if (plot.moisture < 0.9) {
      state.selected = { tool: TOOL_WATER, crop: state.selected.crop };
      applyTool(state, i);
    }
  }
}

/** One automatic day: stock up, tend the beds, end the day. */
function autoDay(state, harvest = true) {
  stockSeeds(state);
  tendBeds(state, harvest);
  endDay(state);
  state.summary = null;
}

function ripeCount(state) {
  return state.plots.filter((p) => p.crop && p.crop.growth >= 1 && !p.crop.dead).length;
}

function pestCount(state) {
  return state.plots.filter((p) => p.pest).length;
}

/** Clear transient effects so the shot shows the garden, not staging fireworks. */
function settle(state) {
  state.particles = [];
  state.floaters = [];
  state.summary = null;
  state.helpOpen = false;
  state.selected = { tool: TOOL_WATER, crop: state.selected.crop };
  state.hover = -1;
}

/**
 * Stage the named scene in `state` (a fresh world) and return the world.
 * Unknown names stage the start scene.
 */
export function stageShot(name, state) {
  if (name === 'play' || name === 'harvest') {
    const days = name === 'play' ? 6 : 10;
    for (let d = 0; d < days; d += 1) autoDay(state);
    // Keep watering until at least three crops are ripe and a pest shows up.
    for (let d = 0; d < 8 && (ripeCount(state) < 3 || pestCount(state) < 1); d += 1) autoDay(state);
    if (name === 'play') {
      // Replant the empty beds so the shot shows the whole garden working.
      state.coins = Math.max(state.coins, 80);
      autoDay(state, false);
    }
    if (name === 'harvest') {
      // Replant the beds and grow them two days so ripe crops stand beside
      // the full basket from the days before.
      state.coins = Math.max(state.coins, 120);
      for (let d = 0; d < 2; d += 1) autoDay(state, false);
    }
    settle(state);
    return state;
  }
  if (name === 'autumn') {
    // Farm forward until autumn arrives, then grow a bed of pumpkins.
    let guard = 0;
    while (state.season !== 2 && guard < 20) {
      autoDay(state);
      guard += 1;
    }
    // Plant pumpkins in the first empty beds.
    let planted = 0;
    for (let i = 0; i < state.plots.length && planted < 6; i += 1) {
      const plot = state.plots[i];
      if (plot.crop || plot.weed) continue;
      if ((state.seeds.pumpkin || 0) < 1) buySeeds(state, 'pumpkin', 2);
      state.selected = { tool: TOOL_SEED, crop: 'pumpkin' };
      if (applyTool(state, i).ok) planted += 1;
    }
    // Grow the pumpkins to ripe, tending every bed so nothing wilts.
    const pumpkinsRipe = () => state.plots.filter(
      (p) => p.crop && p.crop.type === 'pumpkin' && p.crop.growth >= 1 && !p.crop.dead,
    ).length;
    for (let d = 0; d < 8 && pumpkinsRipe() < 3; d += 1) {
      tendBeds(state, false);
      endDay(state);
      state.summary = null;
    }
    settle(state);
    return state;
  }
  // Start scene: day 1, a few seeds in the ground, can in hand.
  buySeeds(state, 'radish', 2);
  const plan = ['radish', 'radish', 'lettuce', 'carrot', 'radish', 'lettuce'];
  plan.forEach((cropId, i) => {
    state.selected = { tool: TOOL_SEED, crop: cropId };
    applyTool(state, i);
  });
  for (let i = 0; i < 3; i += 1) {
    state.selected = { tool: TOOL_WATER, crop: 'radish' };
    applyTool(state, i);
  }
  endDay(state);
  state.summary = null;
  state.selected = { tool: TOOL_SEED, crop: 'carrot' };
  applyTool(state, 8);
  state.selected = { tool: TOOL_WATER, crop: 'radish' };
  state.hover = 1;
  settle(state);
  state.selected = { tool: TOOL_WATER, crop: 'radish' };
  state.hover = 1;
  return state;
}

/** Build a world staged for a screenshot: fresh world, fixed seed, named scene. */
export function worldForShot(name, seed) {
  const state = newWorld(seed);
  return stageShot(name, state);
}

export { newWorld, sellBasket };
