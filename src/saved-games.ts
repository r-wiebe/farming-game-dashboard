export type SavedGameRecord = {
  code: string;
  hostToken: string;
  createdAt: string;
  updatedAt?: string;
  players: { id: string; name: string }[];
  transactions: { at: string }[];
  currentPlayerId?: string;
};

export function isLoopbackAddress(address = "") {
  return (
    address === "127.0.0.1" ||
    address === "::1" ||
    address === "::ffff:127.0.0.1"
  );
}

export function lastPlayedAt(game: SavedGameRecord) {
  const transactionTimes = game.transactions
    .map((transaction) => Date.parse(transaction.at))
    .filter(Number.isFinite);
  const fallback = Date.parse(game.createdAt);
  return new Date(
    Math.max(
      Date.parse(game.updatedAt || "") || 0,
      Number.isFinite(fallback) ? fallback : 0,
      ...transactionTimes,
    ),
  ).toISOString();
}

export function savedGameSummaries(
  games: Record<string, SavedGameRecord>,
) {
  return Object.values(games)
    .map((game) => ({
      code: game.code,
      token: game.hostToken,
      createdAt: game.createdAt,
      lastPlayedAt: lastPlayedAt(game),
      playerNames: game.players.map((player) => player.name),
      playerCount: game.players.length,
      currentPlayerName:
        game.players.find((player) => player.id === game.currentPlayerId)
          ?.name || "Waiting for players",
    }))
    .sort(
      (first, second) =>
        Date.parse(second.lastPlayedAt) - Date.parse(first.lastPlayedAt),
    );
}
