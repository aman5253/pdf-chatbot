from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
import pypdf
import io
import os
import json
import uuid
from typing import Optional

app = FastAPI(title="Document Chatbot API", docs_url="/api-docs")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    session_id: str
    pdf_text: str  # Keeping field name as pdf_text to remain compatible with existing API
    message: str
    history: list[dict] = []

class ChatResponse(BaseModel):
    reply: str

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    filename = file.filename.lower()
    contents = await file.read()
    text = ""
    pages = 1

    if filename.endswith(".pdf"):
        try:
            reader = pypdf.PdfReader(io.BytesIO(contents))
            for page in reader.pages:
                text += page.extract_text() or ""
            pages = len(reader.pages)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse PDF: {str(e)}")
            
    elif filename.endswith(".docx"):
        try:
            import docx
        except ImportError:
            raise HTTPException(
                status_code=500,
                detail="Word document support is currently unavailable on the server (missing python-docx)."
            )
        try:
            doc = docx.Document(io.BytesIO(contents))
            text_list = []
            for paragraph in doc.paragraphs:
                if paragraph.text:
                    text_list.append(paragraph.text)
            for table in doc.tables:
                for row in table.rows:
                    row_text = [cell.text for cell in row.cells if cell.text]
                    if row_text:
                        text_list.append(" | ".join(row_text))
            text = "\n".join(text_list)
            # Estimate pages (approx 300 words per page)
            words = len(text.split())
            pages = max(1, words // 300)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse Word document: {str(e)}")
            
    elif filename.endswith((".txt", ".md", ".csv", ".json", ".xml", ".html", ".css", ".js", ".py")):
        try:
            text = contents.decode("utf-8", errors="ignore")
            # Estimate pages (approx 1500 characters per page)
            pages = max(1, len(text) // 1500)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to read text file: {str(e)}")
            
    else:
        # Fallback text try
        try:
            text = contents.decode("utf-8")
            pages = max(1, len(text) // 1500)
        except Exception:
            raise HTTPException(
                status_code=400, 
                detail="Unsupported file format. Supported formats: PDF, DOCX, TXT, MD, CSV, JSON"
            )

    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from document.")

    # Truncate to ~100k chars to stay within context
    text = text[:100_000]

    session_id = str(uuid.uuid4())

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
        "pages": pages,
        "characters": len(text),
        "suggestions": suggestions,
        "text": text
    }


@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    pdf_text = req.pdf_text
    if not pdf_text:
        raise HTTPException(status_code=400, detail="No document text provided in request.")

    system_prompt = f"""You are a helpful assistant that answers questions about a document.
Here is the full content of the document:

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
