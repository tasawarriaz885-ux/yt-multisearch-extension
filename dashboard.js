const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const keywordsEl = document.getElementById("keywords");
const delayEl = document.getElementById("delay");
const statusLine = document.getElementById("statusLine");
const logList = document.getElementById("logList");
const progressBadge = document.getElementById("progressBadge");
const emptyMsg = document.getElementById("emptyMsg");

function renderState(queueState) {
  if (!queueState || !queueState.keywords || queueState.keywords.length === 0) {
    progressBadge.textContent = "0 / 0";
    logList.innerHTML = "";
    emptyMsg.style.display = "block";
    startBtn.disabled = false;
    statusLine.textContent = "";
    return;
  }

  emptyMsg.style.display = "none";
  progressBadge.textContent = `${queueState.index} / ${queueState.keywords.length}`;

  logList.innerHTML = "";
  queueState.log.forEach(entry => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="kw">✅ ${entry.keyword}</span><span class="time">${entry.time}</span>`;
    logList.appendChild(li);
  });

  if (queueState.running && queueState.index < queueState.keywords.length) {
    const next = queueState.keywords[queueState.index];
    const li = document.createElement("li");
    li.innerHTML = `<span class="kw pending">⏳ ${next} (agla, ${queueState.delayMinutes} min baad)</span>`;
    logList.appendChild(li);
  }

  startBtn.disabled = !!queueState.running;
  statusLine.textContent = queueState.running
    ? "Queue chal rahi hai... aap ye page band bhi kar sakte ho, background mein chalti rahegi."
    : (queueState.index >= queueState.keywords.length && queueState.keywords.length > 0
        ? "Sab tabs khul chuke hain. ✅"
        : "Queue rok di gayi hai.");
}

async function refresh() {
  const { queueState } = await chrome.storage.local.get("queueState");
  renderState(queueState);
}

startBtn.addEventListener("click", () => {
  const keywords = keywordsEl.value
    .split("\n")
    .map(k => k.trim())
    .filter(k => k.length > 0);

  const delayMinutes = parseFloat(delayEl.value) || 1;

  if (keywords.length === 0) {
    statusLine.style.color = "#ff5555";
    statusLine.textContent = "Pehle kam az kam ek keyword likho.";
    return;
  }

  statusLine.style.color = "#4caf50";
  chrome.runtime.sendMessage({ action: "start", keywords, delayMinutes }, () => {
    refresh();
  });
});

stopBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ action: "stop" }, () => {
    refresh();
  });
});

// Live update when background.js changes storage
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.queueState) {
    renderState(changes.queueState.newValue);
  }
});

refresh();
