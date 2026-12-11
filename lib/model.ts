// Token Radar model v2 (radar-3): one sealed DeFiLlama snapshot in, one ranked board out.
//
// The board ranks pre-token protocols by the implied value of the token they might
// one day issue. The multiple is fitted, not picked: for each category, the median
// market-cap-to-TVL ratio of the snapshot's own live-token protocols, shrunk toward
// the global median (weight n/(n+20) in log space, so a thin category barely moves
// the answer) and clamped to [0.08, 0.7]. Categories with fewer than 3 live
// protocols use the global median. The fit and its held-out check are stated in
// the dashboard's model note and in MODEL_FIT below.
//
//   implied = round( tvl_usd x category_multiple
//                    x (1 + clamp(change_7d, -60, 120) / 100 x 0.5)
//                    x (0.6 + min(age_days, 1095) / 1095 x 0.4) )
//
// Age is days since DeFiLlama first listed the protocol; unknown age counts as
// 365 days. No protocol name is ever special-cased: one function scores every row.
//
// Held-out check (10-fold cross-validation of the 119 live-token protocols:
// each protocol tested once, fit on the other nine folds): pooled median
// absolute log error of predicted vs actual market cap, 1.587 for the shipped
// k=20 multiples vs 1.602 for a flat 0.25 and 1.611 for a flat global median;
// the shipped variant won only 5 of 10 folds against flat 0.25, and five
// variants tie at 1.587, so the category signal is weak at this sample size
// and the strongest shrinkage is shipped. By TVL third the shipped variant
// scores 1.543 (low), 1.474 (mid) and 1.689 (high): it holds on the small
// protocols the early radar ranks, not just on giants. The board separates
// live-token protocols (market cap is a fact, shown apart) from pre-token
// ones (implied value is a model).

/** One protocol entry of the sealed snapshot: exactly its ten fields. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The fitted multiples: median mcap/TVL per category, shrunk toward the global median. */
export const CATEGORY_MULTIPLES: Record<string, number> = {
  'Basis Trading': 0.317,
  'Bridge': 0.3391,
  'CDP': 0.2342,
  'Canonical Bridge': 0.3799,
  'Cross Chain Bridge': 0.3545,
  'Dexs': 0.2766,
  'Indexes': 0.2301,
  'Lending': 0.1886,
  'Liquid Staking': 0.1406,
  'Privacy': 0.2942,
  'RWA': 0.2546,
  'Yield': 0.2276,
  'Yield Aggregator': 0.2469,
};

/** The fit behind each multiple: live protocols fitted, their raw median, the shrunk multiple. */
export const CATEGORY_FIT: { category: string; n: number; raw_median: number; multiple: number }[] = [
  { category: 'Basis Trading', n: 7, raw_median: 0.6544, multiple: 0.317 },
  { category: 'Bridge', n: 6, raw_median: 0.9885, multiple: 0.3391 },
  { category: 'CDP', n: 3, raw_median: 0.1687, multiple: 0.2342 },
  { category: 'Canonical Bridge', n: 8, raw_median: 1.1261, multiple: 0.3799 },
  { category: 'Cross Chain Bridge', n: 4, raw_median: 2.2049, multiple: 0.3545 },
  { category: 'Dexs', n: 11, raw_median: 0.3424, multiple: 0.2766 },
  { category: 'Indexes', n: 3, raw_median: 0.1477, multiple: 0.2301 },
  { category: 'Lending', n: 15, raw_median: 0.1324, multiple: 0.1886 },
  { category: 'Liquid Staking', n: 9, raw_median: 0.0406, multiple: 0.1406 },
  { category: 'Privacy', n: 3, raw_median: 0.9691, multiple: 0.2942 },
  { category: 'RWA', n: 9, raw_median: 0.2748, multiple: 0.2546 },
  { category: 'Yield', n: 9, raw_median: 0.1914, multiple: 0.2276 },
  { category: 'Yield Aggregator', n: 4, raw_median: 0.2515, multiple: 0.2469 },
];

/** Fallback multiple: the global median mcap/TVL of live-token protocols. */
export const GLOBAL_MULTIPLE = 0.246;

