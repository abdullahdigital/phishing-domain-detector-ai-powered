import re
from urllib.parse import urlparse

class URLAnalyzer:
    def analyze(self, url: str):
        findings = []
        score = 0
        
        parsed = urlparse(url)
        domain = parsed.netloc
        path = parsed.path

        # 1. IP address in URL
        if re.match(r'^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$', domain):
            findings.append("URL uses raw IP address instead of domain")
            score += 40

        # 2. Unusual characters
        if "@" in url:
            findings.append("URL contains '@' symbol (often used for redirection)")
            score += 30
        
        # 3. Excessive length
        if len(url) > 75:
            findings.append("Long URL detected (common in phishing)")
            score += 15

        # 4. Too many subdomains
        if domain.count('.') > 3:
            findings.append("Excessive subdomains detected")
            score += 20

        # 5. Suspicious keywords in domain
        suspicious_keywords = ['login', 'verify', 'account', 'secure', 'signin', 'banking', 'update']
        for kw in suspicious_keywords:
            if kw in domain.lower():
                findings.append(f"Suspicious keyword '{kw}' found in domain")
                score += 25
                break

        # 6. TLD check (common phishing TLDs)
        suspicious_tlds = ['.xyz', '.zip', '.top', '.club', '.support']
        for tld in suspicious_tlds:
            if domain.endswith(tld):
                findings.append(f"Uncommon TLD '{tld}' detected")
                score += 10
                break

        # Normalize score to 0-100
        score = min(score, 100)
        return score, findings
