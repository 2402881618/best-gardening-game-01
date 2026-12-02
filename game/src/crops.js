// Every crop Sunny Patch grows: what it costs, how long it takes, what it sells
// for, which season it loves and which season it sulks in. A favourite season
// grows a crop half a day faster per day and pays a quarter more at market;
// a disliked season grows it a third slower.
export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Radish',
    cost: 3,
    sell: 9,
    days: 2,
    fav: 0, // Spring
    dislike: 2, // Autumn
    unlock: 1,
    leaf: '#3f9e4d',
    fruit: '#d94f70',
    blurb: 'Quick and crunchy. Spring favourite.',
  },
  lettuce: {
    id: 'lettuce',
    name: 'Lettuce',
    cost: 4,
    sell: 12,
    days: 3,
    fav: 0,
    dislike: 3,
    unlock: 1,
    leaf: '#7cc24a',
    fruit: '#a8d94e',
    blurb: 'Leafy and reliable in spring.',
  },
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    cost: 5,
    sell: 15,
    days: 3,
    fav: 2, // Autumn
    dislike: 1, // Summer
    unlock: 1,
    leaf: '#4d9e57',
    fruit: '#e88030',
    blurb: 'Sweetest after cool autumn nights.',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry',
    cost: 10,
    sell: 30,
    days: 4,
    fav: 1, // Summer
    dislike: 3, // Winter
    unlock: 2,
    leaf: '#3e8e4a',
    fruit: '#e23b4e',
    blurb: 'Summer berries, worth the wait.',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    cost: 9,
    sell: 28,
    days: 5,
    fav: 1,
    dislike: 3,
    unlock: 1,
    leaf: '#3f7d3a',
    fruit: '#e0483e',
    blurb: 'Sun-lover. Plant lots in summer.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    cost: 14,
    sell: 46,
    days: 7,
    fav: 2,
    dislike: 0,
    unlock: 3,
    leaf: '#4a8a3f',
    fruit: '#e8821e',
    blurb: 'Slow giant. Autumn pays best.',
  },
  kale: {
    id: 'kale',
    name: 'Kale',
    cost: 6,
    sell: 19,
    days: 4,
    fav: 3, // Winter
    dislike: 1,
    unlock: 2,
    leaf: '#5a7d8c',
    fruit: '#7fb069',
    blurb: 'Frost-hardy. The winter crop.',
  },
};

export const CROP_ORDER = ['radish', 'lettuce', 'carrot', 'strawberry', 'tomato', 'pumpkin', 'kale'];

/** Growth points a crop gains in one watered day, season-adjusted. */
export function dailyGrowth(crop, seasonIndex) {
  let rate = 1 / crop.days;
  if (seasonIndex === crop.fav) rate *= 1.5;
  if (seasonIndex === crop.dislike) rate *= 0.66;
  return rate;
}

/** Coins a harvested crop is worth, season-adjusted. */
export function sellPrice(crop, seasonIndex) {
  return seasonIndex === crop.fav ? Math.round(crop.sell * 1.25) : crop.sell;
}
