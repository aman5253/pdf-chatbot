# DocChat – AI PDF Chatbot

Upload any PDF and ask questions about it. Built with React + FastAPI + Claude AI.

**Portfolio project by [Your Name]** — demonstrates RAG concepts, LLM API integration, and full-stack deployment.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite |
| Backend | Python FastAPI |
| AI | Anthropic Claude API |
| PDF parsing | pypdf |
| Deploy (frontend) | Vercel (free) |
| Deploy (backend) | Railway (free tier) |

---

## Run Locally

### 1. Get a Claude API Key
Sign up at https://console.anthropic.com → Create API Key (free credits to start)

### 2. Backend

```bash
cd backend
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Open .env and paste your ANTHROPIC_API_KEY

# Run
uvicorn main:app --reload
# Runs at http://localhost:8000
```

### 3. Frontend

```bash
cd frontend
npm install

# Create .env file
cp .env.example .env
# VITE_API_URL=http://localhost:8000  ← already set for local

# Run
npm run dev
# Opens at http://localhost:5173
```

---

## Deploy for Free

### Backend → Railway

1. Go to https://railway.app → New Project → Deploy from GitHub
2. Select your repo → choose the `backend` folder as root
3. Add environment variable: `ANTHROPIC_API_KEY=your_key`
4. Railway auto-detects Python and deploys
5. Copy the generated URL e.g. `https://pdf-chatbot-backend.up.railway.app`

### Frontend → Vercel

1. Go to https://vercel.com → New Project → Import GitHub repo
2. Set root directory to `frontend`
3. Add environment variable: `VITE_API_URL=https://your-railway-url.up.railway.app`
4. Deploy → done!

---

## How It Works

1. User uploads a PDF → backend extracts text using `pypdf`
2. A unique session ID is returned
3. User sends a message → backend sends the PDF text + chat history to Claude API
4. Claude reads the document and answers in context
5. Multi-turn conversation is maintained client-side

---

## What To Show Clients

- **Live demo** — upload a company's PDF (annual report, docs, manual) and demo live
- **GitHub** — clean code, good README = professional signal
- **Extend it** — easy to add: auth, file storage (S3), multiple PDFs, streaming responses

---

## Extend This Project

- [ ] Add streaming responses (Server-Sent Events)
- [ ] Persist sessions to a database (PostgreSQL on Railway)
- [ ] Add user authentication (Clerk or Supabase)
- [ ] Support multiple PDFs in one session
- [ ] Add a "cite the source" feature (highlight which page the answer came from)
