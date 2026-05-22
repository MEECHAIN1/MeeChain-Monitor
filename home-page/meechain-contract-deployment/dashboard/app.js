const REFRESH_INTERVAL = 10000;

function fmt(n) { return Number(n).toLocaleString(); }
function shortHash(h) { if (!h) return "—"; return h.slice(0, 8) + "..." + h.slice(-6); }
function timeAgo(timestamp) {
  const diff = Math.floor(Date.now() / 1000) - timestamp;
  if (diff < 5) return "just now";
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}
function setStatus(online) {
  const dot = document.getElementById("statusDot");
  dot.className = "status-dot " + (online ? "online" : "offline");
}
function showToast(msg, isError = false) {
  const c = document.getElementById("toastContainer");
  const t = document.createElement("div");
  t.className = "toast" + (isError ? " toast-error" : "");
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 5000);
}

// ─── Network Stats ─────────────────────────────────────────────────────────
async function fetchNetwork() {
  try {
    const res = await fetch("/api/network");
    const d = await res.json();
    if (d.error) throw new Error(d.error);
    document.getElementById("blockNumber").textContent = fmt(d.blockNumber);
    document.getElementById("peerCount").textContent = d.peerCount !== null ? d.peerCount : "N/A";
    document.getElementById("gasPrice").innerHTML = d.gasPrice
      ? `${parseFloat(d.gasPrice).toFixed(2)} <span class="unit">Gwei</span>` : "N/A";
    document.getElementById("rpcUrl").textContent = d.rpc;
    setStatus(true);
    document.getElementById("lastUpdate").textContent = "อัปเดต: " + new Date().toLocaleTimeString("th-TH");
  } catch (err) { setStatus(false); }
}

// ─── Token Supply ──────────────────────────────────────────────────────────
async function fetchSupply() {
  try {
    const res = await fetch("/api/totalSupply");
    const d = await res.json();
    if (d.error) { document.getElementById("tokenSupply").textContent = "ไม่ตั้งค่า"; return; }
    document.getElementById("tokenSupply").textContent = fmt(parseFloat(d.supply).toFixed(0));
    document.getElementById("tokenSymbol").textContent = d.symbol;
  } catch (_) { document.getElementById("tokenSupply").textContent = "Error"; }
}

// ─── Recent Blocks ─────────────────────────────────────────────────────────
async function fetchBlocks() {
  try {
    const res = await fetch("/api/blocks?count=8");
    const d = await res.json();
    if (d.error) throw new Error(d.error);
    const tbody = document.getElementById("blocksBody");
    if (!d.blocks || !d.blocks.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="loading-row">ไม่พบข้อมูล</td></tr>'; return;
    }
    tbody.innerHTML = d.blocks.map(b => `
      <tr class="block-row" onclick="viewBlock(${b.number})">
        <td><span class="hash-link">#${fmt(b.number)}</span></td>
        <td>${b.txCount}</td>
        <td>${fmt(b.gasUsed)}</td>
        <td class="mono">${shortHash(b.miner)}</td>
        <td>${timeAgo(b.timestamp)}</td>
      </tr>`).join("");
  } catch (err) {
    document.getElementById("blocksBody").innerHTML =
      `<tr><td colspan="5" class="loading-row error-row">❌ ${err.message}</td></tr>`;
  }
}

// ─── Game Reward Pool ──────────────────────────────────────────────────────
async function fetchGamePool() {
  try {
    const res = await fetch("/api/game/pool");
    const d = await res.json();

    if (!d.configured) {
      document.getElementById("poolBalance").textContent = "ยังไม่ deploy";
      document.getElementById("dailyClaimAmt").textContent = "—";
      document.getElementById("coinRewardAmt").textContent = "—";
      document.getElementById("maxDailyAmt").textContent = "—";
      document.getElementById("claimBtn").disabled = true;
      document.getElementById("claimBtn").textContent = "⚙️ Deploy ก่อน";
      return;
    }

    document.getElementById("poolBalance").textContent = fmt(parseFloat(d.poolBalance).toFixed(0));
    document.getElementById("dailyClaimAmt").textContent = d.rewards.dailyClaim;
    document.getElementById("coinRewardAmt").textContent = d.rewards.perCoin;
    document.getElementById("maxDailyAmt").textContent = d.rewards.maxPerDay;
    document.getElementById("rate-coin").textContent = d.rewards.perCoin + " MEE";
    document.getElementById("rate-stage").textContent = d.rewards.stageClear + " MEE";
    document.getElementById("rate-chest").textContent = d.rewards.chestOpen + " MEE";
  } catch (_) {
    document.getElementById("poolBalance").textContent = "Error";
  }
}

