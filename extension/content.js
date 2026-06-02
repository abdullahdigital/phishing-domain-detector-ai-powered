// AI Phishing Defense - Content Script

function scanDOM() {
    const htmlContent = document.documentElement.outerHTML;
    const url = window.location.href;

    // Send content to background for deep analysis if requested
    chrome.runtime.sendMessage({
        action: "analyze_content",
        url: url,
        html: htmlContent
    }, (response) => {
        if (response && response.risk_score > 70) {
            console.warn("AI Phishing Defense: High risk activity detected on this page.");
        }
    });
}

// Run after a short delay to allow some JS execution 
// (phishing pages often render content dynamically)
setTimeout(scanDOM, 2000);

// Listen for messages from background/popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "get_dom") {
        sendResponse({ html: document.documentElement.outerHTML });
    }
});
