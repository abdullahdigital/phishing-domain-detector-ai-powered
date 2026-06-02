import os
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
from dotenv import load_dotenv

from services.url_analyzer import URLAnalyzer
from services.homoglyph_detector import HomoglyphDetector
from services.threat_intel import ThreatIntel
from services.content_analyzer import ContentAnalyzer
from services.ai_analyzer import AIAnalyzer

load_dotenv()

app = FastAPI(title="AI Phishing Defense API")

class AnalysisRequest(BaseModel):
    url: str
    html_content: Optional[str] = None
    screenshot_hash: Optional[str] = None

class AnalysisResponse(BaseModel):
    risk_score: float
    findings: List[str]
    is_malicious: bool
    details: dict

url_analyzer = URLAnalyzer()
homoglyph_detector = HomoglyphDetector()
threat_intel = ThreatIntel()
content_analyzer = ContentAnalyzer()
ai_analyzer = AIAnalyzer()

@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_site(request: AnalysisRequest):
    findings = []
    scores = []

    # 1. URL Analysis
    url_risk, url_findings = url_analyzer.analyze(request.url)
    findings.extend(url_findings)
    scores.append(url_risk)

    # 2. Homoglyph Detection
    homo_risk, homo_findings = homoglyph_detector.detect(request.url)
    findings.extend(homo_findings)
    scores.append(homo_risk)

    # 3. Threat Intelligence
    intel_risk, intel_findings = await threat_intel.check(request.url)
    findings.extend(intel_findings)
    scores.append(intel_risk)

    # 4. Content Analysis (if provided)
    content_summary = ""
    if request.html_content:
        content_risk, content_findings = content_analyzer.analyze(request.html_content)
        findings.extend(content_findings)
        scores.append(content_risk)
        content_summary = request.html_content[:1000] # Pass snippet to AI

    # 5. AI Deep Reasoning (The "Security Guard" Brain)
    # We call AI if the URL is not found in CTI but has high heuristic risk
    # OR if we want a 100% check for every site.
    ai_risk, ai_findings = await ai_analyzer.deep_analyze(request.url, content_summary)
    findings.extend(ai_findings)
    
    # Weighted calculation: AI has more weight for zero-day detection
    if ai_risk > 0:
        # Heuristics + Intel weight = 0.4, AI weight = 0.6
        base_score = sum(scores) / len(scores) if scores else 0
        final_score = (base_score * 0.4) + (ai_risk * 0.6)
    else:
        final_score = sum(scores) / len(scores) if scores else 0
    
    # Threshold for malicious status
    threshold = int(os.getenv("RISK_THRESHOLD", 75))
    is_malicious = final_score >= threshold

    return AnalysisResponse(
        risk_score=round(final_score, 2),
        findings=findings,
        is_malicious=is_malicious,
        details={
            "url_analysis": url_findings,
            "threat_intel": intel_findings,
            "content_analysis": findings if request.html_content else "No content provided"
        }
    )

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
