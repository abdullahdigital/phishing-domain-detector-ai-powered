from bs4 import BeautifulSoup
import re

class ContentAnalyzer:
    def analyze(self, html: str):
        findings = []
        score = 0
        
        soup = BeautifulSoup(html, 'html.parser')
        
        # 1. Check for password fields without HTTPS (handled by browser usually, but good to check)
        pw_fields = soup.find_all('input', {'type': 'password'})
        if pw_fields:
            findings.append("Visible password fields detected")
            score += 20

        # 2. Check for suspicious form actions (pointing to different domains or IPs)
        forms = soup.find_all('form')
        for form in forms:
            action = form.get('action', '')
            if action.startswith('http') and not action.startswith('https'):
                findings.append("Insecure (HTTP) form submission detected")
                score += 30

        # 3. NLP/Wording Analysis
        text_content = soup.get_text().lower()
        scam_keywords = [
            'verify your account', 'unauthorized access', 'suspend your account',
            'security alert', 'urgent action required', 'login to confirm',
            'official paypal', 'official bank', 'update payment'
        ]
        
        matches = [kw for kw in scam_keywords if kw in text_content]
        if matches:
            findings.append(f"Scam-like language detected: {', '.join(matches[:2])}")
            score += len(matches) * 15

        # 4. Hidden elements check
        hidden = soup.find_all(style=re.compile(r'display:\s*none|visibility:\s*hidden'))
        if len(hidden) > 5:
            findings.append("Excessive hidden elements found (potential obfuscation)")
            score += 10

        return min(score, 100), findings
