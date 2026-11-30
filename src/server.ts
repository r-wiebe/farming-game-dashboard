import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import QRCode from "qrcode";
import {
  isLoopbackAddress,
  savedGameSummaries,
} from "./saved-games.ts";
import { repositoryContributionStatus } from "./repository.ts";
import {
  ASSET_CATALOG,
  STARTING_ACRE_VALUE,
  STARTING_CASH,
  STARTING_DEBT,
  WIN_NET_ASSETS,
  assetValue,
  canRecordOffTurn,
  consolidateAssets,
  netWorth,
  validateTransaction,
  interestDue,
  interestDueAtRate,
  movePlayer,
  playersMatchingName,
  startingAssets,
  winEligible,
  type Player,
  type Transaction,
  type TxKind,
} from "./rules.ts";

type Game = {
  code: string;
  hostToken: string;
  createdAt: string;
  updatedAt?: string;
  paused: boolean;
  players: Player[];
  transactions: Transaction[];
  currentTurnTransactionIds?: string[];
  currentTurnDescription?: string;
  revision: number;
  currentPlayerId?: string;
  netWorthGoal?: number;
};
const root = path.resolve(import.meta.dirname, "..");
const port = Number(process.env.PORT || 4173);
const lanAddress =
  Object.values(os.networkInterfaces())
    .flat()
    .find((x) => x?.family === "IPv4" && !x.internal)?.address || "localhost";
