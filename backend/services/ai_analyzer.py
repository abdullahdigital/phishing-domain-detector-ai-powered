import os
import json
import re
import google.generativeai as genai
from typing import Tuple, List

# List of Groq models to try in order (fallback chain)
GROQ_MODELS = [
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "mixtral-8x7b-32768",
]

class AIAnalyzer:
    def __init__(self):
        self.api_key = os.getenv("GOOGLE_GEMINI_API_KEY")
        if self.api_key and self.api_key != "your_gemini_api_key_here":
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel('gemini-2.0-flash')
        else:
            self.api_key = None
            self.model = None

        self.groq_api_key = os.getenv("GROQ_API_KEY")
        self._groq_client = None  # Lazy-initialized on first use

    def _get_groq_client(self):
        """Lazy-initialize the Groq client only when needed."""
        if self._groq_client is None and self.groq_api_key and self.groq_api_key != "your_groq_api_key_here":
            try:
                from groq import Groq
                self._groq_client = Groq(api_key=self.groq_api_key)
            except Exception:
                self._groq_client = None
        return self._groq_client

    def _build_prompt(self, url: str, content_summary: str = "") -> str:
        return f"""Analyze this website for phishing or scam intent.
URL: {url}
Page Content Snippet: {content_summary}

You are a cybersecurity expert. Look for:
1. Subtle typosquatting (e.g., 'mircosoft' instead of 'microsoft').
2. Social engineering patterns (urgency, credential harvesting).
3. Domain age/reputation mismatch with content.
4. Inconsistencies in the URL structure vs the brand it claims to be.

Return your findings ONLY in this JSON format, no other text:
{{
    "risk_score": 0-100,
    "reasoning": ["list of reasons"],
    "verdict": "SAFE" or "MALICIOUS"
}}"""

    def _parse_ai_response(self, text: str) -> Tuple[float, List[str]]:
        """Extract risk_score and reasoning from AI JSON response."""
        match = re.search(r'\{.*\}', text, re.DOTALL)
        if match:
            data = json.loads(match.group())
            return float(data.get("risk_score", 0)), data.get("reasoning", [])
        return -1, []  # -1 signals parse failure

    async def _try_gemini(self, prompt: str) -> Tuple[float, List[str]]:
        """Try Gemini API. Raises on failure."""
        response = self.model.generate_content(prompt)
        score, reasons = self._parse_ai_response(response.text)
        if score < 0:
            raise ValueError("Gemini returned unparseable response")
        return score, reasons

    async def _try_groq(self, prompt: str) -> Tuple[float, List[str]]:
        """Try Groq API with model fallback chain. Raises on total failure."""
        groq_client = self._get_groq_client()
        if not groq_client:
            raise ValueError("Groq API key not configured")

        last_error = None
        for model_name in GROQ_MODELS:
            try:
                chat_completion = groq_client.chat.completions.create(
                    messages=[{"role": "user", "content": prompt}],
                    model=model_name,
                )
                response_text = chat_completion.choices[0].message.content
                score, reasons = self._parse_ai_response(response_text)
                if score < 0:
                    continue  # Try next model
                return score, reasons
            except Exception as e:
                last_error = e
                continue  # Try next model

        raise ValueError(f"All Groq models failed. Last error: {last_error}")

    async def deep_analyze(self, url: str, content_summary: str = "") -> Tuple[float, List[str]]:
        """
        Uses AI to perform deep semantic analysis of the URL and content.
        Tries Gemini first, falls back to Groq automatically.
        This catches 'Zero-Day' phishing that patterns and feeds miss.
        """
        prompt = self._build_prompt(url, content_summary)

        # --- Attempt 1: Gemini ---
        if self.model:
            try:
                return await self._try_gemini(prompt)
            except Exception:
                pass  # Fall through to Groq

        # --- Attempt 2: Groq (fallback) ---
        try:
            score, reasons = await self._try_groq(prompt)
            reasons.insert(0, "Analysis powered by Groq AI (Gemini unavailable)")
            return score, reasons
        except Exception:
            pass

        # --- Both failed ---
        if not self.model and not self._get_groq_client():
            return 0.0, ["AI analysis skipped — no API keys configured"]

        return 0.0, ["AI analysis temporarily unavailable — rate limits reached on all providers"]
