// AI Phishing Defense - Warning Page Script

const params = new URLSearchParams(window.location.search);
const url = params.get('url');
const tabId = params.get('tabId');

chrome.storage.local.get(['blocked_' + tabId], (data) => {
    const result = data['blocked_' + tabId];
    if (result) {
        const score = Math.round(result.risk_score);
        document.getElementById('score').textContent = score + "%";

        // Adapt styling based on severity
        if (score <= 70) {
            document.documentElement.style.setProperty('--accent', '#f59e0b');
            document.documentElement.style.setProperty('--accent-hover', '#d97706');
            document.documentElement.style.setProperty('--gradient-danger', 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)');
            document.body.style.backgroundImage = 'radial-gradient(circle at 50% 0%, rgba(245, 158, 11, 0.15) 0%, transparent 70%)';

            const iconContainer = document.querySelector('.icon-container');
            if (iconContainer) {
                iconContainer.style.boxShadow = '0 0 30px rgba(245, 158, 11, 0.4)';
                iconContainer.style.animation = 'pulse-suspicious 2s infinite';
            }

            // Add the new animation dynamically
            const style = document.createElement('style');
            style.innerHTML = [
                '@keyframes pulse-suspicious {',
                '  0% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); }',
                '  70% { box-shadow: 0 0 0 20px rgba(245, 158, 11, 0); }',
                '  100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0); }',
                '}'
            ].join('\n');
            document.head.appendChild(style);
            document.querySelector('h1').textContent = "Suspicious Website Detected";
        }

        const list = document.getElementById('reasons');
        if (result.findings && result.findings.length > 0) {
            result.findings.forEach(f => {
                const li = document.createElement('li');
                li.textContent = f;
                list.appendChild(li);
            });
        } else {
            const li = document.createElement('li');
            li.textContent = "High base risk evaluated from multiple heuristical patterns.";
            list.appendChild(li);
        }
    } else {
        // Timeout or error - no result stored
        const errorParam = params.get('error');
        const timeoutParam = params.get('timeout');
        const list = document.getElementById('reasons');
        if (timeoutParam) {
            document.getElementById('score').textContent = "N/A";
            const li = document.createElement('li');
            li.textContent = "Analysis timed out - the backend server may be down or overloaded.";
            list.appendChild(li);
        } else if (errorParam) {
            document.getElementById('score').textContent = "N/A";
            const li = document.createElement('li');
            li.textContent = "Could not complete analysis (" + errorParam + "). Blocked for your safety.";
            list.appendChild(li);
        } else {
            document.getElementById('score').textContent = "?";
            const li = document.createElement('li');
            li.textContent = "Analysis data unavailable. Site blocked as a precaution.";
            list.appendChild(li);
        }
    }
});

document.getElementById('go-back').onclick = () => {
    window.history.back();
    // If No history, go to a safe page
    setTimeout(() => {
        window.location.href = "https://www.google.com";
    }, 100);
};

document.getElementById('proceed').onclick = () => {
    if (confirm("Are you absolutely sure? This site is highly likely to be a scam or phishing attempt.")) {
        // Tell background script to whitelist this URL
        chrome.runtime.sendMessage({ action: "bypass_url", url: url }, (res) => {
            window.location.href = url;
        });
    }
};
