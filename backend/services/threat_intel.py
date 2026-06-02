import os
import requests
from typing import Tuple, List

class ThreatIntel:
    def __init__(self):
        self.vt_api_key = os.getenv("VIRUSTOTAL_API_KEY")

    async def check(self, url: str) -> Tuple[float, List[str]]:
        findings = []
        score = 0

        # Note: In a real app, you would call VT, Google Safe Browsing, etc.
        # This is a template for the implementation
        
        if not self.vt_api_key or self.vt_api_key == "your_virustotal_api_key_here":
            # For demo purposes, we simulate checking a few known bad patterns if API is missing
            if "phish" in url or "malware" in url:
                findings.append("Simulated match in threat intelligence feeds")
                return 90.0, findings
            return 0.0, []

        try:
            import base64
            url_id = base64.urlsafe_b64encode(url.encode()).decode().strip("=")
            response = requests.get(f"https://www.virustotal.com/api/v3/urls/{url_id}", headers={"x-apikey": self.vt_api_key})
            if response.status_code == 200:
                stats = response.json()['data']['attributes']['last_analysis_stats']
                if stats['malicious'] > 0:
                    score = (stats['malicious'] / (stats['malicious'] + stats['harmless'])) * 100
                    findings.append(f"VirusTotal detected this URL as malicious (Hits: {stats['malicious']})")
        except Exception as e:
            findings.append(f"Threat intelligence check error: {str(e)}")

        return score, findings
