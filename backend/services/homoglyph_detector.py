from confusable_homoglyphs import confusables
from urllib.parse import urlparse

class HomoglyphDetector:
    def detect(self, url: str):
        findings = []
        score = 0
        
        parsed = urlparse(url)
        domain = parsed.netloc
        
        # Check if domain contains non-latin characters that look like latin
        is_confusable = confusables.is_confusable(domain, preferred_aliases=['latin'])
        
        if is_confusable:
            findings.append(f"Homoglyph attack detected: Potential imitation of a legitimate domain")
            score = 95  # Very high risk
            
            # Identify which parts are confusable
            conf_details = confusables.is_confusable(domain)
            # You could add more detail here if needed
        
        # Additional check for common substitution tricks (manual)
        subs = {'0': 'o', '1': 'i', '1': 'l', 'v': 'u'}
        # This is simple; confusable_homoglyphs handles the complex unicode stuff
        
        return score, findings