// ─── Player Lookup ─────────────────────────────────────────────────────────
async function lookupPlayer() {
  const addr = document.getElementById("playerAddr").value.trim();
  const out = document.getElementById("playerResult");
  if (!addr) return;
  out.innerHTML = '<div class="loading-row">⏳ ค้นหา...</div>';
  try {
    const [playerRes, balRes] = await Promise.all([
      fetch(`/api/game/player/${addr}`),
      fetch(`/api/balance/${addr}`)
    ]);
    const player = await playerRes.json();
    const bal = await balRes.json();

    if (player.configured === false) {
      out.innerHTML = '<div class="error-row">GameReward contract ยังไม่ deploy</div>'; return;
    }

    const cooldownText = player.canClaim
      ? '<span class="badge-status success">✅ Claim ได้เลย</span>'
      : `<span class="badge-status pending">⏰ อีก ${Math.floor(player.claimCooldownSecs/3600)}h ${Math.floor((player.claimCooldownSecs%3600)/60)}m</span>`;

    out.innerHTML = `
      <div class="result-card">
        <div class="result-title">👛 Player Stats</div>
        <div class="result-row"><span>Address</span><span class="mono">${shortHash(addr)}</span></div>
        <div class="result-row"><span>MEE Balance</span><span>${parseFloat(bal.meeBalance||0).toFixed(4)} MEE</span></div>
        <div class="result-row"><span>Native Balance</span><span>${parseFloat(bal.balance||0).toFixed(4)} MEE</span></div>
        <div class="result-row"><span>รวมได้ทั้งหมด</span><span>${parseFloat(player.totalEarned).toFixed(2)} MEE</span></div>
        <div class="result-row"><span>ได้วันนี้</span><span>${parseFloat(player.dailyEarned).toFixed(2)} MEE</span></div>
        <div class="result-row"><span>Activity Score</span><span>${fmt(player.activityScore)}</span></div>
        <div class="result-row"><span>Daily Claim</span><span>${cooldownText}</span></div>
      </div>`;

    // ใส่ address ใน claim box อัตโนมัติ
    updateClaimUI(addr, player);
  } catch (err) {
    out.innerHTML = `<div class="error-row">❌ ${err.message}</div>`;
  }
}

// ─── Claim UI ──────────────────────────────────────────────────────────────
let currentClaimAddress = null;

function updateClaimUI(address, playerData) {
  currentClaimAddress = address;
  const btn = document.getElementById("claimBtn");
  const status = document.getElementById("claimStatus");

  if (!playerData || playerData.configured === false) {
    btn.disabled = true;
    btn.textContent = "⚙️ Deploy ก่อน";
    return;
  }

  if (playerData.canClaim) {
    btn.disabled = false;
    btn.textContent = "🎁 Claim MEE (" + document.getElementById("dailyClaimAmt").textContent + " MEE)";
    if (status) status.textContent = `สะสมวันนี้: ${parseFloat(playerData.dailyEarned).toFixed(2)} MEE`;
  } else {
    const h = Math.floor(playerData.claimCooldownSecs / 3600);
    const m = Math.floor((playerData.claimCooldownSecs % 3600) / 60);
    btn.disabled = true;
    btn.textContent = `⏰ อีก ${h}ชม ${m}นาที`;
    if (status) status.textContent = `รวมได้: ${parseFloat(playerData.totalEarned).toFixed(2)} MEE | Score: ${fmt(playerData.activityScore)}`;
  }
}

async function handleClaim() {
  if (!currentClaimAddress) {
    showToast("กรอก address ก่อนแล้วกด ค้นหา", true); return;
  }
  const btn = document.getElementById("claimBtn");
  btn.disabled = true;
  btn.textContent = "⏳ กำลังส่ง Tx...";

  try {
    const res = await fetch("/api/game/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: currentClaimAddress }),
    });
    const d = await res.json();
    if (d.success) {
      showToast(`✅ รับ ${d.amount} MEE สำเร็จ! TX: ${d.tx?.slice(0, 12)}...`);
      setTimeout(() => lookupPlayer(), 3000);
      fetchGamePool();
    } else {
      showToast(d.error || "Claim ไม่สำเร็จ", true);
      btn.disabled = false;
      btn.textContent = "🎁 Claim MEE";
    }
  } catch (err) {
    showToast("Error: " + err.message, true);
    btn.disabled = false;
    btn.textContent = "🎁 Claim MEE";
  }
}

// ─── Block / Tx / Address Search ──────────────────────────────────────────
async function handleSearch() {
  const q = document.getElementById("searchInput").value.trim();
  const out = document.getElementById("searchResult");
  if (!q) return;
  out.innerHTML = '<div class="loading-row">⏳ กำลังค้นหา...</div>';
  try {
    if (/^\d+$/.test(q)) { await viewBlock(parseInt(q), out); return; }
    if (q.startsWith("0x") && q.length === 66) { await viewTx(q, out); return; }
    if (q.startsWith("0x") && q.length === 42) { await viewAddress(q, out); return; }
    out.innerHTML = '<div class="error-row">❓ ใส่ Block number, Tx hash (66 chars), หรือ Address (42 chars)</div>';
  } catch (err) { out.innerHTML = `<div class="error-row">❌ ${err.message}</div>`; }
}

