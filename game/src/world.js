// The garden's state and rules: plots, seasons, weather, money, goals and days.
// Nothing here touches the canvas; render.js draws whatever this builds.
import { CROPS, CROP_ORDER, dailyGrowth, sellPrice } from './crops.js';
import { chance, intBetween, makeRng, pick } from './random.js';

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7cc24a', '#f2b234', '#d97b2f', '#7fb3d5'];
export const DAYS_PER_SEASON = 7;
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rainy' };

export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_GLOVE = 'glove';
export const TOOL_SPRAY = 'spray';

const GOAL_POOL = [
  { id: 'harvest6', text: 'Harvest 6 crops', target: 6, reward: 18, kind: 'harvested' },
  { id: 'harvest12', text: 'Harvest 12 crops', target: 12, reward: 30, kind: 'harvested' },
  { id: 'earn100', text: 'Earn 100 coins in total', target: 100, reward: 20, kind: 'earned' },
  { id: 'earn250', text: 'Earn 250 coins in total', target: 250, reward: 40, kind: 'earned' },
  { id: 'plant10', text: 'Plant 10 seeds', target: 10, reward: 15, kind: 'planted' },
  { id: 'plant25', text: 'Plant 25 seeds', target: 25, reward: 30, kind: 'planted' },
  { id: 'pumpkin1', text: 'Harvest a pumpkin', target: 1, reward: 25, kind: 'crop:pumpkin' },
  { id: 'strawberry3', text: 'Harvest 3 strawberries', target: 3, reward: 25, kind: 'crop:strawberry' },
  { id: 'tomato3', text: 'Harvest 3 tomatoes', target: 3, reward: 20, kind: 'crop:tomato' },
  { id: 'kale2', text: 'Harvest 2 kale in winter', target: 2, reward: 25, kind: 'crop:kale' },
  { id: 'water20', text: 'Water 20 times', target: 20, reward: 15, kind: 'watered' },
  { id: 'level3', text: 'Reach level 3', target: 3, reward: 30, kind: 'level' },
  { id: 'sell100', text: 'Sell harvests worth 100', target: 100, reward: 25, kind: 'sold' },
];

/** A fresh garden on Spring day 1. `seed` drives the weather and pest rolls. */
export function newWorld(seed) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({ crop: null, moisture: 0.4, weed: false, pest: false, dryDays: 0 });
  }
  const state = {
    rng,
    seed,
    coins: 40,
    totalEarned: 0,
    totalSold: 0,
    xp: 0,
    level: 1,
    day: 1,
    season: 0,
    dayInSeason: 1,
    weather: 'sunny',
    tomorrow: rollWeather(rng),
    plots,
    seeds: { radish: 3, lettuce: 2, carrot: 2, strawberry: 0, tomato: 0, pumpkin: 0, kale: 0 },
    basket: {},
    goals: [],
    log: ['Welcome to Sunny Patch! Plant a seed, water it, and harvest when ripe.'],
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, earned: 0 },
    cropHarvests: {},
    selected: { tool: TOOL_SEED, crop: 'radish' },
    hover: -1,
    kbCursor: 0,
    kbActive: false,
    particles: [],
    floaters: [],
    muted: false,
    helpOpen: false,
    summary: null,
    gameOver: false,
    dayTime: 0,
  };
  state.goals = [];
  for (let i = 0; i < 3; i += 1) {
    const goal = nextGoal(state);
    if (goal) state.goals.push(goal);
  }
  refreshGoals(state);
  return state;
}

function rollWeather(rng) {
  const r = rng();
  if (r < 0.55) return 'sunny';
  if (r < 0.82) return 'cloudy';
  return 'rainy';
}

function nextGoal(state) {
  const used = new Set(state.goals.map((g) => g.id));
  const open = GOAL_POOL.filter((g) => !used.has(g.id));
  if (open.length === 0) return null;
  const template = pick(state.rng, open);
  return { ...template, progress: 0, done: false };
}

