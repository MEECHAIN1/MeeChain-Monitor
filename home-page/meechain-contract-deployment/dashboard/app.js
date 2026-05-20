async function fetchTotalSupply() {
  const btn = document.getElementById("checkSupplyBtn");
  btn.disabled = true;
  btn.textContent = "⏳ กำลังโหลด...";

  try {
    const res = await fetch("/api/totalSupply");
    const data = await res.json();

    if (data.error) throw new Error(data.error);

    document.getElementById("supplyValue").textContent = Number(data.supply).toLocaleString();
    document.getElementById("supplySymbol").textContent = data.symbol;

    unlockBadge("badge-bronze");
    setTimeout(() => unlockBadge("badge-silver"), 300);
    setTimeout(() => unlockBadge("badge-gold"), 600);
    setTimeout(() => unlockBadge("badge-legend"), 900);

    showToast(`Total Supply: ${Number(data.supply).toLocaleString()} ${data.symbol}`);
  } catch (err) {
    showToast(`❌ Error: ${err.message}`, true);
    console.error(err);
  } finally {
    btn.disabled = false;
    btn.textContent = "🔍 ตรวจสอบ Total Supply";
  }
}

function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.className = `toast${isError ? " toast-error" : ""}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

function unlockBadge(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("unlocked");
}

document.getElementById("checkSupplyBtn").addEventListener("click", fetchTotalSupply);
