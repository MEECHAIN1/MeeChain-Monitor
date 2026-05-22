const REFRESH_INTERVAL = 10000; // 10 วินาที

function fmt(n) {
  return Number(n).toLocaleString();
}

function shortHash(h) {
  if (!h) return "—";
  return h.slice(0, 8) + "..." + h.slice(-6);
}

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
  dot.title = online ? "Online" : "Offline";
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
      ? `${parseFloat(d.gasPrice).toFixed(2)} <span class="unit">Gwei</span>`
      : "N/A";
    document.getElementById("rpcUrl").textContent = d.rpc;
    setStatus(true);
    document.getElementById("lastUpdate").textContent = "อัปเดต: " + new Date().toLocaleTimeString("th-TH");
  } catch (err) {
    setStatus(false);
    console.warn("Network fetch failed:", err.message);
  }
}

// ─── Token Supply ──────────────────────────────────────────────────────────
async function fetchSupply() {
  try {
    const res = await fetch("/api/totalSupply");
    const d = await res.json();
    if (d.error) {
      document.getElementById("tokenSupply").textContent = "ไม่ตั้งค่า";
      return;
    }
    document.getElementById("tokenSupply").textContent = fmt(parseFloat(d.supply).toFixed(0));
    document.getElementById("tokenSymbol").textContent = d.symbol;
  } catch (err) {
    document.getElementById("tokenSupply").textContent = "Error";
  }
}

// ─── Recent Blocks ─────────────────────────────────────────────────────────
async function fetchBlocks() {
  try {
    const res = await fetch("/api/blocks?count=8");
    const d = await res.json();
    if (d.error) throw new Error(d.error);

    const tbody = document.getElementById("blocksBody");
    if (!d.blocks || d.blocks.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="loading-row">ไม่พบข้อมูล</td></tr>';
      return;
    }

    tbody.innerHTML = d.blocks.map(b => `
      <tr class="block-row" onclick="viewBlock(${b.number})">
        <td><span class="hash-link">#${fmt(b.number)}</span></td>
        <td>${b.txCount}</td>
        <td>${fmt(b.gasUsed)}</td>
        <td class="mono">${shortHash(b.miner)}</td>
        <td>${timeAgo(b.timestamp)}</td>
      </tr>
    `).join("");
  } catch (err) {
    document.getElementById("blocksBody").innerHTML =
      `<tr><td colspan="5" class="loading-row error-row">❌ ${err.message}</td></tr>`;
  }
}

// ─── Search ────────────────────────────────────────────────────────────────
async function handleSearch() {
  const q = document.getElementById("searchInput").value.trim();
  const out = document.getElementById("searchResult");
  if (!q) return;

  out.innerHTML = '<div class="loading-row">⏳ กำลังค้นหา...</div>';

  try {
    // Block number
    if (/^\d+$/.test(q)) {
      await viewBlock(parseInt(q), out);
      return;
    }
    // Tx hash (66 chars)
    if (q.startsWith("0x") && q.length === 66) {
      await viewTx(q, out);
      return;
    }
    // Address (42 chars)
    if (q.startsWith("0x") && q.length === 42) {
      await viewAddress(q, out);
      return;
    }
    out.innerHTML = '<div class="error-row">❓ รูปแบบไม่ถูกต้อง (ใส่ Block number, Tx hash, หรือ Address)</div>';
  } catch (err) {
    out.innerHTML = `<div class="error-row">❌ ${err.message}</div>`;
  }
}

async function viewBlock(num, out) {
  out = out || document.getElementById("searchResult");
  try {
    const res = await fetch(`/api/block/${num}`);
    const b = await res.json();
    if (b.error) { out.innerHTML = `<div class="error-row">❌ ${b.error}</div>`; return; }

    out.innerHTML = `
      <div class="result-card">
        <div class="result-title">⬛ Block #${fmt(b.number)}</div>
        <div class="result-row"><span>Hash</span><span class="mono">${shortHash(b.hash)}</span></div>
        <div class="result-row"><span>Miner</span><span class="mono">${shortHash(b.miner)}</span></div>
        <div class="result-row"><span>Gas Used</span><span>${fmt(b.gasUsed)}</span></div>
        <div class="result-row"><span>Gas Limit</span><span>${fmt(b.gasLimit)}</span></div>
        <div class="result-row"><span>Txs</span><span>${b.transactions.length}</span></div>
        <div class="result-row"><span>Time</span><span>${new Date(b.timestamp * 1000).toLocaleString("th-TH")}</span></div>
        ${b.transactions.length > 0 ? `
          <div class="tx-list-title">Transactions (แสดงสูงสุด 20)</div>
          ${b.transactions.map(tx => `
            <div class="tx-row" onclick="lookupTx('${tx.hash}')">
              <span class="mono">${shortHash(tx.hash)}</span>
              <span>${tx.value} MEE</span>
            </div>
          `).join("")}
        ` : ""}
      </div>`;
  } catch (err) {
    out.innerHTML = `<div class="error-row">❌ ${err.message}</div>`;
  }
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
  const res = await fetch(`/api/balance/${addr}`);
  const d = await res.json();
  if (d.error) { out.innerHTML = `<div class="error-row">❌ ${d.error}</div>`; return; }

  out.innerHTML = `
    <div class="result-card">
      <div class="result-title">👛 Account</div>
      <div class="result-row"><span>Address</span><span class="mono">${shortHash(d.address)}</span></div>
      <div class="result-row"><span>Balance</span><span>${parseFloat(d.balance).toFixed(6)} MEE</span></div>
      <div class="result-row"><span>Tx Count</span><span>${d.txCount !== null ? d.txCount : "N/A"}</span></div>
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
  await Promise.all([fetchNetwork(), fetchBlocks(), fetchSupply()]);
  btn.disabled = false;
}

// ─── Init ──────────────────────────────────────────────────────────────────
fetchAll();
setInterval(fetchAll, REFRESH_INTERVAL);

document.getElementById("searchInput").addEventListener("keydown", e => {
  if (e.key === "Enter") handleSearch();
});
