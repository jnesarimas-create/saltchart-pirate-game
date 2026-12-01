// cargoAndUpgrades.js: cargo, ammo, upgrades, cove prices.
export const CARGO_TYPES = {
  spices: { name: 'Spices', weight: 1, baseValue: 14 },
  silk: { name: 'Silk', weight: 1, baseValue: 18 },
  bullion: { name: 'Bullion', weight: 3, baseValue: 42 },
  rum: { name: 'Rum', weight: 1, baseValue: 9 },
  powder: { name: 'Powder', weight: 2, baseValue: 12 },
  timber: { name: 'Timber', weight: 2, baseValue: 7 },
};

// Ammo: 1 round shot, 2 chain shot, 3 fire pot.
export const AMMO_TYPES = [
  { id: 0, name: 'Round Shot', key: '1' },
  { id: 1, name: 'Chain Shot', key: '2' },
  { id: 2, name: 'Fire Pot', key: '3' },
];

// Cove upgrades: bought once, in order.
export const UPGRADES = [
  {
    id: 'guns', name: 'Long Nines', price: 180,
    apply: (p) => { p.volley += 1; p.cannonRange += 60; },
  },
  {
    id: 'sails', name: 'Royal Canvas', price: 220,
    apply: (p) => { p.speedBonus += 0.08; },
  },
  {
    id: 'armour', name: 'Copper Sheathing', price: 260,
    apply: (p) => { p.armour += 0.4; },
  },
  {
    id: 'carpenter', name: "Shipwright's Tools", price: 200,
    apply: (p) => { p.patchBonus += 1; },
  },
];

// Cove prices: drift up by sector.
export function covePrices(sectorIndex) {
  const drift = 1 + sectorIndex * 0.12;
  const out = {};
  for (const [key, c] of Object.entries(CARGO_TYPES)) {
    out[key] = Math.round(c.baseValue * drift);
  }
  return out;
}

// Cargo weight: heavier ships are slower, turn wider.
export function cargoWeight(cargo) {
  let w = 0;
  for (const [key, n] of Object.entries(cargo)) w += (CARGO_TYPES[key]?.weight ?? 1) * n;
  return w;
}

// Cargo slowdown: none within capacity, -22% at twice capacity.
export function cargoSlowdown(weight, holdMax) {
  const f = Math.max(0, (weight - holdMax) / holdMax);
  return 1 - Math.min(0.22, f * 0.22);
}
