import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

def test_gemini_setup():
    api_key = os.getenv("GOOGLE_GEMINI_API_KEY")
    if not api_key:
        print("FAIL: GOOGLE_GEMINI_API_KEY not found in .env")
        return

    print(f"Using API Key: {api_key[:5]}...{api_key[-5:]}")
    
    try:
        genai.configure(api_key=api_key)
        print("Successfully configured genai")
        
        # Test listing models to see if gemini-1.5-flash is available
        print("Listing available models...")
        models = genai.list_models()
        found = False
        for m in models:
            if 'gemini-1.5-flash' in m.name:
                print(f"FOUND: {m.name}")
                found = True
        
        if not found:
            print("FAIL: gemini-1.5-flash not found in available models.")
        else:
            print("SUCCESS: gemini-1.5-flash is available!")
            
    except Exception as e:
        print(f"ERROR: {str(e)}")

if __name__ == "__main__":
    test_gemini_setup()
