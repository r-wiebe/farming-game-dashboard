export type AssetCategory =
  "land" | "grain" | "hay" | "fruit" | "cattle" | "equipment" | "other";
export type Asset = {
  id: string;
  name: string;
  category: AssetCategory;
  quantity: number;
  unitValue: number;
  doubled?: boolean;
};
export type Player = {
  id: string;
  token: string;
  name: string;
  cash: number;
  debt: number;
  assets: Asset[];
  eliminated: boolean;
  auditPassed: boolean;
};
export type TxKind =
  | "income"
  | "expense"
  | "interest"
  | "purchase"
  | "borrow"
  | "repay"
  | "asset-adjust"
  | "harvest"
  | "transfer";
export type Transaction = {
  id: string;
  at: string;
  playerId: string;
  kind: TxKind;
  amount: number;
  note: string;
  meta?: Record<string, unknown>;
  reversedBy?: string;
};

export const STARTING_CASH = 5_000;
export const STARTING_DEBT = 5_000;
export const MAX_ORDINARY_CREDIT = 50_000;
export const MIN_DOWN_PAYMENT = 0.2;
export const NOTE_INTEREST_RATE = 0.1;
export const WIN_NET_ASSETS = 250_000;
export const STARTING_ACRE_VALUE = 2_000;
type AssetCatalogItem = {
  key: string;
  name: string;
  category: AssetCategory;
  unitValue: number;
  purchaseUnitValue?: number;
  fixedQuantity?: number;
  cashOnly?: boolean;
};
export const ASSET_CATALOG: readonly AssetCatalogItem[] = [
  { key: "grain", name: "Grain", category: "grain", unitValue: 2_000 },
  { key: "hay", name: "Hay", category: "hay", unitValue: 2_000 },
  { key: "hay-inheritance", name: "Hay", category: "hay", unitValue: 2_000, purchaseUnitValue: 1_000, fixedQuantity: 10, cashOnly: true },
  { key: "fruit", name: "Fruit", category: "fruit", unitValue: 5_000 },
  { key: "cow", name: "Cows", category: "cattle", unitValue: 500 },
  { key: "tractor", name: "Tractor", category: "equipment", unitValue: 10_000 },
  { key: "harvester", name: "Harvester", category: "equipment", unitValue: 10_000 },
  { key: "ahtanum", name: "Ahtanum Ridge lifetime lease", category: "land", unitValue: 20_000 },
  { key: "rattlesnake", name: "Rattlesnake Ridge lifetime lease", category: "land", unitValue: 30_000 },
  { key: "cascade", name: "Cascade Range lifetime lease", category: "land", unitValue: 40_000 },
  { key: "toppenish", name: "Toppenish Ridge lifetime lease", category: "land", unitValue: 50_000 },
] as const;

export function startingAssets(): Asset[] {
  return [
    {
      id: crypto.randomUUID(),
      name: "Grain",
      category: "grain",
      quantity: 10,
      unitValue: STARTING_ACRE_VALUE,
    },
    {
      id: crypto.randomUUID(),
      name: "Hay",
      category: "hay",
      quantity: 10,
      unitValue: STARTING_ACRE_VALUE,
    },
  ];
}

export function assetValue(player: Player) {
  return player.assets.reduce((sum, a) => sum + a.quantity * a.unitValue, 0);
}
export function consolidateAssets(assets: Asset[]) {
  const consolidated: Asset[] = [];
  for (const asset of assets) {
    const existing = consolidated.find(
      (candidate) =>
        candidate.name.trim().toLowerCase() ===
          asset.name.trim().toLowerCase() &&
        candidate.category === asset.category &&
        candidate.unitValue === asset.unitValue &&
        Boolean(candidate.doubled) === Boolean(asset.doubled),
    );
    if (existing) existing.quantity += asset.quantity;
    else consolidated.push({ ...asset });
  }
  return consolidated;
}
export function netWorth(player: Player) {
  return player.cash + assetValue(player) - player.debt;
}
export function playersMatchingName<T extends { name: string }>(
  players: T[],
  name: string,
) {
  const normalizedName = name.trim().toLocaleLowerCase();
  return players.filter(
    (player) => player.name.trim().toLocaleLowerCase() === normalizedName,
  );
}
export function validateMoney(amount: number) {
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    Math.round(amount * 100) !== amount * 100
  )
    throw new Error(
      "Amount must be a positive value with no more than two decimals.",
    );
}

