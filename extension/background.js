// AI Phishing Defense - Background Service Worker

const BACKEND_URL = "http://localhost:8000/analyze";

// Cache for URLs successfully checked in this session (1 hour TTL)
const verifiedUrls = new Map();

// Well-known safe domains that should never be intercepted
const SAFE_DOMAINS = new Set([
  "google.com", "www.google.com", "accounts.google.com",
  "youtube.com", "www.youtube.com",
  "microsoft.com", "www.microsoft.com", "login.microsoftonline.com",
  "github.com", "www.github.com",
  "stackoverflow.com", "www.stackoverflow.com",
  "wikipedia.org", "en.wikipedia.org",
  "chrome.google.com",
  "localhost"
]);

// In-memory state kept in sync with storage — avoids any async delay before redirect
let protectionEnabled = true;
let whitelistedUrls = {};

// Load initial state
chrome.storage.local.get(['protection_enabled', 'whitelisted_urls'], (data) => {
  if (data.protection_enabled !== undefined) protectionEnabled = data.protection_enabled;
  whitelistedUrls = data.whitelisted_urls || {};
});

// Keep in-memory state in sync when storage changes
chrome.storage.onChanged.addListener((changes) => {
  if (changes.protection_enabled) protectionEnabled = changes.protection_enabled.newValue;
  if (changes.whitelisted_urls) whitelistedUrls = changes.whitelisted_urls.newValue || {};
});

function getDomain(urlString) {
  try {
    return new URL(urlString).hostname;
  } catch {
    return "";
  }
}

function isSafeDomain(hostname) {
  // Check exact match first
  if (SAFE_DOMAINS.has(hostname)) return true;
  // Check if it's a subdomain of a safe domain
  for (const safe of SAFE_DOMAINS) {
    if (hostname.endsWith("." + safe)) return true;
  }
  return false;
}

chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  if (details.frameId !== 0) return; // Only check main frame

  const url = details.url;
  if (!url.startsWith("http")) return;
  if (url.startsWith(chrome.runtime.getURL(""))) return; // Don't intercept extension pages

  // Check protection toggle (synchronous — in-memory)
  if (!protectionEnabled) return;

  // Skip well-known safe domains
  const hostname = getDomain(url);
  if (isSafeDomain(hostname)) return;

  // Check whitelist (synchronous — in-memory)
  const whitelistTimestamp = whitelistedUrls[url];
  if (whitelistTimestamp && (Date.now() - whitelistTimestamp < 1000 * 60 * 60)) return;

  // Check session verified cache (synchronous — in-memory)
  if (verifiedUrls.has(url)) {
    const timestamp = verifiedUrls.get(url);
    if (Date.now() - timestamp < 1000 * 60 * 60) return;
  }

  console.log("[AI Shield] Intercepting URL:", url);

  // Redirect IMMEDIATELY (no await) — this fires before the page commits
  chrome.tabs.update(details.tabId, {
    url: chrome.runtime.getURL(`warning/checking.html?url=${encodeURIComponent(url)}&tabId=${details.tabId}`)
  });
});

// Listen for messages from content script and checking page
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "analyze_content") {
        fetch(BACKEND_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                url: request.url,
                html_content: request.html
            })
        })
        .then(res => res.json())
        .then(result => {
            chrome.storage.local.set({ [request.url]: result });
            sendResponse(result);
        })
        .catch(err => {
            console.error("Content analysis error:", err);
            sendResponse({ risk_score: 50, findings: ["Backend unreachable for content scan"], is_malicious: false });
        });
        return true; // Keep channel open for async response
    }

    if (request.action === "scan_now") {
        // Triggered from popup — re-scan with DOM content
        if (sender.tab) {
            chrome.tabs.sendMessage(sender.tab.id, { action: "get_dom" }, async (response) => {
                if (response && response.html) {
                    try {
                        const res = await fetch(BACKEND_URL, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ url: request.url, html_content: response.html })
                        });
                        const result = await res.json();
                        chrome.storage.local.set({ [request.url]: result });
                    } catch (err) {
                        console.error("Scan error:", err);
                    }
                }
            });
        }
    }

    if (request.action === "perform_analysis") {
        console.log("[AI Shield] Performing analysis for:", request.url);
        fetch(BACKEND_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: request.url })
        })
        .then(res => {
            if (!res.ok) throw new Error(`Backend returned HTTP ${res.status}`);
            return res.json();
        })
        .then(result => {
            console.log("[AI Shield] Analysis result:", JSON.stringify(result));
            if (result.is_malicious) {
                chrome.storage.local.set({ ['blocked_' + request.tabId]: result });
            } else {
                // Mark as verified for this session
                verifiedUrls.set(request.url, Date.now());
                chrome.storage.local.set({ [request.url]: result });
            }
            sendResponse(result);
        })
        .catch(err => {
            console.error("[AI Shield] Backend error:", err);
            // BLOCK by default when backend is unreachable — safer than letting through
            const errorResult = {
                risk_score: 85,
                findings: ["⚠️ Security backend is unreachable — blocking for safety", "Please ensure the backend server is running on localhost:8000"],
                is_malicious: true,
                details: { error: err.message }
            };
            chrome.storage.local.set({ ['blocked_' + request.tabId]: errorResult });
            sendResponse(errorResult);
        });
        return true; 
    }

    if (request.action === "bypass_url") {
        chrome.storage.local.get(['whitelisted_urls'], (data) => {
            const list = data.whitelisted_urls || {};
            list[request.url] = Date.now();
            // Also add to session verified list
            verifiedUrls.set(request.url, Date.now());
            chrome.storage.local.set({ whitelisted_urls: list }, () => {
                sendResponse({ success: true });
            });
        });
        return true;
    }
});

// Update badge based on risk score
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url) {
        const data = await chrome.storage.local.get(tab.url);
        if (data[tab.url]) {
            const score = data[tab.url].risk_score;
            chrome.action.setBadgeText({ text: Math.round(score).toString(), tabId: tabId });
            chrome.action.setBadgeBackgroundColor({ 
                color: score > 70 ? "#ef4444" : (score > 30 ? "#f59e0b" : "#22c55e"), 
                tabId: tabId 
            });
        }
    }
});
