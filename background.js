// Opens the full-page dashboard when the toolbar icon is clicked
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL("dashboard.html") });
});

const ALARM_NAME = "yt-queue-alarm";

// Start (or restart) a search queue
async function startQueue(keywords, delayMinutes) {
  const queueState = {
    keywords: keywords,
    index: 0,
    delayMinutes: delayMinutes,
    running: true,
    log: []
  };
  await chrome.storage.local.set({ queueState });

  // Open the first one immediately
  await openNextKeyword();

  // Schedule the rest, one every `delayMinutes`
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: delayMinutes });
}

async function stopQueue() {
  chrome.alarms.clear(ALARM_NAME);
  const { queueState } = await chrome.storage.local.get("queueState");
  if (queueState) {
    queueState.running = false;
    await chrome.storage.local.set({ queueState });
  }
}

async function openNextKeyword() {
  const { queueState } = await chrome.storage.local.get("queueState");
  if (!queueState || !queueState.running) return;

  if (queueState.index >= queueState.keywords.length) {
    queueState.running = false;
    await chrome.storage.local.set({ queueState });
    chrome.alarms.clear(ALARM_NAME);
    return;
  }

  const keyword = queueState.keywords[queueState.index];
  const url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(keyword);
  await chrome.tabs.create({ url });

  queueState.log.push({
    keyword,
    time: new Date().toLocaleTimeString()
  });
  queueState.index += 1;

  // If that was the last one, stop the alarm
  if (queueState.index >= queueState.keywords.length) {
    queueState.running = false;
    chrome.alarms.clear(ALARM_NAME);
  }

  await chrome.storage.local.set({ queueState });
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    openNextKeyword();
  }
});

// Messages from dashboard.js
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "start") {
    startQueue(msg.keywords, msg.delayMinutes).then(() => sendResponse({ ok: true }));
    return true; // keep channel open for async response
  }
  if (msg.action === "stop") {
    stopQueue().then(() => sendResponse({ ok: true }));
    return true;
  }
});