/** The model's constants. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.6,
  maturity_range: 0.4,
  maturity_days: 1095,
  unknown_age_days: 365,
};

/** How the fit was done and how it held up out of sample. */
export const MODEL_FIT = {
  version: 'radar-3',
  fitted_on: '119 live-token protocols in the sealed snapshot (as_of 2026-11-14)',
  method: 'per-category median mcap/TVL, shrunk toward the global median (weight n/(n+20), log space), clamped [0.08, 0.7]; categories with <3 live protocols use the global median 0.246; winning variant chosen by 10-fold CV, each of 119 live protocols tested once',
  held_out: 'pooled median |log error| 1.587 (mean 1.776) across 10-fold CV vs 1.602 for a flat 0.25 multiple and 1.611 for a flat global median; the shipped variant won 5 of 10 folds vs flat 0.25 and five variants tie at 1.587, so the category signal is weak at this sample size and the strongest shrinkage is shipped; by TVL third: 1.543 low, 1.474 mid, 1.689 high',
  cv_table: [
    { variant: 'shrink k=3, clamp [0.08,0.7]', median: 1.587, mean: 1.808, folds_won: 5 },
    { variant: 'shrink k=5, clamp [0.05,1.0]', median: 1.587, mean: 1.803, folds_won: 5 },
    { variant: 'shrink k=5, clamp [0.08,0.7]', median: 1.587, mean: 1.8, folds_won: 5 },
    { variant: 'shrink k=20, clamp [0.05,1.0]', median: 1.587, mean: 1.776, folds_won: 5 },
    { variant: 'shrink k=20, clamp [0.08,0.7]', median: 1.587, mean: 1.776, folds_won: 5 },
    { variant: 'shrink k=10, clamp [0.05,1.0]', median: 1.591, mean: 1.787, folds_won: 5 },
    { variant: 'shrink k=10, clamp [0.08,0.7]', median: 1.591, mean: 1.787, folds_won: 5 },
    { variant: 'shrink k=3, clamp [0.05,1.0]', median: 1.597, mean: 1.817, folds_won: 5 },
    { variant: 'flat 0.25', median: 1.602, mean: 1.756, folds_won: 0 },
    { variant: 'shrink k=0, clamp [0.08,0.7]', median: 1.608, mean: 1.815, folds_won: 4 },
    { variant: 'shrink k=0, clamp [0.05,1.0]', median: 1.611, mean: 1.847, folds_won: 4 },
    { variant: 'flat global median', median: 1.611, mean: 1.778, folds_won: 2 },
  ],
};

/** The model's version label, shown on the dashboard. */
export const MODEL_VERSION = 'radar-3';

/** Pre-token protocols the early radar carries, by TVL — below the floor first, then above it. */
export const EARLY_ROWS = 320;

/** Live-token protocols the dashboard's live view carries, by market cap. */
export const LIVE_ROWS = 36;

/** One farm step: the action, what it costs, how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  farm_cost_usd: number;
  model: {
    category_multiple: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  farm_cost_usd: number;
  category_multiple: number;
  growth_multiplier: number;
  maturity_multiplier: number;
}

/** A live-token protocol: it trades already, so the board shows its market cap, never a model value. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  model_fit: typeof MODEL_FIT;
  category_multiples: Record<string, number>;
  category_fit: { category: string; n: number; raw_median: number; multiple: number }[];
  global_multiple: number;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Whole days from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The fitted multiple for a category: its shrunk median, or the global median. */
export function categoryMultiple(category: string | null): number {
  if (category !== null && Object.prototype.hasOwnProperty.call(CATEGORY_MULTIPLES, category)) {
    return CATEGORY_MULTIPLES[category]!;
  }
  return GLOBAL_MULTIPLE;
}

/** The multipliers and implied value one protocol gets. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
): { implied: number; multiple: number; growthPct: number; growthMult: number; maturityMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult = model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const multiple = categoryMultiple(protocol.category);
  const implied = Math.max(1, Math.round(protocol.tvl_usd * multiple * growthMult * maturityMult));
  return { implied, multiple, growthPct, growthMult, maturityMult, age };
}

/** DeFiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is one the board may rank: pre-token, not an exchange, not a versioned pool. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && p.category !== 'CEX' && !VERSIONED.test(p.name);
}

function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** Categories the fill rule skips, matching the watchlist's own hygiene. */
const FILL_EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC']);