/** Recompute each goal's progress from the stats; pay out finished ones. */
export function refreshGoals(state) {
  for (const goal of state.goals) {
    if (goal.done) continue;
    goal.progress = goalProgress(state, goal);
    if (goal.progress >= goal.target) {
      goal.done = true;
      state.coins += goal.reward;
      state.totalEarned += goal.reward;
      state.stats.earned += goal.reward;
      addXp(state, 20);
      say(state, `Goal done: ${goal.text}  (+${goal.reward} coins)`);
      state.particles.push({ kind: 'burst', x: 640, y: 300, t: 0 });
    }
  }
  // Replace finished goals so there is always something to chase.
  for (let i = 0; i < state.goals.length; i += 1) {
    if (state.goals[i].done) {
      const replacement = nextGoal(state);
      if (replacement) state.goals[i] = replacement;
    }
  }
}

function goalProgress(state, goal) {
  switch (goal.kind) {
    case 'harvested': return state.stats.harvested;
    case 'earned': return state.stats.earned;
    case 'planted': return state.stats.planted;
    case 'watered': return state.stats.watered;
    case 'sold': return state.totalSold;
    case 'level': return state.level;
    default:
      if (goal.kind.startsWith('crop:')) return state.cropHarvests[goal.kind.slice(5)] || 0;
      return 0;
  }
}

export function xpForLevel(level) {
  return level * 50;
}

export function addXp(state, amount) {
  state.xp += amount;
  while (state.xp >= xpForLevel(state.level)) {
    state.xp -= xpForLevel(state.level);
    state.level += 1;
    const bonus = 10 + state.level * 5;
    state.coins += bonus;
    state.totalEarned += bonus;
    state.stats.earned += bonus;
    say(state, `Level ${state.level}! Gardener bonus +${bonus} coins.`);
    state.particles.push({ kind: 'burst', x: 640, y: 360, t: 0 });
  }
}

export function say(state, text) {
  state.log.unshift(text);
  if (state.log.length > 4) state.log.length = 4;
}

/** Coins a seed of `cropId` costs right now (no discounts in this garden). */
export function seedCost(cropId) {
  return CROPS[cropId].cost;
}

/** Buy `qty` seeds of a crop. Returns a message for the log. */
export function buySeeds(state, cropId, qty) {
  const crop = CROPS[cropId];
  if (state.level < crop.unlock) return { ok: false, msg: `${crop.name} unlocks at level ${crop.unlock}.` };
  const cost = crop.cost * qty;
  if (state.coins < cost) return { ok: false, msg: `Not enough coins for ${qty} ${crop.name} seed${qty > 1 ? 's' : ''} (${cost} coins).` };
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + qty;
  return { ok: true, msg: `Bought ${qty} ${crop.name} seed${qty > 1 ? 's' : ''} for ${cost} coins.` };
}

/** Plant the selected seed in a plot. */
export function plantSeed(state, plotIndex, cropId) {
  const plot = state.plots[plotIndex];
  const crop = CROPS[cropId];
  if (!plot) return { ok: false, msg: '' };
  if (plot.weed) return { ok: false, msg: 'A weed is in the way — clear it with the glove first.' };
  if (plot.crop) return { ok: false, msg: 'Something already grows here.' };
  if (state.level < crop.unlock) return { ok: false, msg: `${crop.name} unlocks at level ${crop.unlock}.` };
  if ((state.seeds[cropId] || 0) <= 0) return { ok: false, msg: `No ${crop.name} seeds left — buy some in the seed shop.` };
  state.seeds[cropId] -= 1;
  plot.crop = { type: cropId, growth: 0, wilted: false, dead: false };
  plot.dryDays = 0;
  state.stats.planted += 1;
  addXp(state, 2);
  state.particles.push({ kind: 'sprout', x: plotX(plotIndex), y: plotY(plotIndex), t: 0 });
  refreshGoals(state);
  return { ok: true, msg: `Planted ${crop.name}. Water it so it grows!` };
}

