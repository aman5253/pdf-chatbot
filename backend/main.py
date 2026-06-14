from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import anthropic
import pypdf
import io
import os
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

client = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))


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

    # Truncate to ~100k chars to stay within Claude's context
    text = text[:100_000]

    import uuid
    session_id = str(uuid.uuid4())
    pdf_store[session_id] = text

    return {
        "session_id": session_id,
        "filename": file.filename,
        "pages": len(reader.pages),
        "characters": len(text),
    }


@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    pdf_text = pdf_store.get(req.session_id)
    if not pdf_text:
        raise HTTPException(status_code=404, detail="Session not found. Please upload a PDF first.")

    system_prompt = f"""You are a helpful assistant that answers questions about a PDF document.
Here is the full content of the PDF:

<document>
{pdf_text}
</document>

Answer questions based only on the document above. If the answer is not in the document, say so clearly.
Be concise and direct. Quote relevant parts when helpful."""

    # Build message history for multi-turn conversation
    messages = []
    for msg in req.history:
        messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({"role": "user", "content": req.message})

    response = client.messages.create(
        model="claude-3-5-sonnet-latest",
        max_tokens=1024,
        system=system_prompt,
        messages=messages,
    )

    return ChatResponse(reply=response.content[0].text)
