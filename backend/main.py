from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
import pypdf
import io
import os
import json
from typing import Optional

app = FastAPI(title="PDF Chatbot API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, set this to your frontend URL
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage (resets on restart — fine for portfolio demo)
pdf_store: dict[str, str] = {}


class ChatRequest(BaseModel):
    session_id: str
    message: str
    history: list[dict] = []


class ChatResponse(BaseModel):
    reply: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    contents = await file.read()
    reader = pypdf.PdfReader(io.BytesIO(contents))

    text = ""
    for page in reader.pages:
        text += page.extract_text() or ""

    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from PDF.")

    # Truncate to ~100k chars to stay within context
    text = text[:100_000]

    import uuid
    session_id = str(uuid.uuid4())
    pdf_store[session_id] = text

    # Generate custom suggestions using Gemini
    api_key = os.environ.get("GEMINI_API_KEY")
    suggestions = [
        "Summarize this document",
        "What are the key points?",
        "Find anything about pricing"
    ]
    
    if api_key:
        suggest_prompt = f"""Analyze the following document text and suggest exactly 3 different, specific questions that a user might want to ask about this document. 
The questions must be directly answerable from the document, concise (under 10 words), and relevant to the content.
Return ONLY a valid JSON list of 3 strings. Do not return markdown, formatting, or extra text.

Document text sample:
{text[:4000]}"""
        
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": suggest_prompt}]}]
        }
        
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(url, json=payload, timeout=10.0)
                if response.status_code == 200:
                    res_json = response.json()
                    raw_text = res_json["candidates"][0]["content"]["parts"][0]["text"].strip()
                    # Clean up markdown if any
                    if raw_text.startswith("```"):
                        parts = raw_text.split("```")
                        raw_text = parts[1]
                        if raw_text.startswith("json"):
                            raw_text = raw_text[4:]
                    parsed = json.loads(raw_text.strip())
                    if isinstance(parsed, list) and len(parsed) >= 3:
                        suggestions = parsed[:3]
            except Exception as e:
                print(f"Failed to generate custom suggestions: {e}")

    return {
        "session_id": session_id,
        "filename": file.filename,
        "pages": len(reader.pages),
        "characters": len(text),
        "suggestions": suggestions
    }


@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    pdf_text = pdf_store.get(req.session_id)
    if not pdf_text:
        # Check if we can extract session from request or database (currently in-memory)
        raise HTTPException(status_code=404, detail="Session not found. Please upload a PDF first.")

    system_prompt = f"""You are a helpful assistant that answers questions about a PDF document.
Here is the full content of the PDF:

<document>
{pdf_text}
</document>

Answer questions based only on the document above. If the answer is not in the document, say so clearly.
Be concise and direct. Quote relevant parts when helpful."""

    # Build message history for Gemini (roles: user, model)
    contents = []
    for msg in req.history:
        role = "model" if msg["role"] == "assistant" else "user"
        contents.append({
            "role": role,
            "parts": [{"text": msg["content"]}]
        })
    contents.append({
        "role": "user",
        "parts": [{"text": req.message}]
    })

    # Call Gemini API
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY environment variable is not set.")

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
    payload = {
        "contents": contents,
        "systemInstruction": {
            "parts": [{"text": system_prompt}]
        }
    }

    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(url, json=payload, timeout=30.0)
            response.raise_for_status()
            res_json = response.json()
            reply = res_json["candidates"][0]["content"]["parts"][0]["text"]
            return ChatResponse(reply=reply)
        except Exception as e:
            print(f"Gemini API Error: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Gemini API request failed: {str(e)}")