/** Water a plot: moisture to full, revives a wilted crop. */
export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, msg: '' };
  if (plot.moisture >= 0.99 && plot.crop && !plot.crop.wilted) {
    return { ok: false, msg: 'This soil is already soaked.' };
  }
  plot.moisture = 1;
  if (plot.crop && plot.crop.wilted) {
    plot.crop.wilted = false;
    plot.dryDays = 0;
    state.stats.watered += 1;
    addXp(state, 1);
    refreshGoals(state);
    return { ok: true, msg: 'Watered — the wilted plant perks up again!' };
  }
  state.stats.watered += 1;
  addXp(state, 1);
  state.particles.push({ kind: 'drops', x: plotX(plotIndex), y: plotY(plotIndex), t: 0 });
  refreshGoals(state);
  return { ok: true, msg: 'Watered. The soil drinks it in.' };
}

/** Harvest a ripe crop into the basket, or clear a weed / dead plant with the glove. */
export function useGlove(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, msg: '' };
  if (plot.weed) {
    plot.weed = false;
    addXp(state, 1);
    return { ok: true, msg: 'Weed pulled. The bed is clear again.' };
  }
  if (!plot.crop) return { ok: false, msg: 'Nothing to harvest here.' };
  if (plot.crop.dead) {
    plot.crop = null;
    plot.dryDays = 0;
    return { ok: true, msg: 'Cleared the dead plant.' };
  }
  if (plot.crop.growth < 1) {
    return { ok: false, msg: 'Not ripe yet — give it sun and water.' };
  }
  const crop = CROPS[plot.crop.type];
  state.basket[plot.crop.type] = (state.basket[plot.crop.type] || 0) + 1;
  state.cropHarvests[plot.crop.type] = (state.cropHarvests[plot.crop.type] || 0) + 1;
  state.stats.harvested += 1;
  addXp(state, 5);
  state.particles.push({ kind: 'sparkle', x: plotX(plotIndex), y: plotY(plotIndex), t: 0 });
  state.floaters.push({ x: plotX(plotIndex), y: plotY(plotIndex) - 10, text: `+1 ${crop.name}`, t: 0 });
  plot.crop = null;
  plot.dryDays = 0;
  refreshGoals(state);
  return { ok: true, msg: `Harvested a ${crop.name}! Sell it from the basket.` };
}

/** Spray aphids off a crop. */
export function useSpray(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, msg: '' };
  if (!plot.pest) return { ok: false, msg: 'No aphids here.' };
  plot.pest = false;
  addXp(state, 2);
  state.particles.push({ kind: 'sparkle', x: plotX(plotIndex), y: plotY(plotIndex), t: 0 });
  return { ok: true, msg: 'Aphids sprayed away. The plant can breathe.' };
}

/** Apply the currently selected tool to a plot. */
export function applyTool(state, plotIndex) {
  const tool = state.selected.tool;
  let result;
  if (tool === TOOL_SEED) result = plantSeed(state, plotIndex, state.selected.crop);
  else if (tool === TOOL_WATER) result = waterPlot(state, plotIndex);
  else if (tool === TOOL_GLOVE) result = useGlove(state, plotIndex);
  else result = useSpray(state, plotIndex);
  if (result.msg) say(state, result.msg);
  return result;
}

/** Sell everything in the harvest basket at today's prices. */
export function sellBasket(state) {
  let total = 0;
  let count = 0;
  for (const [cropId, n] of Object.entries(state.basket)) {
    if (!n) continue;
    total += sellPrice(CROPS[cropId], state.season) * n;
    count += n;
  }
  if (count === 0) return { ok: false, msg: 'The basket is empty — harvest something ripe first.' };
  state.basket = {};
  state.coins += total;
  state.totalEarned += total;
  state.totalSold += total;
  state.stats.earned += total;
  state.stats.sold += 1;
  state.particles.push({ kind: 'burst', x: 1150, y: 200, t: 0 });
  refreshGoals(state);
  return { ok: true, msg: `Sold ${count} crop${count > 1 ? 's' : ''} for ${total} coins!` };
}