/** The board: the watchlist first, then the early radar below the floor (filled from above the floor when the below-floor pool runs short), strongest implied value first, capped at 400 rows. On the sealed snapshot this lands at 246 rows: 40 watchlist + 186 below the floor + 20 above it, because the below-floor pool holds only 186 rankable protocols. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  const byTvl = (a: SnapshotProtocol, b: SnapshotProtocol): number =>
    b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
  const below = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isRankable(p) && p.tvl_usd < snapshot.floor_usd)
    .sort(byTvl)
    .slice(0, EARLY_ROWS);
  for (const p of below) chosen.set(p.slug, p);
  // The below-floor pool is smaller than EARLY_ROWS, so fill the rest from
  // rankable pre-token protocols at or above the floor that are not on the
  // watchlist, skipping the bridge and staking categories the watchlist
  // itself avoids.
  if (below.length < EARLY_ROWS) {
    const fill = snapshot.protocols
      .filter(
        (p) =>
          !chosen.has(p.slug) &&
          isRankable(p) &&
          p.tvl_usd >= snapshot.floor_usd &&
          !FILL_EXCLUDED_CATEGORIES.has(p.category ?? ''),
      )
      .sort(byTvl)
      .slice(0, EARLY_ROWS - below.length);
    for (const p of fill) chosen.set(p.slug, p);
  }

  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, model);
    const steps = farmSteps(p, v.age);
    return { p, v, steps, cost: farmCostUsd(p, v.age) };
  });
  scored.sort((a, b) => b.v.implied - a.v.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.slice(0, 400).map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    age_days: s.v.age,
    implied_value_usd: s.v.implied,
    farm_cost_usd: s.cost,
    model: {
      category_multiple: round4(s.v.multiple),
      growth_pct: s.v.growthPct,
      growth_multiplier: round4(s.v.growthMult),
      maturity_multiplier: round4(s.v.maturityMult),
      age_days: s.v.age,
    },
    farm_steps: s.steps.map(stepText),
  }));
}

/** One step as a single string: action, cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Keep the position open and check the protocol's own page.`;
  return s;
}

function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** The capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** The hold window, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The gas a plan spends, from its capital tier and hold window. */
function gasFor(capital: number, hold: number): number {
  const setup = capital >= 150 ? 8 : 4;
  const weekly = 2 * Math.ceil(hold / 7);
  return 3 + setup + weekly;
}

/** The plan's whole cost: the capital that stays in the position plus the gas it spends. */
export function farmCostUsd(p: SnapshotProtocol, age: number | null): number {
  return capitalFor(p) + gasFor(capitalFor(p), holdDaysFor(age));
}

/** The category's one action, in words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Lend $${capital} of USDC on ${name} (${chain}) and leave the supply open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Add $${capital} of liquidity to ${name}'s deepest pool on ${chain} and leave it in.`;
  if (c.includes('bridge')) return `Move $${capital} of USDC onto ${chain} through ${name}, then use the bridged funds inside its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain asset through ${name} and keep the receipt token.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Post $${capital} of USDC as margin on ${name} and open one small hedged position.`;
  if (c.includes('prediction')) return `Fund $${capital} and take one position on a ${name} market.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and hold the shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of ${name}'s yield asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy live.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and leave the position open.`;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time. The plan
 * comes from the protocol's own record (category, chains, TVL, age), never from a
 * hand-written list of names.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  return [
    {
      text: `Open a fresh wallet for this farm only, fund it with exactly $${capital}, and keep its seed phrase offline.`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${capital} of capital and about $${capital >= 150 ? 8 : 4} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: `Do one qualifying action a week, a deposit, a borrow, a swap or a vote, so the wallet stays active.`,
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so it shows up in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before withdrawing, open the protocol's own points or rewards page and claim only from the link it publishes, never pay to claim.`,
      cost: 'no fee to check',
      time: '10 minutes',
    },
    {
      text: `Log the wallet, the dates and every transaction hash, so the position can be repeated or unwound.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's live view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    farm_cost_usd: row.farm_cost_usd,
    category_multiple: row.model.category_multiple,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    model_fit: MODEL_FIT,
    category_multiples: CATEGORY_MULTIPLES,
    category_fit: CATEGORY_FIT,
    global_multiple: GLOBAL_MULTIPLE,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    rows: board.map(radarRow),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
