const app = document.querySelector("#app"),
  toast = document.querySelector("#toast"),
  reset = document.querySelector("#reset");
let session = JSON.parse(localStorage.getItem("farm-session") || "null"),
  state = null,
  poll,
  renderedRevision = null;
const assetCatalog = [
  ["grain", "Grain", "grain", 2000, null, 2000, false, null, 10],
  ["hay", "Hay", "hay", 2000, null, 2000, false, null, 10],
  ["hay-inheritance", "Hay", "hay", 1000, 1, 2000, true, "Uncle Bert inheritance — 10 acres Hay", 10],
  ["fruit", "Fruit", "fruit", 5000, null, 5000, false, null, 5],
  ["cow", "Cows", "cattle", 500, null, 500, false, "Livestock auction — 10 cows", 10],
  ["tractor", "Tractor", "equipment", 10000],
  ["harvester", "Harvester", "equipment", 10000],
  ["ahtanum", "Ahtanum Ridge lifetime lease", "land", 20000],
  ["rattlesnake", "Rattlesnake Ridge lifetime lease", "land", 30000],
  ["cascade", "Cascade Range lifetime lease", "land", 40000],
  ["toppenish", "Toppenish Ridge lifetime lease", "land", 50000],
];
const money = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n || 0);
const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );
const msg = (s, bad = false) => {
  toast.textContent = s;
  toast.style.display = "block";
  toast.className = bad ? "error" : "";
  setTimeout(() => (toast.style.display = "none"), 3500);
};
const api = async (path, opts = {}) => {
  const r = await fetch(path, {
    ...opts,
    headers: {
      "content-type": "application/json",
      ...(session?.token ? { authorization: `Bearer ${session.token}` } : {}),
    },
  });
  const j = await r.json();
  if (!r.ok) throw Error(j.error || "Request failed");
  return j;
};
const save = (s) => {
  session = s;
  localStorage.setItem("farm-session", JSON.stringify(s));
  reset.classList.remove("hidden");
  render();
};
reset.onclick = () => {
  localStorage.removeItem("farm-session");
  session = null;
  state = null;
  clearInterval(poll);
  reset.classList.add("hidden");
  render();
};
function landing() {
  app.classList.remove("game-main");
  app.innerHTML = `<section class="landing card stack"><div><span class="eyebrow" style="color:#8a5a08">PRIVATE LEDGER · SHARED STANDINGS</span><h2>Keep the board. Lose the math.</h2><p>Start a game on this computer, or join with the 4-digit code shown on the host screen.</p><p class="warning"><b>Same Wi-Fi required:</b> the host computer and every phone or tablet must be connected to the same local, non-guest Wi-Fi network.</p></div><section id="saved-games" class="saved-games hidden" aria-live="polite"></section><form id="join" class="stack"><label>Game code<input name="code" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="1234" required></label><label>Your name<input name="name" maxlength="30" autocomplete="name" required></label><button>Join game</button></form><div class="row"><span class="muted">Hosting on this computer?</span><button id="host" class="secondary">Start new game</button></div></section><dialog id="new-game-dialog"><form id="new-game" class="stack"><div><span class="eyebrow" style="color:#8a5a08">NEW GAME</span><h2>Choose the finish line</h2><p class="muted">The official net-worth goal is $250,000. Change it only when your group wants a house rule.</p></div><label>Net-worth goal<input name="netWorthGoal" type="number" min="1" step="1000" inputmode="numeric" value="250000" required></label><div class="row"><button>Start game</button><button type="button" id="cancel-new-game" class="secondary">Cancel</button></div></form></dialog>`;
  const newGameDialog = document.querySelector("#new-game-dialog");
  document.querySelector("#host").onclick = () => newGameDialog.showModal();
  document.querySelector("#cancel-new-game").onclick = () => newGameDialog.close();
  loadSavedGames();
  document.querySelector("#new-game").onsubmit = async (event) => {
    event.preventDefault();
    try {
      const form = Object.fromEntries(new FormData(event.target));
      const x = await api("/api/games", {
        method: "POST",
        body: JSON.stringify({ netWorthGoal: Number(form.netWorthGoal) }),
      });
      save({ role: "host", ...x });
    } catch (e) {
      msg(e.message, true);
    }
  };
  document.querySelector("#join").onsubmit = async (e) => {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(e.target));
    try {
      const x = await api("/api/join", {
        method: "POST",
        body: JSON.stringify(b),
      });
      save({
        role: "player",
        code: b.code,
        token: x.token,
        playerId: x.playerId,
      });
    } catch (e) {
      msg(e.message, true);
    }
  };
}
async function loadSavedGames() {
  try {
    const response = await api("/api/host/saved-games");
    if (!response.games.length) return;
    const section = document.querySelector("#saved-games");
    section.classList.remove("hidden");
    section.innerHTML = `<div><span class="eyebrow" style="color:#8a5a08">SAVED ON THIS COMPUTER</span><h3>Continue a saved game</h3></div><div class="saved-game-list">${response.games
      .map((game) => {
        const names = game.playerNames.length
          ? game.playerNames.map(escapeHtml).join(", ")
          : "Waiting for players";
        const lastPlayed = new Date(game.lastPlayedAt).toLocaleString([], {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        });
        return `<article class="saved-game-row"><div><strong>${names}</strong><span class="muted">${game.playerCount} ${game.playerCount === 1 ? "player" : "players"} · Current turn: ${escapeHtml(game.currentPlayerName)}<br>Last played ${lastPlayed} · Code ${game.code}</span></div><button type="button" class="resume-game" data-code="${game.code}">Resume</button></article>`;
      })
      .join("")}</div>`;
    section.querySelectorAll(".resume-game").forEach((button) => {
      button.onclick = () => {
        const game = response.games.find(
          (candidate) => candidate.code === button.dataset.code,
        );
        save({ role: "host", code: game.code, token: game.token });
      };
    });
  } catch (error) {
    if (!String(error.message).includes("host computer"))
      msg("Saved games could not be loaded.", true);
  }
}
async function load() {
  try {
    const next = await api(`/api/state?code=${session.code}`);
    state = next;
    if (document.activeElement?.closest("#tx")) return;
    if (renderedRevision !== next.revision) renderGame();
  } catch (e) {
    msg(e.message, true);
  }
}
function feed() {
  return `<div class="feed">${
    state.transactions
      .filter((t) => !t.reversedBy && !t.note.startsWith("Undo:"))
      .map((t) => {
        const p = state.players.find((p) => p.id === t.playerId);
        const detail =
          t.kind === "purchase" && t.assetName
            ? `${t.note || "Purchase"} · Bought ${t.assetQuantity || 1} ${t.assetName}`
            : t.note || "Game transaction";
        return `<div class="feed-item"><b>${p?.name || "Player"}</b> · ${t.kind}<div>${detail} — ${money(t.amount)}</div><span class="muted">${new Date(t.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}${t.reversedBy ? " · undone" : ""}</span></div>`;
      })
      .join("") || '<p class="muted">Transactions will appear here.</p>'
  }</div>`;
}
const contributionPrompt = `Review the changes in this Farming Game Dashboard repository. Finish and verify them according to AGENTS.md, commit them on a focused feature branch, and prepare a pull request into r-wiebe/farming-game-dashboard:main. Ask me only once immediately before publishing the branch or pull request.`;
async function turnOffHost() {
  try {
    const status = await api(
      `/api/host/shutdown-status?code=${session.code}`,
    );
    const dialog = document.createElement("dialog");
    dialog.className = "shutdown-dialog";
    const pending = status.pending;
    dialog.innerHTML = `<div class="stack"><div><span class="eyebrow" style="color:#8a5a08">TURN OFF HOST</span><h2>${pending ? "Changes may be ready to contribute" : "Turn off this host?"}</h2><p>${pending ? "The game is saved, but this copy of the app has local code changes. Prepare them for GitHub review before shutting down, or explicitly turn off without submitting." : "The current game is saved and can be resumed the next time the server starts."}</p>${pending ? `<ul>${status.reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join("")}</ul>` : ""}</div><div class="stack">${pending ? '<button type="button" id="copy-contribution">Copy pull-request prompt</button>' : ""}<button type="button" id="confirm-shutdown" class="danger">${pending ? "Turn off without submitting" : "Turn off host"}</button><button type="button" id="cancel-shutdown" class="secondary">Keep host running</button></div></div>`;
    document.body.append(dialog);
    dialog.querySelector("#cancel-shutdown").onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    if (pending)
      dialog.querySelector("#copy-contribution").onclick = async () => {
        await navigator.clipboard.writeText(contributionPrompt);
        msg("Pull-request prompt copied. Paste it into your coding agent.");
      };
    dialog.querySelector("#confirm-shutdown").onclick = async () => {
      const response = await api("/api/host/shutdown", {
        method: "POST",
        body: JSON.stringify({ code: session.code, force: pending }),
      });
      if (response.stopping) {
        clearInterval(poll);
        dialog.close();
        app.innerHTML = '<section class="landing card stack"><span class="eyebrow" style="color:#8a5a08">HOST STOPPED</span><h2>The game is saved.</h2><p>You can close this page. Start the server again to continue a saved game.</p></section>';
      }
    };
    dialog.showModal();
  } catch (error) {
    msg(error.message, true);
  }
}
function host() {
  app.innerHTML = `<div class="two"><section class="stack"><div class="card"><span class="eyebrow" style="color:#8a5a08">JOIN CODE</span><div class="code">${state.code}</div><p>On another device connected to this same local, non-guest Wi-Fi network, open the Players address and enter the code.</p><div class="row"><button id="pause" class="${state.paused ? "secondary" : ""}">${state.paused ? "Resume" : "Pause"} game</button><button id="undo" class="danger">Undo latest</button><button id="export">Save file</button><button id="shutdown-host" class="danger">Turn off host</button></div></div><div class="grid">${state.players.map((p) => `<article class="card"><div class="row"><h3>${p.name}</h3>${p.eliminated ? '<span class="badge error">Eliminated</span>' : ""}</div><div class="metric">${money(p.netWorth)}</div><div class="muted">Net worth · Cash ${money(p.cash)} · Notes ${money(p.debt)}</div><p>${p.assets?.length || 0} assets · ${p.auditPassed ? "Audit passed" : "Audit pending"} ${p.winEligible ? "· WIN ELIGIBLE" : ""}</p><button class="edit" data-id="${p.id}">Correct player</button></article>`).join("") || '<div class="card"><h3>Waiting for farmers</h3><p>Players enter the join code from their phones.</p></div>'}</div></section><aside class="card"><h2>Public activity</h2>${feed()}</aside></div>`;
  document.querySelector("#pause").onclick = () =>
    hostAction("/api/host/pause", { paused: !state.paused });
  document.querySelector("#undo").onclick = () =>
    hostAction("/api/host/undo", {});
  document.querySelector("#export").onclick = async () => {
    const x = await api(`/api/host/export?code=${state.code}`);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(x, null, 2)], { type: "application/json" }),
    );
    a.download = `farming-game-${state.code}.json`;
    a.click();
  };
  document.querySelector("#shutdown-host").onclick = turnOffHost;
  document
    .querySelectorAll(".edit")
    .forEach((b) => (b.onclick = () => editPlayer(b.dataset.id)));
}
function editPlayer(pid) {
  const p = state.players.find((x) => x.id === pid);
  app.innerHTML = `<section class="landing card stack"><h2>Correct ${p.name}</h2><p class="warning">Host corrections replace recorded totals. Use only to fix ledger mistakes.</p><form id="correct" class="stack"><label>Name<input name="name" value="${p.name}"></label><label>Cash<input name="cash" type="number" step=".01" value="${p.cash}"></label><label>Bank notes<input name="debt" type="number" step=".01" value="${p.debt}"></label><label><input name="auditPassed" type="checkbox" ${p.auditPassed ? "checked" : ""}> Audit passed</label><label><input name="eliminated" type="checkbox" ${p.eliminated ? "checked" : ""}> Eliminated after bankruptcy</label><div class="row"><button>Save correction</button><button type="button" id="cancel" class="secondary">Cancel</button></div></form></section>`;
  document.querySelector("#cancel").onclick = renderGame;
  document.querySelector("#correct").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    await hostAction("/api/host/player", {
      playerId: pid,
      name: f.get("name"),
      cash: Number(f.get("cash")),
      debt: Number(f.get("debt")),
      auditPassed: f.has("auditPassed"),
      eliminated: f.has("eliminated"),
    });
  };
}
async function hostAction(path, b) {
  try {
    state = await api(path, {
      method: path.endsWith("player") ? "PATCH" : "POST",
      body: JSON.stringify({ code: session.code, ...b }),
    });
    renderGame();
  } catch (e) {
    msg(e.message, true);
  }
}
function player() {
  const me = state.players.find((p) => p.id === session.playerId);
  if (!me) return;
  const isTurn = state.currentPlayerId === me.id;
  const turnItems = isTurn ? state.currentTurnItems || [] : [];
  const cashEffect = (item) =>
    ["income", "harvest", "borrow"].includes(item.kind)
      ? item.amount
      : -item.amount;
  const turnNet = turnItems.reduce(
    (total, item) => total + cashEffect(item),
    0,
  );
  const typeOptions = isTurn
    ? '<option value="">Choose another type</option><option value="interest">Bank-note interest</option><option value="purchase">Purchase asset</option><option value="borrow">Borrow from bank</option><option value="repay">Repay bank note</option><option value="harvest">Harvest proceeds</option>'
    : '<option value="purchase">Buy acres, cows, or equipment</option>';
  const itemLabels = {
    income: "Income",
    expense: "Expense",
    interest: "Bank-note interest",
    purchase: "Purchase payment",
    borrow: "Borrowed",
    repay: "Debt repayment",
    harvest: "Harvest proceeds",
  };
  const descriptionField =
    isTurn && state.currentTurnDescription
      ? `<div class="turn-description turn-board-space"><span class="muted">Board space</span><strong>${state.currentTurnDescription}</strong></div>`
      : isTurn
        ? '<div class="board-space-picker turn-board-space"><span>Board space</span><div class="board-space-buttons"><button type="button" id="choose-month" class="secondary">Month</button><button type="button" id="choose-week" class="secondary" disabled>Week</button></div><input type="hidden" name="note" id="board-space-value"></div>'
        : "";
  const turnSummary = isTurn
    ? `<div class="turn-summary"><div class="turn-summary-head"><h3>This turn</h3><strong class="${turnNet >= 0 ? "positive" : "negative"}">${turnNet >= 0 ? "+" : "−"}${money(Math.abs(turnNet))}</strong></div>${turnItems.length ? turnItems.map((item) => { const effect = cashEffect(item); return `<div class="turn-summary-item" data-id="${item.id}"><span>${itemLabels[item.kind] || item.kind}</span><b class="${effect >= 0 ? "positive" : "negative"}">${effect >= 0 ? "+" : "−"}${money(Math.abs(effect))}</b><button type="button" class="edit-turn-item">Edit</button></div>`; }).join("") : '<p class="muted">No items added yet.</p>'}</div><div class="finish-panel"><span>Review the turn total, then finish.</span><button id="finish" ${state.paused ? "disabled" : ""}>Finish turn</button></div>`
    : '<p class="muted">While waiting, you may only buy additional acres, cows, or equipment.</p>';
  app.innerHTML = `<div class="stack"><section class="card"><span class="eyebrow" style="color:#8a5a08">${state.paused ? "GAME PAUSED" : isTurn ? "YOUR TURN" : "WAITING FOR YOUR TURN"}</span><h2>${me.name}</h2><div class="grid"><div><div class="metric positive">${money(me.cash)}</div><span class="muted">Cash available</span></div><div><div class="metric-line"><div class="metric negative">${money(me.debt)}</div><button type="button" id="open-payoff" class="secondary compact" ${state.paused || me.debt <= 0 ? "disabled" : ""}>Pay off</button></div><span class="muted">Bank notes</span></div><div><div class="metric">${money(me.netWorth)}</div><span class="muted">Net worth</span></div><div><div class="metric">${money(me.assetValue)}</div><span class="muted">Assets</span></div></div></section><div class="two"><section class="card"><h2>${isTurn ? "Add turn item" : "Off-turn purchase"}</h2><form id="tx" class="stack"><label>Type<select name="kind" id="kind">${typeOptions}</select></label><label id="amount-field">Amount<input name="amount" type="number" min=".01" step=".01" inputmode="decimal" required></label>${descriptionField}<div id="extra"></div><button ${state.paused ? "disabled" : ""}>${isTurn ? "Add item to turn" : "Record purchase"}</button></form>${turnSummary}</section><section class="card"><h2>Your assets</h2>${me.assets?.map((a) => `<div class="feed-item"><b>${a.name}</b><div>${a.quantity} × ${money(a.unitValue)} = ${money(a.quantity * a.unitValue)}</div></div>`).join("") || '<p class="muted">No purchased assets recorded yet.</p>'}<h2 style="margin-top:20px">Activity</h2>${feed()}</section></div></div><dialog id="payoff-dialog"><form id="payoff-form" class="stack"><div><span class="eyebrow" style="color:#8a5a08">BANK NOTES</span><h2>Pay down your debt</h2><p class="muted">You owe ${money(me.debt)} and have ${money(me.cash)} cash available.</p></div><label>Payoff amount<input name="amount" type="number" min=".01" max="${me.debt}" step=".01" inputmode="decimal" value="${me.debt}" required></label><div class="row"><button>Record payoff</button><button type="button" id="cancel-payoff" class="secondary">Cancel</button></div></form></dialog>`;
  const payoffDialog = document.querySelector("#payoff-dialog");
  document.querySelector("#open-payoff").onclick = () => payoffDialog.showModal();
  document.querySelector("#cancel-payoff").onclick = () => payoffDialog.close();
  document.querySelector("#payoff-form").onsubmit = async (event) => {
    event.preventDefault();
    try {
      state = await api("/api/payoff", {
        method: "POST",
        body: JSON.stringify({
          code: session.code,
          amount: Number(new FormData(event.target).get("amount")),
        }),
      });
      payoffDialog.close();
      msg("Bank-note payoff recorded");
      renderGame();
    } catch (error) {
      msg(error.message, true);
    }
  };
  if (!isTurn) {
    document.querySelector("#tx").closest("section").remove();
    document.querySelector(".two").style.gridTemplateColumns = "1fr";
    return;
  }
  if (isTurn && !state.currentTurnDescription) {
    const regularMonths = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
      ],
      specialSpaces = [
        "Christmas Vacation",
        "Spring Planting",
        "Independence Day Bash",
        "Harvest Moon",
      ],
      monthButton = document.querySelector("#choose-month"),
      weekButton = document.querySelector("#choose-week"),
      boardSpaceValue = document.querySelector("#board-space-value"),
      picker = document.createElement("dialog");
    let selectedMonth = "";
    picker.className = "board-choice-dialog";
    app.append(picker);
    const showChoices = (title, choices, choose) => {
      picker.innerHTML = `<div class="stack"><div class="row"><h2>${title}</h2><button type="button" class="secondary close-picker">Cancel</button></div><div class="choice-grid">${choices.map((choice) => `<button type="button" data-choice="${choice}">${choice}</button>`).join("")}</div></div>`;
      picker.querySelector(".close-picker").onclick = () => picker.close();
      picker.querySelectorAll("[data-choice]").forEach((button) => {
        button.onclick = () => {
          picker.close();
          choose(button.dataset.choice);
        };
      });
      picker.showModal();
    };
    const chooseWeek = () =>
      showChoices("Choose week", ["1", "2", "3", "4"], (week) => {
        weekButton.textContent = `Week ${week}`;
        boardSpaceValue.value = `${selectedMonth} · Week ${week}`;
      });
    monthButton.onclick = () =>
      showChoices("Choose month or special space", [...regularMonths, ...specialSpaces], (choice) => {
        selectedMonth = choice;
        monthButton.textContent = choice;
        if (specialSpaces.includes(choice)) {
          boardSpaceValue.value = choice;
          weekButton.classList.add("hidden");
        } else {
          boardSpaceValue.value = "";
          weekButton.textContent = "Week";
          weekButton.disabled = false;
          weekButton.classList.remove("hidden");
          chooseWeek();
        }
      });
    weekButton.onclick = chooseWeek;
  }
  const kindSelect = document.querySelector("#kind"),
    extra = document.querySelector("#extra");
  let kind = kindSelect;
  if (isTurn) {
    kindSelect.removeAttribute("name");
    const kindValue = document.createElement("input"),
      quickKinds = document.createElement("div");
    kindValue.type = "hidden";
    kindValue.name = "kind";
    kindValue.value = "income";
    kindValue.id = "kind-value";
    quickKinds.className = "quick-kinds";
    quickKinds.innerHTML = '<span>Type</span><div class="quick-kind-buttons"><button type="button" data-kind="income">Income</button><button type="button" data-kind="expense">Expense</button></div>';
    kindSelect.closest("label").firstChild.textContent = "More options";
    kindSelect.closest("label").before(quickKinds);
    document.querySelector("#tx").append(kindValue);
    kind = kindValue;
  }
  const extras = () =>
    (extra.innerHTML =
      kind.value === "purchase"
        ? `<div class="stack"><label>Asset<select id="asset-preset" name="assetKey" required><option value="">Choose an asset</option>${assetCatalog.map(([key, name, , value, , , , label, packageSize = 1]) => `<option value="${key}">${label || name} — ${money(value * packageSize)}${packageSize > 1 ? ` per quantity (${packageSize} acres)` : " each"}</option>`).join("")}<option value="custom">Other asset</option></select></label><div id="custom-asset" class="stack hidden"><label>Asset name<input name="assetName"></label><label>Category<select name="category">${isTurn ? "<option>land</option><option>grain</option><option>hay</option><option>fruit</option><option>cattle</option><option>equipment</option><option>other</option>" : '<option value="land">Land</option><option value="grain">Grain acres</option><option value="hay">Hay acres</option><option value="fruit">Fruit acres</option><option value="cattle">Cows</option><option value="equipment">Equipment</option>'}</select></label></div><label>Quantity<input name="quantity" type="number" min="1" step="1" value="1"></label><label>Total price<input name="price" type="number" min=".01" step=".01" required></label><label>Down payment<input name="downPayment" type="number" min=".01" step=".01" required></label></div>`
        : kind.value === "interest"
          ? `<div class="stack"><label>Interest percentage<input name="percentage" type="number" min=".01" step=".01" inputmode="decimal" required></label><div class="turn-description"><span class="muted">Applied to your ${money(me.debt)} bank note</span><strong id="interest-preview">Enter a percentage</strong></div></div>`
          : "");
  const wireAssetPreset = () => {
    const preset = document.querySelector("#asset-preset");
    if (!preset) return;
    const form = document.querySelector("#tx"),
      quantity = form.elements.quantity,
      price = form.elements.price,
      downPayment = form.elements.downPayment,
      customFields = document.querySelector("#custom-asset");
    const updatePrice = () => {
      const asset = assetCatalog.find(([key]) => key === preset.value);
      if (asset) {
        if (asset[4]) quantity.value = asset[4];
        quantity.readOnly = Boolean(asset[4]);
        price.value =
          asset[3] * (asset[8] || 1) * Number(quantity.value || 1);
        downPayment.value = asset[6]
          ? price.value
          : Math.ceil(Number(price.value) * 0.2);
        downPayment.readOnly = Boolean(asset[6]);
      }
    };
    preset.onchange = () => {
      const asset = assetCatalog.find(([key]) => key === preset.value);
      const custom = preset.value === "custom";
      customFields.classList.toggle("hidden", !custom);
      form.elements.assetName.required = custom;
      price.readOnly = Boolean(asset);
      if (!asset) {
        quantity.readOnly = false;
        downPayment.readOnly = false;
        return;
      }
      form.elements.assetName.value = asset[1];
      form.elements.category.value = asset[2];
      updatePrice();
    };
    quantity.oninput = updatePrice;
  };
  const configureKind = () => {
    extras();
    const calculated = kind.value === "purchase" || kind.value === "interest",
      amount = document.querySelector("#amount-field"),
      amountInput = amount.querySelector("input");
    amount.classList.toggle("hidden", calculated);
    amountInput.disabled = calculated;
    amountInput.required = !calculated;
    document
      .querySelector(".turn-board-space")
      ?.classList.toggle("hidden", kind.value === "purchase");
    wireAssetPreset();
    const percentage = document.querySelector('input[name="percentage"]');
    if (percentage)
      percentage.oninput = () => {
        const due = Math.round(me.debt * Number(percentage.value || 0)) / 100;
        document.querySelector("#interest-preview").textContent = percentage.value
          ? `${percentage.value}% interest expense: ${money(due)}`
          : "Enter a percentage";
      };
    if (isTurn)
      document.querySelectorAll(".quick-kind-buttons button").forEach((button) =>
        button.classList.toggle("selected", button.dataset.kind === kind.value),
      );
  };
  if (isTurn) {
    document.querySelectorAll(".quick-kind-buttons button").forEach((button) => {
      button.onclick = () => {
        kind.value = button.dataset.kind;
        kindSelect.value = "";
        configureKind();
      };
    });
    kindSelect.onchange = () => {
      if (!kindSelect.value) return;
      kind.value = kindSelect.value;
      configureKind();
    };
  } else kind.onchange = configureKind;
  configureKind();
  document.querySelector("#tx").onsubmit = submitTx;
  document.querySelectorAll(".edit-turn-item").forEach((button) => {
    button.onclick = () => {
      const row = button.closest(".turn-summary-item"),
        item = turnItems.find((candidate) => candidate.id === row.dataset.id);
      const editTypes = [
        ["income", "Income"],
        ["expense", "Expense"],
        ["interest", "Bank-note interest"],
        ["borrow", "Borrow"],
        ["repay", "Repay debt"],
        ["harvest", "Harvest proceeds"],
      ];
      row.innerHTML = `<form class="edit-turn-form">${item.kind === "purchase" ? '<input type="hidden" name="kind" value="purchase"><div><span class="muted">Type</span><strong>Purchase payment</strong></div>' : `<label>Type<select name="kind">${editTypes.map(([value, label]) => `<option value="${value}" ${item.kind === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>`}<label class="edit-amount">Amount<input name="amount" type="number" min=".01" step=".01" inputmode="decimal" value="${item.amount}" required></label><label class="edit-percentage hidden">Interest percentage<input name="percentage" type="number" min=".01" step=".01" inputmode="decimal" value="${item.percentage || ""}"></label><div class="row"><button>Save</button><button type="button" class="secondary cancel-edit">Cancel</button></div></form>`;
      const editForm = row.querySelector("form"),
        editKind = editForm.elements.kind;
      const configureEdit = () => {
        const interest = editKind.value === "interest";
        editForm.querySelector(".edit-amount").classList.toggle("hidden", interest);
        editForm.querySelector(".edit-percentage").classList.toggle("hidden", !interest);
        editForm.elements.amount.required = !interest;
        editForm.elements.percentage.required = interest;
      };
      if (editKind.tagName === "SELECT") editKind.onchange = configureEdit;
      configureEdit();
      row.querySelector(".cancel-edit").onclick = renderGame;
      row.querySelector("form").onsubmit = async (event) => {
        event.preventDefault();
        try {
          state = await api("/api/turn/item", {
            method: "PATCH",
            body: JSON.stringify({
              code: session.code,
              transactionId: item.id,
              kind: new FormData(event.target).get("kind"),
              amount: Number(new FormData(event.target).get("amount")),
              percentage: Number(new FormData(event.target).get("percentage")),
            }),
          });
          msg("Turn item updated");
          renderGame();
        } catch (error) {
          msg(error.message, true);
        }
      };
    };
  });
  if (isTurn)
    document.querySelector("#finish").onclick = async () => {
      try {
        state = await api("/api/turn/finish", {
          method: "POST",
          body: JSON.stringify({ code: session.code }),
        });
        msg("Turn finished");
        renderGame();
      } catch (e) {
        msg(e.message, true);
      }
    };
}
async function submitTx(e) {
  e.preventDefault();
  const f = new FormData(e.target),
    kind = f.get("kind"),
    meta = {};
  if (
    state.currentPlayerId === session.playerId &&
    kind !== "purchase" &&
    !state.currentTurnDescription &&
    !f.get("note")
  ) {
    msg("Choose the month and week for this turn.", true);
    return;
  }
  if (kind === "purchase")
    Object.assign(meta, {
      name: f.get("assetName"),
      assetKey: f.get("assetKey"),
      category: f.get("category"),
      price: Number(f.get("price")),
      downPayment: Number(f.get("downPayment")),
      quantity:
        Number(f.get("quantity")) *
        (assetCatalog.find(([key]) => key === f.get("assetKey"))?.[8] || 1),
    });
  if (kind === "interest") meta.percentage = Number(f.get("percentage"));
  try {
    const x = await api("/api/transactions", {
      method: "POST",
      body: JSON.stringify({
        code: session.code,
        kind,
        amount:
          kind === "purchase"
            ? Number(meta.downPayment)
            : kind === "interest"
              ? Math.round(state.players.find((p) => p.id === session.playerId).debt * Number(meta.percentage)) / 100
            : Number(f.get("amount")),
        note:
          kind === "purchase"
            ? ""
            : f.get("note") || state.currentTurnDescription,
        meta,
      }),
    });
    state = x.state;
    msg("Transaction recorded");
    renderGame();
  } catch (e) {
    msg(e.message, true);
  }
}
function addDashboard() {
  const code = document.querySelector(".code");
  if (!code) return;
  const card = code.closest(".card"),
    currentIndex = state.players.findIndex(
      (player) => player.id === state.currentPlayerId,
    ),
    players =
      currentIndex > 0
        ? [
            ...state.players.slice(currentIndex),
            ...state.players.slice(0, currentIndex),
          ]
        : state.players,
    current = players[0],
    netWorthGoal = state.netWorthGoal || 250000,
    maxMetric = Math.max(
      1,
      ...players.flatMap((p) => [p.cash || 0, p.assetValue || 0, p.debt || 0]),
    );
  app.classList.add("game-main");
  card.closest(".two").classList.add("game-layout");
  card.closest("section").classList.add("dashboard-column");
  card.closest(".two").querySelector("aside").classList.add("activity-panel");
  card.nextElementSibling?.remove();
  const playerRows = players
    .map(
      (p, i) => `<article class="player-finance-row ${state.currentPlayerId === p.id ? "active-turn" : ""}">
        <div class="player-identity">
          <span class="muted">${i + 1}. PLAYING ORDER</span>
          <h3>${p.name}</h3>
          ${state.currentPlayerId === p.id ? '<span class="turn-badge">CURRENT TURN</span>' : ""}
          <div class="order-buttons" aria-label="Change ${p.name} playing order">
            <button class="move secondary" data-id="${p.id}" data-direction="up" ${i <= 1 ? "disabled" : ""} aria-label="Move ${p.name} earlier">↑</button>
            <button class="move secondary" data-id="${p.id}" data-direction="down" ${i === 0 || i === players.length - 1 ? "disabled" : ""} aria-label="Move ${p.name} later">↓</button>
          </div>
        </div>
        <div class="finance-totals">
          <div><span class="finance-label">CASH AVAILABLE</span><strong class="cash-total">${money(p.cash)}</strong></div>
          <div><span class="finance-label">BANK NOTES</span><strong class="debt-total">${money(p.debt)}</strong></div>
          <div><span class="finance-label">NET WORTH</span><strong>${money(p.netWorth)}</strong></div>
        </div>
        <div class="finance-graphs">
          <div class="player-progress"><div class="progress-track" role="progressbar" aria-label="${p.name} net worth progress" aria-valuenow="${p.netWorth}" aria-valuemin="0" aria-valuemax="${netWorthGoal}"><div class="progress-fill" style="width:${Math.max(0, Math.min(100, (p.netWorth / netWorthGoal) * 100))}%"></div></div><span>${money(p.netWorth)} / ${money(netWorthGoal)}</span></div>
          <div class="bar-group">
            <div class="metric-bar"><span>Cash</span><div class="metric-track"><div class="metric-fill" style="width:${((p.cash || 0) / maxMetric) * 100}%"></div></div><span>${money(p.cash)}</span></div>
            <div class="metric-bar"><span>Assets</span><div class="metric-track"><div class="metric-fill" style="width:${(p.assetValue / maxMetric) * 100}%"></div></div><span>${money(p.assetValue)}</span></div>
            <div class="metric-bar"><span>Debt</span><div class="metric-track" role="progressbar" aria-label="${p.name} debt against the $50,000 limit" aria-valuenow="${p.debt || 0}" aria-valuemin="0" aria-valuemax="50000"><div class="metric-fill debt" style="width:${Math.max(0, Math.min(100, ((p.debt || 0) / 50000) * 100))}%"></div></div><span>${money(p.debt)}</span></div>
          </div>
        </div>
        <div class="player-actions"><span>${p.assets?.length || 0} assets<br>${p.auditPassed ? "Audit passed" : "Audit pending"}${p.winEligible ? "<br>WIN ELIGIBLE" : ""}</span><button class="edit" data-id="${p.id}">Correct player</button></div>
      </article>`,
    )
    .join("");
  card.innerHTML = `<div class="dashboard-head"><div><span class="eyebrow" style="color:#8a5a08">GAME IN PROGRESS · PLAYING ORDER</span><h2>Player finances</h2></div><div class="dashboard-actions"><button id="pause">${state.paused ? "Resume" : "Pause"}</button><button id="undo" class="danger">Undo latest</button><button id="export">Save file</button><button id="shutdown-host" class="danger">Turn off host</button></div></div><div class="turn-banner"><span>Current turn</span><strong>${current?.name || "No active player"}</strong><button id="next-turn">Next player</button></div><h3>Net-worth goal: ${money(netWorthGoal)}</h3><div class="player-finance-list">${playerRows}</div>`;
  card.querySelectorAll(".progress-fill").forEach((bar, index) =>
    bar.classList.toggle("goal-reached", players[index].netWorth >= netWorthGoal),
  );
  document.querySelector("#pause").onclick = () =>
    hostAction("/api/host/pause", { paused: !state.paused });
  document.querySelector("#undo").onclick = () =>
    hostAction("/api/host/undo", {});
  document.querySelector("#next-turn").onclick = () =>
    hostAction("/api/host/turn", {});
  document
    .querySelectorAll(".edit")
    .forEach((button) =>
      (button.onclick = () => editPlayer(button.dataset.id)),
    );
  document.querySelectorAll(".move").forEach(
    (button) =>
      (button.onclick = () =>
        hostAction("/api/host/order", {
          playerId: button.dataset.id,
          direction: button.dataset.direction,
        })),
  );
  document.querySelector("#export").onclick = async () => {
    const x = await api(`/api/host/export?code=${state.code}`);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(x, null, 2)], { type: "application/json" }),
    );
    a.download = `farming-game-${state.code}.json`;
    a.click();
  };
  document.querySelector("#shutdown-host").onclick = turnOffHost;
}
function addQr() {
  const code = document.querySelector(".code");
  if (!code || document.querySelector(".join-qr")) return;
  const card = code.closest(".card"),
    text = code.nextElementSibling,
    box = document.createElement("div");
  box.className = "join-box";
  box.innerHTML =
    '<div class="join-qr" role="img" aria-label="QR code to open the Farming Game on a phone"></div><div class="join-details"><span class="eyebrow" style="color:#8a5a08">SCAN TO JOIN OR USE CODE</span></div>';
  box.querySelector(".join-details").append(code, text);
  card.prepend(box);
  fetch("/join-qr.svg")
    .then((r) => r.text())
    .then((svg) => {
      const qr = box.querySelector(".join-qr");
      qr.innerHTML = svg;
      qr.querySelector("svg").setAttribute("width", "100%");
      qr.querySelector("svg").setAttribute("height", "100%");
    });
}
function renderGame() {
  if (!state) return load();
  renderedRevision = state.revision;
  if (session.role === "host") {
    host();
    state.players.length ? addDashboard() : addQr();
  } else player();
}
function render() {
  clearInterval(poll);
  if (!session) return landing();
  reset.classList.remove("hidden");
  load();
  poll = setInterval(load, 3000);
}
render();