/** Value of the basket at today's prices. */
export function basketValue(state) {
  let total = 0;
  for (const [cropId, n] of Object.entries(state.basket)) {
    total += sellPrice(CROPS[cropId], state.season) * (n || 0);
  }
  return total;
}

/** End the day: crops grow, soil dries, pests and weeds arrive, seasons turn. */
export function endDay(state) {
  const endedSeason = state.season;
  const grown = [];
  const wilted = [];
  const died = [];
  let rained = false;
  if (state.weather === 'rainy') {
    rained = true;
    for (const plot of state.plots) plot.moisture = 1;
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop && !plot.crop.dead) {
      const crop = CROPS[plot.crop.type];
      if (plot.pest) {
        plot.crop.growth = Math.max(0, plot.crop.growth - 0.1);
      } else if (plot.moisture > 0.25) {
        const before = plot.crop.growth;
        plot.crop.growth = Math.min(1, plot.crop.growth + dailyGrowth(crop, state.season));
        if (before < 1 && plot.crop.growth >= 1) grown.push(crop.name);
        plot.dryDays = 0;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays === 2 && !plot.crop.wilted) {
          plot.crop.wilted = true;
          wilted.push(crop.name);
        } else if (plot.dryDays >= 4) {
          plot.crop.dead = true;
          died.push(crop.name);
        }
      }
    }
    // Soil dries overnight (less on cloudy days).
    plot.moisture = Math.max(0, plot.moisture - (state.weather === 'cloudy' ? 0.3 : 0.5));
    // New pests on growing crops, weeds on empty beds.
    if (plot.crop && !plot.crop.dead && !plot.pest && chance(state.rng, 0.06)) plot.pest = true;
    if (!plot.crop && !plot.weed && chance(state.rng, 0.08)) plot.weed = true;
  }
  // Turn the calendar.
  state.day += 1;
  state.dayInSeason += 1;
  if (state.dayInSeason > DAYS_PER_SEASON) {
    state.dayInSeason = 1;
    state.season = (state.season + 1) % SEASONS.length;
    say(state, `${SEASONS[state.season]} has arrived! ${seasonTip(state.season)}`);
  }
  state.weather = state.tomorrow;
  state.tomorrow = rollWeather(state.rng);
  state.summary = {
    day: state.day - 1,
    season: SEASONS[endedSeason],
    grown,
    wilted,
    died,
    rained,
    weather: state.weather,
  };
  refreshGoals(state);
  return state.summary;
}

function seasonTip(season) {
  return [
    'Radishes and lettuce love it.',
    'Tomatoes and strawberries pay best.',
    'Carrots and pumpkins are the pick.',
    'Only hardy kale thrives now.',
  ][season];
}

/** Growth stage 0..3 of a crop for drawing. */
export function cropStage(crop) {
  if (!crop) return -1;
  if (crop.growth < 0.08) return 0;
  if (crop.growth < 0.45) return 1;
  if (crop.growth < 1) return 2;
  return 3;
}

/** Plot centre in canvas pixels (shared with render.js). */
export function plotX(index) {
  const col = index % PLOTS_PER_BED;
  return 268 + col * 130 + 63;
}

/** Plot centre in canvas pixels (shared with render.js). */
export function plotY(index) {
  const row = Math.floor(index / PLOTS_PER_BED);
  return 104 + row * 152 + 66;
}

/** Which plot, if any, sits under canvas point (x, y). */
export function plotAt(x, y) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const cx = plotX(i);
    const cy = plotY(i);
    if (Math.abs(x - cx) <= 60 && Math.abs(y - cy) <= 66) return i;
  }
  return -1;
}

export { intBetween, CROP_ORDER };
