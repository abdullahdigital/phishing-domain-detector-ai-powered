// AI Phishing Defense - Checking Script

const params = new URLSearchParams(window.location.search);
const targetUrl = params.get('url');
const tabId = params.get('tabId');

document.getElementById('url-text').textContent = targetUrl || "Unknown URL";

// Timeout: if analysis takes too long, block the site for safety
const ANALYSIS_TIMEOUT_MS = 15000; // 15 seconds max
let analysisCompleted = false;

const timeoutId = setTimeout(() => {
    if (!analysisCompleted) {
        console.warn("[AI Shield] Analysis timed out — blocking for safety.");
        window.location.replace(`warning.html?url=${encodeURIComponent(targetUrl)}&tabId=${tabId}&timeout=true`);
    }
}, ANALYSIS_TIMEOUT_MS);

async function performCheck() {
    try {
        chrome.runtime.sendMessage({
            action: "perform_analysis",
            url: targetUrl,
            tabId: parseInt(tabId)
        }, (response) => {
            analysisCompleted = true;
            clearTimeout(timeoutId);

            if (chrome.runtime.lastError) {
                console.error("[AI Shield] Message Error:", chrome.runtime.lastError);
                // On extension error, block for safety
                window.location.replace(`warning.html?url=${encodeURIComponent(targetUrl)}&tabId=${tabId}&error=extension`);
                return;
            }

            if (!response) {
                console.error("[AI Shield] No response from background script");
                window.location.replace(`warning.html?url=${encodeURIComponent(targetUrl)}&tabId=${tabId}&error=no_response`);
                return;
            }

            console.log("[AI Shield] Analysis response:", JSON.stringify(response));

            if (response.is_malicious || response.risk_score >= 30) {
                // To avoid async race conditions from background, ALWAYS set the blocked_ context
                // explicitly here before redirecting, guaranteeing it exists when warning.html loads.
                chrome.storage.local.set({ ['blocked_' + tabId]: response }, () => {
                    window.location.replace(`warning.html?url=${encodeURIComponent(targetUrl)}&tabId=${tabId}`);
                });
            } else {
                // URL is safe — proceed to the actual website
                window.location.replace(targetUrl);
            }
        });
    } catch (error) {
        analysisCompleted = true;
        clearTimeout(timeoutId);
        console.error("[AI Shield] Check Error:", error);
        // On any error, block for safety instead of letting through
        window.location.replace(`warning.html?url=${encodeURIComponent(targetUrl)}&tabId=${tabId}&error=exception`);
    }
}

// Small delay to show the "Checking" screen
setTimeout(performCheck, 500);