const joinUrl = `http://${lanAddress}:${port}`;
const dataDir = path.join(root, "data");
fs.mkdirSync(dataDir, { recursive: true });
const stateFile = path.join(dataDir, "games.json");
let games: Record<string, Game> = {};
try {
  games = JSON.parse(fs.readFileSync(stateFile, "utf8"));
} catch {}
const save = () => {
  for (const game of Object.values(games)) {
    if (!Number.isFinite(game.netWorthGoal) || game.netWorthGoal! <= 0)
      game.netWorthGoal = WIN_NET_ASSETS;
    game.currentTurnTransactionIds ||= [];
    if (!game.currentTurnDescription && game.currentTurnTransactionIds.length) {
      const firstTurnItem = game.transactions.find(
        (transaction) =>
          transaction.id === game.currentTurnTransactionIds![0],
      );
      game.currentTurnDescription = firstTurnItem?.note || "Current turn";
    }
    if (!game.currentPlayerId && game.players.length)
      game.currentPlayerId = game.players[0].id;
    for (const player of game.players) {
      const untouched = !game.transactions.some(
        (tx) => tx.playerId === player.id,
      );
      if (player.assets.length === 0 && untouched)
        player.assets = startingAssets();
      if (player.cash === STARTING_CASH && player.debt === 0 && untouched)
        player.debt = STARTING_DEBT;
      for (const asset of player.assets)
        if (asset.name.trim().toLowerCase() === "wheat")
          asset.name = "Grain";
        else if (asset.name.trim().toLowerCase() === "cow")
          asset.name = "Cows";
      for (const asset of player.assets)
        if (
          (asset.name === "Grain" || asset.name === "Hay") &&
          asset.unitValue === 0
        )
          asset.unitValue = STARTING_ACRE_VALUE;
      player.assets = consolidateAssets(player.assets);
    }
  }
  const tmp = stateFile + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(games, null, 2));
  fs.renameSync(tmp, stateFile);
};
const markChanged = (game: Game) => {
  game.revision++;
  game.updatedAt = new Date().toISOString();
};
const id = () => crypto.randomUUID();
const token = () => crypto.randomBytes(18).toString("base64url");
const code = () => {
  let c = "";
  do c = String(crypto.randomInt(1000, 10000));
  while (games[c]);
  return c;
};
const publicGame = (g: Game, requester?: Player, isHost = false) => ({
  code: g.code,
  netWorthGoal: g.netWorthGoal || WIN_NET_ASSETS,
  paused: g.paused,
  revision: g.revision,
  currentPlayerId: g.currentPlayerId,
  currentTurnDescription: g.currentTurnDescription || "",
  currentTurnItems: (g.currentTurnTransactionIds || [])
    .map((transactionId) =>
      g.transactions.find((transaction) => transaction.id === transactionId),
    )
    .filter(
      (transaction) =>
        transaction &&
        !transaction.reversedBy &&
        transaction.playerId === g.currentPlayerId,
    )
    .map((transaction) => ({
      id: transaction!.id,
      kind: transaction!.kind,
      amount: transaction!.amount,
      note: transaction!.note,
      percentage: transaction!.meta?.percentage,
    })),
  players: g.players.map((p) => ({
    id: p.id,
    name: p.name,
    cash: isHost || requester?.id === p.id ? p.cash : undefined,
    debt: isHost || requester?.id === p.id ? p.debt : undefined,
    assets: isHost || requester?.id === p.id ? p.assets : undefined,
    assetValue: assetValue(p),
    netWorth: netWorth(p),
    eliminated: p.eliminated,
    auditPassed: p.auditPassed,
    winEligible: winEligible(p, true, g.netWorthGoal || WIN_NET_ASSETS),
  })),
  transactions: [...g.transactions]
    .reverse()
    .map((t) => ({
      ...t,
      note: t.note,
      assetName:
        t.kind === "purchase"
          ? t.meta?.assetKey === "wheat"
            ? "Grain"
            : t.meta?.name
          : undefined,
      assetQuantity:
        t.kind === "purchase" ? Number(t.meta?.quantity || 1) : undefined,
      meta: undefined,
    })),
});
function json(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify(body));
}
async function body(req: http.IncomingMessage) {
  let s = "";
  for await (const c of req) s += c;
  if (s.length > 1e6) throw Error("Request too large");
  return s ? JSON.parse(s) : {};
}
function auth(g: Game, req: http.IncomingMessage) {
  const t = String(req.headers.authorization || "").replace("Bearer ", "");
  return {
    host: t === g.hostToken,
    player: g.players.find((p) => p.token === t),
  };
}
function advanceTurn(g: Game) {
  const eligible = g.players.filter((p) => !p.eliminated);
  const current = eligible.findIndex((p) => p.id === g.currentPlayerId);
  g.currentPlayerId = eligible[(current + 1) % eligible.length]?.id;
  g.currentTurnTransactionIds = [];
  g.currentTurnDescription = "";
  markChanged(g);
  save();
}
await QRCode.toFile(path.join(root, "public", "join-qr.svg"), joinUrl, {
  type: "svg",
  margin: 1,
  width: 280,
  color: { dark: "#244c38", light: "#fffdf7" },
});
save();
function apply(
  g: Game,
  p: Player,
  kind: TxKind,
  amount: number,
  note: string,
  meta: Record<string, unknown>,
  host = false,
  persist = true,
) {
  validateTransaction(p, kind, amount, {
    ...meta,
    hostOverride: host && meta.hostOverride === true,
  });
  const before = JSON.stringify(p);
  if (kind === "income") p.cash += amount;
  if (kind === "expense") p.cash -= amount;
  if (kind === "interest") p.cash -= amount;
  if (kind === "borrow") {
    p.cash += amount;
    p.debt += amount;
  }
  if (kind === "repay") {
    p.cash -= amount;
    p.debt -= amount;
  }
  if (kind === "purchase") {
    const price = Number(meta.price || amount),
      down = Number(meta.downPayment || amount),
      catalogAsset = ASSET_CATALOG.find(
        (a) => a.key === (meta.assetKey === "wheat" ? "grain" : meta.assetKey),
      );
    p.cash -= down;
    p.debt += price - down;
    p.assets = consolidateAssets([...p.assets, {
      id: id(),
      name: catalogAsset?.name || String(meta.name || "Asset"),
      category: (catalogAsset?.category || String(meta.category || "other")) as any,
      quantity: Number(meta.quantity || 1),
      unitValue:
        catalogAsset?.unitValue || price / Number(meta.quantity || 1),
    }]);
  }
  if (kind === "asset-adjust") {
    const a = p.assets.find((x) => x.id === meta.assetId);
    if (!a) throw Error("Asset not found.");
    a.quantity += Number(meta.quantityDelta || 0);
    if (a.quantity < 0) {
      Object.assign(p, JSON.parse(before));
      throw Error("Asset quantity cannot be negative.");
    }
  }
  if (kind === "harvest") {
    p.cash += amount;
  }
  const tx: Transaction = {
    id: id(),
    at: new Date().toISOString(),
    playerId: p.id,
    kind,
    amount,
    note,
    meta: { ...meta, before },
  };
  g.transactions.push(tx);
  if (g.currentPlayerId === p.id) {
    g.currentTurnTransactionIds ||= [];
    g.currentTurnTransactionIds.push(tx.id);
  }
  markChanged(g);
  if (persist) save();
  return tx;
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url || "/", `http://${req.headers.host}`);
    if (u.pathname.startsWith("/api/")) {
      const b = req.method === "GET" ? {} : await body(req);
      if (
        u.pathname === "/api/host/saved-games" &&
        req.method === "GET"
      ) {
        if (!isLoopbackAddress(req.socket.remoteAddress))
          return json(res, 403, { error: "Saved games are only available on the host computer." });
        return json(res, 200, { games: savedGameSummaries(games) });
      }
      if (u.pathname === "/api/games" && req.method === "POST") {
        const netWorthGoal = Number(b.netWorthGoal ?? WIN_NET_ASSETS);
        if (!Number.isFinite(netWorthGoal) || netWorthGoal <= 0)
          return json(res, 400, {
            error: "Net-worth goal must be greater than zero.",
          });
        const now = new Date().toISOString(),
          c = code(),
          g: Game = {
            code: c,
            hostToken: token(),
            createdAt: now,
            updatedAt: now,
            paused: false,
            players: [],
            transactions: [],
            currentTurnTransactionIds: [],
            currentTurnDescription: "",
            netWorthGoal,
            revision: 1,
          };
        games[c] = g;
        save();
        return json(res, 201, { code: c, token: g.hostToken });
      }
      const c = String(b.code || u.searchParams.get("code") || "");
      const g = games[c];
      if (!g) return json(res, 404, { error: "Game not found." });
      const a = auth(g, req);
      if (u.pathname === "/api/join" && req.method === "POST") {
        const name = String(b.name || "")
          .trim()
          .slice(0, 30);
        if (!name) return json(res, 400, { error: "Name is required." });
        const matchingPlayers = playersMatchingName(g.players, name);
        if (matchingPlayers.length === 1) {
          const existingPlayer = matchingPlayers[0];
          return json(res, 200, {
            token: existingPlayer.token,
            playerId: existingPlayer.id,
            rejoined: true,
          });
        }
        if (matchingPlayers.length > 1)
          return json(res, 409, {
            error: "More than one player has that name. Ask the host to correct the duplicate before rejoining.",
          });
        if (g.players.length >= 6)
          return json(res, 409, { error: "This game already has 6 players." });
        const p: Player = {
          id: id(),
          token: token(),
          name,
          cash: STARTING_CASH,
          debt: 0,
          assets: [],
          eliminated: false,
          auditPassed: false,
        };
        g.players.push(p);
        if (!g.currentPlayerId) g.currentPlayerId = p.id;
        markChanged(g);
        save();
        return json(res, 201, { token: p.token, playerId: p.id });
      }
      if (!a.host && !a.player)
        return json(res, 401, { error: "Invalid game token." });
      if (u.pathname === "/api/state")
        return json(res, 200, publicGame(g, a.player, a.host));
      if (u.pathname === "/api/payoff" && req.method === "POST") {
        if (g.paused) return json(res, 409, { error: "Game is paused." });
        if (!a.player)
          return json(res, 403, { error: "Player access required." });
        apply(
          g,
          a.player,
          "repay",
          Number(b.amount),
          "Bank-note payoff",
          {},
        );
        return json(res, 201, publicGame(g, a.player, false));
      }
      if (u.pathname === "/api/transactions" && req.method === "POST") {
        if (g.paused && !a.host)
          return json(res, 409, { error: "Game is paused." });
        const p = a.host
          ? g.players.find((x) => x.id === b.playerId)
          : a.player;
        if (!p) return json(res, 404, { error: "Player not found." });
        const kind = String(b.kind) as TxKind;
        const category = String(b.meta?.category || "");
        const offTurnPurchase = canRecordOffTurn(kind, category);
        if (!a.host && g.currentPlayerId !== p.id && !offTurnPurchase)
          return json(res, 409, {
            error:
              "It is not your turn. Off-turn entries are limited to acres, cows, and equipment purchases.",
          });
        if (g.currentPlayerId === p.id && !g.currentTurnDescription)
          g.currentTurnDescription = String(b.note || "").trim();
        const tx = apply(
          g,
          p,
          kind,
          Number(b.amount),
          String(b.note || ""),
          b.meta || {},
          a.host,
        );
        return json(res, 201, { tx, state: publicGame(g, a.player, a.host) });
      }
      if (u.pathname === "/api/turn/item" && req.method === "PATCH") {
        if (g.paused)
          return json(res, 409, { error: "Game is paused." });
        if (!a.player || g.currentPlayerId !== a.player.id)
          return json(res, 409, {
            error: "Only the active player can edit this turn.",
          });
        const turnIds = g.currentTurnTransactionIds || [];
        if (!turnIds.includes(String(b.transactionId)))
          return json(res, 404, { error: "Turn item not found." });
        const original = g.transactions.find(
          (transaction) => transaction.id === b.transactionId,
        );
        const requestedKind = String(b.kind || original?.kind) as TxKind;
        const editableKinds: TxKind[] = [
          "income",
          "expense",
          "interest",
          "borrow",
          "repay",
          "harvest",
        ];
        if (
          !original ||
          (original.kind === "purchase" && requestedKind !== "purchase") ||
          (original.kind !== "purchase" && !editableKinds.includes(requestedKind))
        )
          return json(res, 400, {
            error: "This transaction type cannot be changed.",
          });
        const first = g.transactions.find(
          (transaction) => transaction.id === turnIds[0],
        );
        if (!first?.meta?.before)
          throw Error("Turn items cannot be recalculated.");
        const temporary = structuredClone(g);
        const temporaryPlayer = temporary.players.find(
          (player) => player.id === a.player!.id,
        );
        if (!temporaryPlayer) throw Error("Player not found.");
        Object.assign(temporaryPlayer, JSON.parse(String(first.meta.before)));
        const specifications = turnIds.map((transactionId) => {
          const transaction = g.transactions.find(
            (candidate) => candidate.id === transactionId,
          );
          if (!transaction) throw Error("Turn item not found.");
          const amount =
            transaction.id === b.transactionId
              ? Number(b.amount)
              : transaction.amount;
          const kind =
            transaction.id === b.transactionId
              ? requestedKind
              : transaction.kind;
          const meta = { ...(transaction.meta || {}) };
          delete meta.before;
          if (transaction.id === b.transactionId && kind === "interest")
            meta.percentage = Number(b.percentage);
          if (transaction.kind === "purchase" && transaction.id === b.transactionId)
            meta.downPayment = amount;
          return {
            kind,
            amount,
            note: transaction.note,
            meta,
          };
        });
        temporary.transactions = temporary.transactions.filter(
          (transaction) => !turnIds.includes(transaction.id),
        );
        temporary.currentTurnTransactionIds = [];
        for (const specification of specifications) {
          const amount =
            specification.kind === "interest"
              ? interestDueAtRate(
                  temporaryPlayer.debt,
                  Number(specification.meta.percentage),
                )
              : specification.amount;
          apply(
            temporary,
            temporaryPlayer,
            specification.kind,
            amount,
            specification.note,
            specification.meta,
            false,
            false,
          );
        }
        Object.assign(a.player, temporaryPlayer);
        g.transactions = temporary.transactions;
        g.currentTurnTransactionIds = temporary.currentTurnTransactionIds;
        g.revision = temporary.revision;
        save();
        return json(res, 200, publicGame(g, a.player, false));
      }
      if (u.pathname === "/api/turn/finish" && req.method === "POST") {
        if (!a.player || g.currentPlayerId !== a.player.id)
          return json(res, 409, {
            error: "Only the active player can finish the turn.",
          });
        advanceTurn(g);
        return json(res, 200, publicGame(g, a.player, false));
      }
      if (u.pathname === "/api/interest" && req.method === "POST") {
        const p = a.host
          ? g.players.find((x) => x.id === b.playerId)
          : a.player;
        if (!p) throw Error("Player not found.");
        if (!a.host && g.currentPlayerId !== p.id)
          return json(res, 409, {
            error: "Interest can only be charged during your turn.",
          });
        const due = interestDue(p.debt);
        if (!due) return json(res, 200, { due: 0 });
        apply(
          g,
          p,
          "expense",
          due,
          "10% bank-note interest",
          { event: "interest" },
          a.host,
        );
        return json(res, 201, { due });
      }
      if (!a.host) return json(res, 403, { error: "Host access required." });
      if (
        u.pathname === "/api/host/shutdown-status" &&
        req.method === "GET"
      )
        return json(res, 200, repositoryContributionStatus(root));
      if (u.pathname === "/api/host/shutdown" && req.method === "POST") {
        const repository = repositoryContributionStatus(root);
        if (repository.pending && !b.force)
          return json(res, 409, {
            error: "Local code changes may be ready to contribute before shutdown.",
            repository,
          });
        save();
        json(res, 200, { stopping: true });
        setTimeout(() => {
          server.close(() => process.exit(0));
          server.closeAllConnections();
        }, 150).unref();
        return;
      }
      if (u.pathname === "/api/host/turn" && req.method === "POST") {
        advanceTurn(g);
        return json(res, 200, publicGame(g, undefined, true));
      }
      if (u.pathname === "/api/host/order" && req.method === "POST") {
        if (b.direction !== "up" && b.direction !== "down")
          return json(res, 400, { error: "Choose up or down." });
        g.players = movePlayer(
          g.players,
          String(b.playerId),
          b.direction,
          g.currentPlayerId,
        );
        markChanged(g);
        save();
        return json(res, 200, publicGame(g, undefined, true));
      }
      if (u.pathname === "/api/host/pause" && req.method === "POST") {
        g.paused = Boolean(b.paused);
        markChanged(g);
        save();
        return json(res, 200, publicGame(g, undefined, true));
      }
      if (u.pathname === "/api/host/player" && req.method === "PATCH") {
        const p = g.players.find((x) => x.id === b.playerId);
        if (!p) throw Error("Player not found.");
        for (const k of ["name", "cash", "debt", "eliminated", "auditPassed"])
          if (k in b) (p as any)[k] = b[k];
        markChanged(g);
        save();
        return json(res, 200, publicGame(g, undefined, true));
      }
      if (u.pathname === "/api/host/undo" && req.method === "POST") {
        const tx = [...g.transactions].reverse().find((t) => !t.reversedBy);
        if (!tx) throw Error("Nothing to undo.");
        const p = g.players.find((x) => x.id === tx.playerId);
        if (!p || !tx.meta?.before)
          throw Error("Transaction cannot be undone.");
        const restored = JSON.parse(String(tx.meta.before));
        Object.assign(p, restored);
        const undo: Transaction = {
          id: id(),
          at: new Date().toISOString(),
          playerId: p.id,
          kind: "expense",
          amount: 0,
          note: `Undo: ${tx.note || tx.kind}`,
          meta: { undoes: tx.id },
        };
        tx.reversedBy = undo.id;
        g.transactions.push(undo);
        markChanged(g);
        save();
        return json(res, 200, publicGame(g, undefined, true));
      }
      if (u.pathname === "/api/host/export") return json(res, 200, g);
      if (u.pathname === "/api/host/restore" && req.method === "POST") {
        const restored = b.game as Game;
        if (
          !restored ||
          restored.code !== c ||
          !Array.isArray(restored.players)
        )
          throw Error("Invalid save file.");
        restored.hostToken = g.hostToken;
        games[c] = restored;
        markChanged(restored);
        save();
        return json(res, 200, publicGame(restored, undefined, true));
      }
      return json(res, 404, { error: "Not found." });
    }
    let file = u.pathname === "/" ? "index.html" : u.pathname.slice(1);
    const full = path.join(root, "public", file);
    if (!full.startsWith(path.join(root, "public")) || !fs.existsSync(full))
      return json(res, 404, { error: "Not found." });
    const ext = path.extname(full);
    res.writeHead(200, {
      "content-type":
        ext === ".css"
          ? "text/css"
          : ext === ".js"
            ? "text/javascript"
            : "text/html",
    });
    fs.createReadStream(full).pipe(res);
  } catch (e) {
    json(res, 400, {
      error: e instanceof Error ? e.message : "Request failed.",
    });
  }
});
server.listen(port, "0.0.0.0", () => {
  console.log(
    `Farming Game Dashboard\nHost: http://localhost:${port}\nPlayers: ${joinUrl}`,
  );
});
