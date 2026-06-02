# AI-Powered Real-Time Phishing Defense Shield 🛡️

A comprehensive browser security solution that acts as an intelligent layer between users and the web. Unlike traditional blacklists, this tool uses **heuristic analysis**, **homoglyph detection**, and **multi-provider AI reasoning** (Google Gemini + Groq fallback) to identify zero-day phishing attempts in real-time.

![Chrome Extension](https://img.shields.io/badge/Platform-Chrome%20Extension-blue?logo=googlechrome)
![Python](https://img.shields.io/badge/Backend-Python%203.9+-green?logo=python)
![FastAPI](https://img.shields.io/badge/Framework-FastAPI-009688?logo=fastapi)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## 🚀 Core Features

### 1. Real-Time Interception (Block-by-Default)
The extension monitors **all** navigation requests before the page loads. Suspicious URLs are intercepted and analyzed through the detection engine. If the backend is unreachable, sites are **blocked by default** for safety.

### 2. Multi-Layer Detection Engine

| Layer | Technology | What It Catches |
|-------|-----------|----------------|
| **Heuristic Analysis** | URL pattern matching, entropy analysis | IP-based URLs, suspicious keywords, excessive subdomains, uncommon TLDs |
| **Homoglyph Detection** | Unicode confusable analysis (`confusable_homoglyphs`) | Lookalike domains (e.g., `paypaI.com`, `faceb00k.com`) |
| **Live CTI Feeds** | VirusTotal API integration | Domains already flagged by the global security community |
| **AI Deep Reasoning** | Google Gemini 2.0 Flash + Groq LLaMA fallback | Zero-day phishing, social engineering, brand impersonation, typosquatting |

### 3. Smart AI Fallback System
- **Primary**: Google Gemini 2.0 Flash for deep semantic analysis
- **Fallback Chain**: Groq API with multiple models (`llama-3.3-70b-versatile` → `llama-3.1-8b-instant` → `mixtral-8x7b-32768`)
- **Graceful Degradation**: If all AI providers hit rate limits, heuristic-only scoring continues to protect users

### 4. Adaptive Warning UI
- **Dangerous** sites (>70% risk): Red warning screen with pulsing danger icon
- **Suspicious** sites (30-70% risk): Orange warning screen with caution styling
- Detailed findings list explaining exactly **why** the site was flagged
- "Visit Anyway (At Your Own Risk)" bypass option with whitelist support

---

## 📂 Project Structure

```
cti/
├── README.md
├── LICENSE
├── .gitignore
├── backend/
│   ├── main.py                  # FastAPI entry point & analysis orchestrator
│   ├── requirements.txt         # Python dependencies
│   ├── run_backend.bat          # Windows auto-setup script
│   ├── .env.example             # API key template
│   └── services/
│       ├── ai_analyzer.py       # Gemini + Groq AI deep analysis
│       ├── url_analyzer.py      # URL heuristic pattern analysis
│       ├── homoglyph_detector.py # Unicode lookalike domain detection
│       ├── content_analyzer.py  # HTML/DOM content analysis
│       ├── threat_intel.py      # VirusTotal CTI feed integration
│       └── screenshot_matcher.py # Visual similarity detection
└── extension/
    ├── manifest.json            # Chrome MV3 extension config
    ├── background.js            # Request interceptor & analysis router
    ├── content.js               # DOM scraping content script
    ├── popup/
    │   ├── popup.html           # Extension popup UI
    │   ├── popup.css            # Popup styles
    │   └── popup.js             # Popup logic & risk display
    └── warning/
        ├── checking.html        # "Scanning for Threats" loading screen
        ├── checking.js          # Analysis orchestration script
        ├── warning.html         # Blocked site warning page
        └── warning.js           # Warning page data population
```

---

## 🛠️ Tech Stack

| Component | Technology |
|-----------|-----------|
| Extension | JavaScript, Chrome Manifest V3 APIs (webNavigation, storage, scripting) |
| Backend | Python 3.9+, FastAPI, Uvicorn |
| AI Providers | Google Gemini 2.0 Flash, Groq (LLaMA 3.3, Mixtral) |
| Detection | `confusable_homoglyphs`, `BeautifulSoup4`, `scikit-learn` |
| CTI Feeds | VirusTotal API |

---

## 🚦 Getting Started

### Prerequisites
- Python 3.9 or higher
- Google Chrome browser
- At least one AI API key (Gemini or Groq)

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/ai-phishing-defense.git
cd ai-phishing-defense
```

### 2. Setup Backend

#### Option A: Auto-Setup (Windows)
```bash
cd backend
run_backend.bat
```
This script automatically creates a virtual environment, installs dependencies, and starts the server.

#### Option B: Manual Setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

pip install -r requirements.txt
```

### 3. Configure API Keys
```bash
cp .env.example .env
```
Edit `backend/.env` and add your API keys:
- **GOOGLE_GEMINI_API_KEY** — Get from [Google AI Studio](https://aistudio.google.com/apikey)
- **GROQ_API_KEY** — Get from [Groq Console](https://console.groq.com/keys)
- **VIRUSTOTAL_API_KEY** *(optional)* — Get from [VirusTotal](https://www.virustotal.com/gui/my-apikey)

### 4. Start the Backend
```bash
cd backend
venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000
```

### 5. Install Chrome Extension
1. Open Chrome → navigate to `chrome://extensions/`
2. Enable **Developer Mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `extension/` folder

---

## 🧪 Testing

| Test Case | URL Pattern | Expected Result |
|-----------|-------------|-----------------|
| Safe site | `google.com` | Green badge, low score |
| Typosquatting | `faceb00k-security-check.test` | Orange/Red warning page |
| Phishing keywords | `verify-login-google.com` | Warning page with findings |
| IP-based URL | `http://192.168.1.1/login` | Flagged as suspicious |

---

## ⚙️ Configuration

| Environment Variable | Default | Description |
|---------------------|---------|-------------|
| `RISK_THRESHOLD` | `75` | Score above which sites are marked malicious |
| `PORT` | `8000` | Backend server port |
| `HOST` | `0.0.0.0` | Backend server host |
| `DEBUG` | `True` | Enable debug mode |

---

## 🔒 Security Architecture

```
User navigates to URL
        │
        ▼
┌─────────────────────┐
│  Background.js      │──── Safe domain whitelist? ──→ Allow
│  (Interceptor)      │
└────────┬────────────┘
         │ Redirect to checking.html
         ▼
┌─────────────────────┐
│  Checking Page       │──── Send to Backend ───────────┐
│  "Scanning..."       │                                │
└────────┬────────────┘                                │
         │                                              ▼
         │                                   ┌──────────────────┐
         │                                   │  FastAPI Backend  │
         │                                   │                  │
         │                                   │ 1. URL Heuristics │
         │                                   │ 2. Homoglyph Det. │
         │                                   │ 3. VirusTotal CTI │
         │                                   │ 4. AI Deep Scan   │
         │                                   │    (Gemini/Groq)  │
         │                                   └────────┬─────────┘
         │                                            │
         ▼                                            ▼
   ┌────────────┐                          Risk Score + Findings
   │            │◄─────────────────────────────────────┘
   │  Score<30  │──→ Allow (proceed to site)
   │  Score≥30  │──→ Warning Page (block + show reasons)
   └────────────┘
```

---

## 👨‍💻 Authors

- **Abdullah** — Air University, Semester 6, CTI Lab

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
