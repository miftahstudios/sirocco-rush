// Courier rank, earned from best distance. The rank is derived from the saved best,
// so it persists with the best distance.

export const RANKS = [
  { at: 0, name: 'Wadi Runner' },
  { at: 250, name: 'Rooftop Skimmer' },
  { at: 600, name: 'Souk Courier' },
  { at: 1000, name: 'Canyon Post' },
  { at: 1600, name: 'Sirocco Postmaster' },
  { at: 2400, name: 'Wind-Road Legend' },
];

export function rankFor(meters) {
  let rank = RANKS[0];
  for (const r of RANKS) if (meters >= r.at) rank = r;
  return rank;
}

export function nextRank(meters) {
  return RANKS.find((r) => meters < r.at) || null;
}