async function viewBlock(num, out) {
  out = out || document.getElementById("searchResult");
  const res = await fetch(`/api/block/${num}`);
  const b = await res.json();
  if (b.error) { out.innerHTML = `<div class="error-row">❌ ${b.error}</div>`; return; }
  out.innerHTML = `
    <div class="result-card">
      <div class="result-title">⬛ Block #${fmt(b.number)}</div>
      <div class="result-row"><span>Hash</span><span class="mono">${shortHash(b.hash)}</span></div>
      <div class="result-row"><span>Miner</span><span class="mono">${shortHash(b.miner)}</span></div>
      <div class="result-row"><span>Gas Used</span><span>${fmt(b.gasUsed)}</span></div>
      <div class="result-row"><span>Txs</span><span>${b.transactions.length}</span></div>
      <div class="result-row"><span>Time</span><span>${new Date(b.timestamp * 1000).toLocaleString("th-TH")}</span></div>
      ${b.transactions.length > 0 ? `
        <div class="tx-list-title">Transactions</div>
        ${b.transactions.map(tx => `
          <div class="tx-row" onclick="lookupTx('${tx.hash}')">
            <span class="mono">${shortHash(tx.hash)}</span>
            <span>${tx.value} MEE</span>
          </div>`).join("")}` : ""}
    </div>`;
}

async function viewTx(hash, out) {
  out = out || document.getElementById("searchResult");
  const res = await fetch(`/api/tx/${hash}`);
  const tx = await res.json();
  if (tx.error) { out.innerHTML = `<div class="error-row">❌ ${tx.error}</div>`; return; }
  out.innerHTML = `
    <div class="result-card">
      <div class="result-title">📋 Transaction</div>
      <div class="result-row"><span>Hash</span><span class="mono">${shortHash(tx.hash)}</span></div>
      <div class="result-row"><span>Status</span><span class="badge-status ${tx.status}">${tx.status}</span></div>
      <div class="result-row"><span>Block</span><span>#${fmt(tx.blockNumber)}</span></div>
      <div class="result-row"><span>From</span><span class="mono">${shortHash(tx.from)}</span></div>
      <div class="result-row"><span>To</span><span class="mono">${shortHash(tx.to)}</span></div>
      <div class="result-row"><span>Value</span><span>${tx.value} MEE</span></div>
      <div class="result-row"><span>Gas Used</span><span>${fmt(tx.gasUsed)}</span></div>
    </div>`;
}

async function viewAddress(addr, out) {
  out = out || document.getElementById("searchResult");
  const [balRes, playerRes] = await Promise.all([
    fetch(`/api/balance/${addr}`),
    fetch(`/api/game/player/${addr}`)
  ]);
  const bal = await balRes.json();
  const player = await playerRes.json();
  if (bal.error) { out.innerHTML = `<div class="error-row">❌ ${bal.error}</div>`; return; }

  const rewardSection = player.configured !== false ? `
    <div class="result-row"><span>MEE Earned (game)</span><span>${parseFloat(player.totalEarned||0).toFixed(2)} MEE</span></div>
    <div class="result-row"><span>Activity Score</span><span>${fmt(player.activityScore||0)}</span></div>` : "";

  out.innerHTML = `
    <div class="result-card">
      <div class="result-title">👛 Account</div>
      <div class="result-row"><span>Address</span><span class="mono">${shortHash(addr)}</span></div>
      <div class="result-row"><span>MEE Balance</span><span>${parseFloat(bal.meeBalance||0).toFixed(4)} MEE</span></div>
      <div class="result-row"><span>Native</span><span>${parseFloat(bal.balance||0).toFixed(6)} MEE</span></div>
      <div class="result-row"><span>Tx Count</span><span>${bal.txCount ?? "N/A"}</span></div>
      ${rewardSection}
    </div>`;
}

function lookupTx(hash) {
  document.getElementById("searchInput").value = hash;
  handleSearch();
}

// ─── Fetch All ─────────────────────────────────────────────────────────────
async function fetchAll() {
  const btn = document.getElementById("refreshBtn");
  btn.disabled = true;
  await Promise.all([fetchNetwork(), fetchBlocks(), fetchSupply(), fetchGamePool()]);
  btn.disabled = false;
}

// ─── Init ──────────────────────────────────────────────────────────────────
fetchAll();
setInterval(fetchAll, REFRESH_INTERVAL);

document.getElementById("searchInput").addEventListener("keydown", e => {
  if (e.key === "Enter") handleSearch();
});
document.getElementById("playerAddr").addEventListener("keydown", e => {
  if (e.key === "Enter") lookupPlayer();
});