export function validateTransaction(
  player: Player,
  kind: TxKind,
  amount: number,
  meta: Record<string, unknown> = {},
) {
  validateMoney(amount);
  if (player.eliminated)
    throw new Error("Eliminated players cannot record transactions.");
  if (kind === "expense" || kind === "interest" || kind === "repay") {
    if (amount > player.cash) throw new Error("Not enough cash.");
    if (kind === "repay" && amount > player.debt)
      throw new Error("Repayment exceeds bank notes.");
  }
  if (kind === "interest") {
    const percentage = Number(meta.percentage);
    const expected = interestDueAtRate(player.debt, percentage);
    if (Math.abs(expected - amount) > 0.001)
      throw new Error("Interest amount does not match the bank-note percentage.");
  }
  if (
    kind === "borrow" &&
    player.debt + amount > MAX_ORDINARY_CREDIT &&
    !meta.hostOverride
  )
    throw new Error(
      "Ordinary bank credit cannot exceed $50,000. Host override is required for refinancing.",
    );
  if (kind === "purchase") {
    const price = Number(meta.price ?? amount);
    const downPayment = Number(meta.downPayment ?? amount);
    const assetKey = meta.assetKey === "wheat" ? "grain" : meta.assetKey;
    const catalogAsset = ASSET_CATALOG.find((a) => a.key === assetKey);
    validateMoney(price);
    validateMoney(downPayment);
    if (
      catalogAsset &&
      price !==
        (catalogAsset.purchaseUnitValue ?? catalogAsset.unitValue) *
          Number(meta.quantity || 1)
    )
      throw new Error(`${catalogAsset.name} must use its board value.`);
    if (
      catalogAsset?.fixedQuantity &&
      Number(meta.quantity) !== catalogAsset.fixedQuantity
    )
      throw new Error(
        `${catalogAsset.name} purchase requires ${catalogAsset.fixedQuantity} acres.`,
      );
    if (catalogAsset?.cashOnly && downPayment !== price)
      throw new Error("Uncle Bert's Hay inheritance requires full cash payment.");
    if (downPayment + 0.001 < price * MIN_DOWN_PAYMENT && !meta.hostOverride)
      throw new Error("Purchases require at least 20% down.");
    if (downPayment > player.cash)
      throw new Error("Not enough cash for the down payment.");
    const financed = price - downPayment;
    if (player.debt + financed > MAX_ORDINARY_CREDIT && !meta.hostOverride)
      throw new Error(
        "Purchase financing exceeds the $50,000 ordinary credit limit.",
      );
  }
}

export function harvestAmount(rate: number, acreage: number, doubled = false) {
  if (
    !Number.isFinite(rate) ||
    !Number.isFinite(acreage) ||
    rate < 0 ||
    acreage <= 0
  )
    throw new Error("Harvest rate and acreage must be valid positive values.");
  return rate * acreage * (doubled ? 2 : 1);
}

export function interestDue(debt: number) {
  return interestDueAtRate(debt, NOTE_INTEREST_RATE * 100);
}
export function interestDueAtRate(debt: number, percentage: number) {
  if (!Number.isFinite(percentage) || percentage <= 0)
    throw new Error("Interest percentage must be greater than zero.");
  return Math.round(debt * percentage) / 100;
}
export function winEligible(
  player: Player,
  currentYearComplete: boolean,
  netWorthGoal = WIN_NET_ASSETS,
) {
  return (
    netWorth(player) >= netWorthGoal &&
    player.auditPassed &&
    currentYearComplete
  );
}
export function canRecordOffTurn(kind: TxKind, category = "") {
  return (
    kind === "purchase" &&
    ["land", "grain", "hay", "fruit", "cattle", "equipment"].includes(
      category,
    )
  );
}

export function movePlayer<T extends { id: string }>(
  players: T[],
  playerId: string,
  direction: "up" | "down",
  currentPlayerId?: string,
) {
  const currentIndex = currentPlayerId
    ? players.findIndex((player) => player.id === currentPlayerId)
    : 0;
  const ordered =
    currentIndex > 0
      ? [...players.slice(currentIndex), ...players.slice(0, currentIndex)]
      : [...players];
  const from = ordered.findIndex((player) => player.id === playerId);
  if (from < 0) throw new Error("Player not found.");
  const to = direction === "up" ? from - 1 : from + 1;
  if (from === 0 || to <= 0 || to >= ordered.length) return ordered;
  const reordered = [...ordered];
  [reordered[from], reordered[to]] = [reordered[to], reordered[from]];
  return reordered;
}
