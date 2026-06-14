# DocChat – AI Document Chatbot

Upload any document (PDF, DOCX, TXT, MD, CSV, or JSON) and ask questions. Built with React + FastAPI + Gemini AI.

**Portfolio project by [Your Name]** — demonstrates RAG concepts, LLM API integration, and full-stack deployment.

---

## Live Links

*   **Live Web App (Vercel):** [https://aman-docchat.vercel.app](https://aman-docchat.vercel.app)
*   **API Documentation (Swagger):** [https://docchat-backend-production-d8c9.up.railway.app/api-docs/](https://docchat-backend-production-d8c9.up.railway.app/api-docs/)

---

## Tech Stack

| Layer | Tech |
|-------|------|
| **Frontend** | React 18 + Vite |
| **Backend** | Python FastAPI |
| **AI** | Google Gemini API (`gemini-2.5-flash`) |
| **Document parsing** | `pypdf`, `python-docx` |
| **Deploy (frontend)** | Vercel (free) |
| **Deploy (backend)** | Railway (free tier) |

---

## Features

- **Multi-Document Support**: Upload PDFs, Word documents (`.docx`), plain text (`.txt`, `.md`), CSVs, or JSON files.
- **Chat History**: Keep track of multiple document-chat sessions, saved locally in your browser so you don't lose any progress on refresh.
- **Dynamic Suggestions**: Automatically analyzes uploaded documents using AI to generate three context-specific starter questions.
- **Mobile Responsive**: Fully optimized for mobile screens with a responsive slide-out navigation drawer, large touch targets, and a native form submit flow.

---

## Run Locally

### 1. Get a Gemini API Key
Sign up at [Google AI Studio](https://aistudio.google.com/) to create your API Key.

### 2. Run Backend

```bash
cd backend
pip install -r requirements.txt

# Create .env file from .env.example
# Add your GEMINI_API_KEY=your_api_key_here

# Run the server
uvicorn main:app --reload
# Runs at http://localhost:8000
```

### 3. Run Frontend

```bash
cd frontend
npm install

# Create .env file
# VITE_API_URL=http://localhost:8000  ← already set for local

# Run the client
npm run dev
# Opens at http://localhost:5173
```

---

## Deploy for Free

### Backend → Railway

1. Go to [Railway](https://railway.app) → New Project → Deploy from GitHub
2. Select your repository → choose the `backend` folder as the root directory.
3. Add environment variable: `GEMINI_API_KEY=your_key`
4. Railway auto-detects Python configuration, installs requirements, and deploys the app using the `Procfile`.
5. Enable Public Networking / domain to get the backend URL.

### Frontend → Vercel

1. Go to [Vercel](https://vercel.com) → New Project → Import GitHub repository.
2. Set root directory to `frontend`
3. Add environment variable: `VITE_API_URL=https://your-railway-url.up.railway.app`
4. Deploy!
5. Optional: Map a custom domain name or alias.
