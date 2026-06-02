document.addEventListener('DOMContentLoaded', async () => {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentTab = tabs[0];
    const url = currentTab.url;

    const riskValue = document.getElementById('risk-value');
    const statusBadge = document.getElementById('status-badge');
    const findingsList = document.getElementById('findings-list');
    const toggleInput = document.getElementById('protection-toggle');
    const toggleLabel = document.getElementById('toggle-label');

    // Load initial toggle state
    chrome.storage.local.get(['protection_enabled'], (data) => {
        if (data.protection_enabled === false) {
            toggleInput.checked = false;
            updateToggleUI(false);
        }
    });

    // Handle toggle changes
    toggleInput.addEventListener('change', (e) => {
        const isEnabled = e.target.checked;
        chrome.storage.local.set({ protection_enabled: isEnabled });
        updateToggleUI(isEnabled);
    });

    function updateToggleUI(isEnabled) {
        if (isEnabled) {
            toggleLabel.textContent = "Protection Enabled";
            toggleLabel.style.color = "#22c55e"; // success color
        } else {
            toggleLabel.textContent = "Protection Disabled";
            toggleLabel.style.color = "#ef4444"; // danger color
            riskValue.textContent = "-";
            statusBadge.textContent = "OFF";
            statusBadge.style.background = "#334155";
            document.querySelector('.risk-circle').style.borderColor = "#334155";
            findingsList.innerHTML = '<li>Protection is currently turned off.</li>';
        }
    }

    // Load stored results
    chrome.storage.local.get(url, (data) => {
        if (data[url]) {
            const result = data[url];
            riskValue.textContent = result.risk_score;

            if (result.risk_score > 70) {
                statusBadge.textContent = "DANGEROUS";
                statusBadge.style.background = "#ef4444";
                document.querySelector('.risk-circle').style.borderColor = "#ef4444";
            } else if (result.risk_score > 30) {
                statusBadge.textContent = "SUSPICIOUS";
                statusBadge.style.background = "#f59e0b";
                document.querySelector('.risk-circle').style.borderColor = "#f59e0b";
            } else {
                statusBadge.textContent = "SECURE";
                statusBadge.style.background = "#22c55e";
                document.querySelector('.risk-circle').style.borderColor = "#22c55e";
            }

            findingsList.innerHTML = '';
            if (result.findings.length > 0) {
                result.findings.forEach(f => {
                    const li = document.createElement('li');
                    li.textContent = f;
                    findingsList.appendChild(li);
                });
            } else {
                findingsList.innerHTML = '<li>No suspicious patterns found.</li>';
            }
        }
    });

    document.getElementById('refresh-btn').onclick = () => {
        if (toggleInput.checked) {
            chrome.runtime.sendMessage({ action: "scan_now", url: url });
        }
    };
});
