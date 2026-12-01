// sectors.js: the 5 charted sectors of the Shattered Shoals.
import { mulberry32, pick } from '../config.js';

export const SECTOR_NAMES = [
  'Trade Roads',
  'Glass Reefs',
  'Lantern Fog',
  'Bounty Strait',
  "Sovereign's Reach",
];

export const SECTOR_BLURBS = [
  'Fat merchantmen run the roads. Easy pickings, light patrols.',
  'Shallow glass reefs ring the lanes. Mind the shoals — the wrecks did not.',
  'Fog swallows the horizon. Lantern ships glide unseen until they are close.',
  'Bounty hunters work these straits for the Crown. They shoot first.',
  "The Sovereign's Reach. HMS Ironcrown waits beyond the last squall.",
];


export function buildSector(index, seed, dealt) {
  const rng = mulberry32(seed * 7919 + index * 104729 + 13);
  const w = 5600;
  const h = 3800;
  const nodes = [];
  nodes.push({ id: `s${index}-entry`, kind: 'entry', x: 700 + rng() * 300, y: h - 500 - rng() * 200, name: 'Entry Anchorage', done: false });
  const kinds = ['cove', 'convoy', 'squall', 'wreck'];
  for (let i = kinds.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const xs = [1500, 2600, 3700, 4600];
  kinds.forEach((kind, i) => {
    const name = dealt?.[kind] ?? pick(rng, NAME_POOLS[kind]);
    nodes.push({
      id: `s${index}-${kind}`,
      kind,
      x: xs[i] + (rng() - 0.5) * 500,
      y: 700 + rng() * 2200,
      name,
      done: false,
    });
  });
  if (index < 4) {
    nodes.push({ id: `s${index}-exit`, kind: 'exit', x: w - 600 - rng() * 200, y: 500 + rng() * 300, name: 'Open Sea', done: false });
  } else {
    nodes.push({ id: 's4-boss', kind: 'boss', x: w - 900, y: 900, name: 'HMS Ironcrown', done: false });
  }

  const entry = nodes[0];
  const shoalCount = [4, 9, 5, 6, 5][index];
  const shoals = [];
  // Two reef shoals flank the sector 0 entry lane; the west one sits
  // far south of the patrol band so no brig or wake ever touches it.
  if (index === 0) {
    shoals.push({ x: entry.x - 550, y: entry.y - 200, r: 110 }, { x: entry.x + 550, y: entry.y - 1800, r: 140 });
  }
  for (let i = 0; i < shoalCount; i += 1) {
    shoals.push({ x: 600 + rng() * (w - 1200), y: 500 + rng() * (h - 1000), r: 130 + rng() * 130 });
  }
  const islandCount = [3, 4, 3, 4, 3][index];
  const islands = [];
  // Sector 0 frames four isles: Barrel Cay left of the panel, Blackwater
  // clear of Salt Tooth, a fourth fills the mid-left void.
  const lane = index === 0 ? [[entry.x - 700, entry.y - 1950, 200], [entry.x + 200, entry.y - 1850, 190], [entry.x - 260, entry.y - 2000, 150]] : [];
  for (let i = 0; i < islandCount; i += 1) {
    const fixed = lane[i];
    islands.push({
      x: fixed ? fixed[0] + (rng() - 0.5) * 160 : 900 + rng() * (w - 1800),
      y: fixed ? fixed[1] + (rng() - 0.5) * 160 : 700 + rng() * (h - 1400),
      r: fixed ? fixed[2] : 150 + rng() * 130,
      name: dealt?.islands?.[i] ?? pick(rng, NAME_POOLS.island),
    });
  }
  // The Twin Fangs is the one pool name never dealt. In the boss sector
  // the Isle of Wrecks anchors north-west of the boss node.
  if (index === 0) islands.push({ x: entry.x - 620, y: entry.y - 1650, r: 100, name: 'The Twin Fangs' });
  if (index === 4) { islands[0].x = 3750; islands[0].y = 300; islands[0].r = 180; islands[0].name = 'Isle of Wrecks'; }
  // No node sits on dry land: nudge nodes out of island shallows.
  for (const n of nodes) {
    for (const is of islands) {
      const d = Math.hypot(n.x - is.x, n.y - is.y);
      if (d < is.r + 170) {
        const push = (is.r + 220 - d) || 1;
        const ux = d > 0.001 ? (n.x - is.x) / d : 1;
        const uy = d > 0.001 ? (n.y - is.y) / d : 0;
        n.x = Math.max(200, Math.min(w - 200, n.x + ux * push));
        n.y = Math.max(200, Math.min(h - 200, n.y + uy * push));
      }
    }
  }

  return {
    index,
    name: SECTOR_NAMES[index],
    blurb: SECTOR_BLURBS[index],
    windDir: [0.6, 2.4, 4.0, 1.2, 5.5][index] + (rng() - 0.5) * 0.4,
    windStrength: [0.8, 1.0, 0.7, 1.1, 1.2][index],
    tint: ['#164254', '#1E5A55', '#2A3F4A', '#12283A', '#1A1E33'][index],
    fog: [0, 0, 0.55, 0.15, 0.1][index],
    nodes,
    shoals,
    islands,
    spawnTable: [
      [0.70, 0.20, 0.05, 0.05],
      [0.45, 0.3, 0.15, 0.1],
      [0.4, 0.25, 0.2, 0.15],
      [0.35, 0.25, 0.2, 0.2],
      [0.3, 0.2, 0.25, 0.25],
    ][index],
  };
}


export const NAME_POOLS = {
  cove: ["Dead Man's Cove", "Rum-Runner's Rest", 'The Hollow Anchor', "Salt Widow's Cove", "Smuggler's Rest", 'The Drowned Bell'],
  convoy: ['Spice Convoy', 'Silk Convoy', 'Bullion Convoy', 'Timber Convoy', 'Rum Convoy', 'Powder Convoy'],
  squall: ['The Black Squall', 'Widowmaker Squall', 'The Howling Squall', "The Captain's Squall", 'The Grey Squall'],
  wreck: ['Wreck of the Gilded Eel', 'Wreck of the Saint Anselm', 'Wreck of the Pale Duchess', 'Wreck of the Brass Mermaid', 'Wreck of the Hollow King', 'Wreck of the Salt Widow'],
  island: ['Isle of Wrecks', "Dead Man's Atoll", "The Widow's Teeth", 'Gull Rock', 'Pale Cay', 'Broken Anchor Isle', 'Salt Tooth Rock', 'Cinder Cay', 'The Brass Shoal', "Widow's Lantern Rock", 'Hollow Point', 'The Salt Graves', 'Barrel Cay', "Mermaid's Rest", 'The Drowned Chapel', 'Stormcrow Isle', 'Blackwater Cay', 'The Twin Fangs'],
};

// All five sectors for a run.
export function buildChart(seed) {
  const rng = mulberry32(seed * 7919 + 99991);
  const deal = (pool) => {
    const deck = [...pool];
    for (let i = deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  };
  const decks = {
    cove: deal(NAME_POOLS.cove),
    convoy: deal(NAME_POOLS.convoy),
    squall: deal(NAME_POOLS.squall),
    wreck: deal(NAME_POOLS.wreck),
    island: deal(NAME_POOLS.island),
  };
  let islandAt = 0;
  return [0, 1, 2, 3, 4].map((i) => {
    const count = [3, 4, 3, 4, 3][i];
    const dealt = {
      cove: decks.cove[i],
      convoy: decks.convoy[i],
      squall: decks.squall[i],
      wreck: decks.wreck[i],
      islands: decks.island.slice(islandAt, islandAt + count),
    };
    islandAt += count;
    return buildSector(i, seed, dealt);
  });
}
