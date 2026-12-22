# RareDx AI

**Multi-Agent Multi-Disciplinary Team (MDT) Simulation for Rare Disease Diagnostic Odyssey Reduction**

RareDx AI is a locally deployable clinical decision support system. It simulates a hospital Multi-Disciplinary Team using six specialist AI agents powered by LLaMA3. The agents analyze a patient's symptoms, discuss their findings over structured rounds, and produce a ranked Top-5 differential diagnosis for a clinician to review.

> **Medical disclaimer:** RareDx AI is a research and educational prototype. It is a decision-support tool, not a diagnostic device. Every output must be reviewed and confirmed by a qualified medical professional. It must not be used for direct clinical decisions.

---

## Table of Contents

1. [Why this project exists](#1-why-this-project-exists)
2. [Key features](#2-key-features)
3. [How it works](#3-how-it-works)
4. [System architecture](#4-system-architecture)
5. [Tech stack](#5-tech-stack)
6. [Project structure](#6-project-structure)
7. [Prerequisites](#7-prerequisites)
8. [Installation](#8-installation)
9. [Configuration](#9-configuration)
10. [Running the project](#10-running-the-project)
11. [Using the application](#11-using-the-application)
12. [Application pages](#12-application-pages)
13. [API overview](#13-api-overview)
14. [Database schema](#14-database-schema)
15. [Decision fusion algorithm](#15-decision-fusion-algorithm)
16. [Testing the system](#16-testing-the-system)
17. [Performance](#17-performance)
18. [Security and privacy](#18-security-and-privacy)
19. [Troubleshooting](#19-troubleshooting)
20. [Limitations](#20-limitations)
21. [Roadmap](#21-roadmap)
22. [Team](#22-team)
23. [Acknowledgements](#23-acknowledgements)

---

## 1. Why this project exists

Rare diseases affect an estimated 300 million people worldwide across more than 7,000 distinct conditions. Patients typically spend **4 to 7 years** in a "diagnostic odyssey", seeing many doctors and often receiving several wrong diagnoses before the right one.

The main causes are:

- Rare diseases have overlapping symptoms that look like common conditions.
- Most general practitioners meet very few rare disease cases in their career.
- No single specialist covers every rare disease category.
- Few tools simulate the collaborative reasoning of a real MDT meeting.

RareDx AI tackles this by letting several AI specialists independently analyze a case, review each other's findings, and reach a weighted consensus. Everything runs on the clinician's own machine.

---

## 2. Key features

| Area | What you get |
|---|---|
| **Multi-agent analysis** | Six specialist agents: GP, Neurologist, Geneticist, Radiologist, Immunologist and a Meta-Agent arbitrator |
| **Consensus protocol** | Two discussion rounds; the Meta-Agent activates only when agreement falls below 60% |
| **Clinical NLP** | Extracts symptoms from free-text notes with synonym mapping, negation detection and onset/age parsing |
| **HPO integration** | 19,389 Human Phenotype Ontology terms loaded for standardized symptom codes |
| **Disease knowledge base** | 30 curated rare disease profiles with ORPHA codes, must-have symptoms, keywords and exclusions |
| **Three input methods** | Symptom selector (58 symptoms), clinical notes, or file upload (PDF, DOCX, TXT, images with OCR) |
| **Clinician review** | Approve, correct or re-analyze a diagnosis; download a PDF report |
| **Feedback loop** | Clinician decisions feed live accuracy metrics |
| **Live PubMed search** | Real-time literature lookup through the free NCBI E-utilities API |
| **Dashboard and analytics** | Case counts, trends, disease distribution, agent performance and activity feed, all from the database |
| **Audit trail** | Every clinical action is logged with timestamp and actor |
| **Local-first** | LLM inference, database and vector store all run locally, so no patient data leaves the machine |
| **Graceful fallback** | If Ollama is offline, a symptom-scoring engine still returns a differential in seconds |

---

## 3. How it works

```
 Clinician input (symptoms / notes / files)
              |
              v
 1. NLP extraction -----> confirmed symptoms, negated symptoms, onset, family history, HPO codes
              |
              v
 2. Knowledge retrieval -> 30 disease profiles (Orphanet-based) + PubMed evidence
              |
              v
 3. Round 1 ------------> GP, Neurologist, Geneticist, Radiologist, Immunologist
                          each ask LLaMA3 and return a Top-3 with confidence
              |
        consensus >= 60% ?
        |             |
       yes            no
        |             v
        |      4. Round 2: agents see each other's results and revise
        |             |
        |       consensus >= 60% ?
        |        |            |
        |       yes           no
        |        |            v
        |        |      5. Meta-Agent arbitrates all opinions
        |        |            |
        v        v            v
 6. Weighted decision fusion -> Top-5 differential with confidence scores
              |
              v
 7. Saved to PostgreSQL -> Clinician review -> Approve / Correct / Re-analyze
              |
              v
 8. Feedback recorded -> Dashboard and Analytics update
```

### The six agents

| Agent | Specialty | Weight |
|---|---|---|
| GP | Broad clinical assessment | 1.0x |
| Radiologist | Organ size and structural patterns | 1.1x |
| Neurologist | Nervous system disorders | 1.2x |
| Immunologist | Immune and inflammatory patterns | 1.2x |
| Meta-Agent | Synthesis and conflict resolution | 1.3x |
| Geneticist | Hereditary and enzyme-deficiency disorders | 1.5x (highest) |

The Geneticist carries the highest weight because most rare diseases have a genetic cause.

> The Radiologist agent reasons about symptom patterns that suggest imaging findings. It does **not** analyze raw images such as MRI or X-ray files.

---

## 4. System architecture

```
+---------------------------------------------------------------+
|                    React 18 Frontend  :3000                   |
|   Login | Dashboard | New Case | Analysis | Review | History   |
|   Analytics | Knowledge Base | AI Agents | Settings | Support |
+------------------------------+--------------------------------+
                               | REST + JWT Bearer token
+------------------------------v--------------------------------+
|                    FastAPI Backend  :8000                     |
|                                                               |
|   NLP pipeline      Agents / Discussion engine    Fusion      |
|   (spaCy + HPO)     (5 specialists + Meta-Agent)  (scoring)   |
|                                                               |
|   Routes: auth, agents, dashboard, analytics, cases,          |
|           feedback, knowledge, agent_registry, newcase,       |
|           analysis, nlp                                       |
+------+---------------+----------------+-----------------+-----+
       |               |                |                 |
+------v-----+  +------v------+  +------v-------+  +------v------+
| PostgreSQL |  |  ChromaDB   |  |    Ollama    |  | External    |
| :5432      |  |  :8001      |  |  LLaMA3      |  | APIs        |
| (Docker)   |  |  (Docker)   |  |  :11434      |  | PubMed NCBI |
+------------+  +-------------+  +--------------+  +-------------+
```

---

## 5. Tech stack

**Frontend**
- React 18, React Router v6
- Recharts for charts
- Plain CSS with CSS variables (no UI framework)

**Backend**
- Python 3.13, FastAPI, Uvicorn
- SQLAlchemy ORM, Pydantic validation
- JWT authentication (python-jose) with bcrypt `4.0.1` password hashing

**AI and NLP**
- Ollama serving LLaMA3 (about 4.7 GB)
- spaCy for tokenization
- Human Phenotype Ontology (19,389 terms)
- pdfplumber, python-docx and pytesseract for file extraction

**Data**
- PostgreSQL 16 (Docker)
- ChromaDB (Docker)

**Medical sources**
- HPO (hpo.jax.org)
- Orphanet (orpha.net)
- PubMed via NCBI E-utilities (free, no API key)

---

## 6. Project structure

```
raredx-ai/
├── backend/
│   ├── main.py                    # FastAPI entry point, registers all routers
│   ├── config.py                  # Settings loaded from .env
│   ├── api/routes/
│   │   ├── auth.py                # Register, login, /me, change password
│   │   ├── agents.py              # POST /agents/analyze, saves results to DB
│   │   ├── agent_registry.py      # Agent monitoring, Ollama health check
│   │   ├── analysis.py            # Per-agent findings, summary, recommended tests
│   │   ├── analytics.py           # Accuracy, trends, specialties, insights
│   │   ├── cases.py               # Case CRUD, approve/reject, CSV/PDF export
│   │   ├── dashboard.py           # Stats, recent cases, activity, urgent, agent performance
│   │   ├── feedback.py            # Clinician corrections
│   │   ├── knowledge.py           # Diseases, HPO search, PubMed, sources
│   │   ├── newcase.py             # Symptom categories, file text extraction
│   │   └── nlp.py                 # Text-to-symptom extraction
│   ├── agents/
│   │   ├── base_agent.py          # Shared prompt building and Ollama calls
│   │   ├── gp_agent.py
│   │   ├── neurologist_agent.py
│   │   ├── geneticist_agent.py
│   │   ├── radiologist_agent.py
│   │   ├── immunologist_agent.py
│   │   ├── meta_agent.py          # Arbitration when consensus is low
│   │   └── discussion_engine.py   # Orchestrates rounds and consensus
│   ├── nlp/
│   │   ├── extractor.py           # Synonym mapping and HPO assignment
│   │   ├── hpo_loader.py          # Loads the HPO ontology into memory
│   │   ├── negation_detector.py   # "no seizures" -> negated
│   │   └── temporal_parser.py     # Onset age and progression
│   ├── fusion/
│   │   ├── decision_fusion.py     # Disease database and scoring algorithm
│   │   └── extra_diseases.py      # Additional disease profiles merged at startup
│   ├── database/
│   │   ├── models.py              # SQLAlchemy models (6 tables)
│   │   └── connection.py          # Engine, sessions, table creation
│   └── security/
│       ├── auth.py                # JWT creation, verification, hashing
│       └── anonymizer.py          # Removes identifiers from clinical text
├── frontend/
│   └── src/
│       ├── App.js                 # Routes
│       ├── PrivateRoute.jsx       # Redirects to /login if no token
│       ├── index.css              # Theme variables
│       ├── components/
│       │   ├── Sidebar.jsx
│       │   └── Topbar.jsx
│       └── pages/
│           ├── Login.jsx
│           ├── Dashboard.jsx
│           ├── NewCase.jsx
│           ├── Analysis.jsx
│           ├── Review.jsx
│           ├── CaseHistory.jsx
│           ├── Analytics.jsx
│           ├── KnowledgeBase.jsx
│           ├── AgentsPage.jsx
│           ├── Settings.jsx
│           └── Support.jsx
├── docker-compose.yml             # PostgreSQL and ChromaDB
├── start.ps1                      # One-command Windows startup
├── requirements.txt
├── .env                           # Local secrets (never commit)
└── README.md
```

---

## 7. Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Python | 3.13 | Create a virtual environment |
| Node.js | 18 or newer | Includes npm |
| Docker Desktop | Latest | Runs PostgreSQL and ChromaDB |
| Ollama | Latest | Hosts LLaMA3 locally |
| Tesseract OCR | Optional | Needed only for image OCR on uploaded scans |

**Hardware:** Intel Core i5 or equivalent, **8 GB RAM minimum (16 GB recommended)**, and at least 10 GB free disk for the LLaMA3 model. A GPU speeds up analysis but is not required.

---

## 8. Installation

### 8.1 Clone the repository

```powershell
git clone <your-repository-url>
cd raredx-ai
```

### 8.2 Backend setup

```powershell
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
```

> `bcrypt` must be pinned to `4.0.1` for compatibility with Python 3.13. It is already listed in `requirements.txt`.

### 8.3 Frontend setup

```powershell
cd frontend
npm install
cd ..
```

### 8.4 Pull the LLaMA3 model

```powershell
ollama pull llama3
```

This downloads about 4.7 GB once.

### 8.5 HPO data

`backend/nlp/hpo_loader.py` loads the HPO ontology into memory at startup. Check that file for the expected data location and make sure the HPO file is present there. On a successful load, the backend reports 19,389 terms.

---

## 9. Configuration

Create a `.env` file in the project root. The variable names below are an example, so match them to what `backend/config.py` reads:

```env
DATABASE_URL=postgresql://postgres:<password>@localhost:5432/raredx_db
SECRET_KEY=<generate-a-long-random-string>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
OLLAMA_URL=http://localhost:11434
```

The database user, password and name must match the values in `docker-compose.yml`.

Generate a strong secret key with:

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

**Never commit `.env`.** Make sure it is listed in `.gitignore`.

---

## 10. Running the project

### Option A: One command (Windows)

1. Open **Docker Desktop** and wait until it is running.
2. In PowerShell, from the project root:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser   # first time only
.\start.ps1
```

The script starts the containers, Ollama, the backend and the frontend in separate windows, then opens the browser.

### Option B: Manual start (four windows)

**Window 1: databases**
```powershell
docker compose up postgres chromadb -d
```

**Window 2: Ollama**
```powershell
ollama serve
```

**Window 3: backend**
```powershell
.\venv\Scripts\activate
cd backend
python -m uvicorn main:app --reload --port 8000
```

**Window 4: frontend**
```powershell
cd frontend
npm start
```

### Service addresses

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| Interactive API docs | http://localhost:8000/docs |
| PostgreSQL | localhost:5432 |
| ChromaDB | localhost:8001 |
| Ollama | localhost:11434 |

### Demo login

```
Email:    doctor@raredx.ai
Password: SecurePass123
```

Change these credentials before any shared or production use. New users can register from the Login page.

### Stopping

```powershell
docker compose down
```

Then close the backend, frontend and Ollama windows.

---

## 11. Using the application

1. **Sign in** at http://localhost:3000.
2. Click **New Case** and provide patient information in any of three ways:
   - **Symptom Selector:** pick from 58 symptoms across 8 categories.
   - **Clinical Notes:** type or paste notes; symptoms are detected live.
   - **File Upload:** upload a PDF, DOCX, TXT or image of a report.
3. Fill in the **Patient Context** panel: age range, sex, symptom onset, progression, priority, family history and consanguinity.
4. Click **Start AI Analysis**. The Analysis page shows the pipeline live. A full LLaMA3 analysis takes roughly 4 to 8 minutes.
5. On the **Review** page, check the Top-5 differential, the per-agent breakdown, and the recommended confirmatory tests.
6. Choose an action:
   - **Approve** if the diagnosis is correct.
   - **Correct the Diagnosis** and enter the right disease.
   - **Re-analyze** to run the pipeline again.
   - **Download PDF Report** for the record.
7. Check **Dashboard**, **Case History** and **Analytics**, which update from the saved results and your feedback.

> Uploading raw MRI, CT or X-ray images is not supported for diagnosis. Paste the radiologist's written report into the notes instead.

---

## 12. Application pages

| Page | Purpose |
|---|---|
| **Login** | Sign in or register |
| **Dashboard** | Metric cards, 7-day trend chart, disease distribution, agent performance, live activity, urgent cases |
| **New Case** | Patient intake with three input tabs and a context panel |
| **Analysis** | Live view of NLP extraction, agent rounds and consensus |
| **Review** | Top-5 differential, agent consensus, recommended tests, approve/correct/re-analyze, PDF export |
| **Case History** | Searchable case table with a five-tab detail modal and CSV/PDF export |
| **Analytics** | Accuracy, resolved cases, processing time and agent efficiency with date-range filters |
| **Knowledge Base** | Disease profiles, HPO explorer, live PubMed articles and data source status |
| **AI Agents** | Per-agent metrics, activity and Ollama/database health |
| **Settings** | Profile photo, password change, notification preferences, system info |
| **Support** | FAQs and contact form |

Analysis and Review are reached through the case workflow, so they are not listed in the sidebar.

---

## 13. API overview

All endpoints except login and register require the header `Authorization: Bearer <token>`. Full interactive documentation is at http://localhost:8000/docs.

| Group | Representative endpoints |
|---|---|
| **Auth** | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/change-password` |
| **NLP** | `POST /nlp/extract` |
| **New case** | `GET /newcase/symptom-categories`, `POST /newcase/extract-from-file` |
| **Agents** | `POST /agents/analyze`, `GET /agents/status`, `GET /agents/registry/*` |
| **Analysis** | `GET /analysis/agent-findings/{case_id}`, `GET /analysis/summary/{case_id}`, `POST /analysis/reanalyze` |
| **Dashboard** | `GET /dashboard/stats`, `/recent-cases`, `/activity`, `/urgent`, `/agent-performance` |
| **Cases** | `GET /cases/`, `GET /cases/{id}`, approve and reject actions, `DELETE /cases/{id}`, CSV export |
| **Analytics** | `GET /analytics/overview`, `/trends`, `/specialties`, `/agents`, `/insights` |
| **Knowledge** | `GET /knowledge/stats`, `/search`, `/diseases`, `/categories`, `/pubmed`, `/sources`, `/hpo/search` |
| **Feedback** | `POST /feedback/submit`, `GET /feedback/stats` |

---

## 14. Database schema

PostgreSQL holds six tables. They are created automatically when the backend starts and connects.

| Table | Stores |
|---|---|
| `users` | Doctor accounts: email, hashed password, name, role |
| `cases` | Each patient case: symptoms, HPO codes, onset, family history, status |
| `diagnoses` | Final Top-5 list, uncertainty flag, clinician approval, notes |
| `agent_outputs` | Each agent's Top-3, confidence and notes per round |
| `feedback` | Clinician corrections and whether Top-1 was correct |
| `audit_logs` | Timestamped record of every clinical action |

```
users ──< cases ──1:1── diagnoses
            |
            ├──< agent_outputs
            ├──1:1── feedback
            └──< audit_logs
```

---

## 15. Decision fusion algorithm

Each candidate disease is scored against the patient's features:

```
Score(D) = (KeywordScore x 0.6 + MustHaveRatio x 0.4)
           + OnsetBonus      (+0.15 if onset age matches)
           + FamilyBonus     (+0.10 if family history is positive)
           - ExclusionPenalty (-2.0 per contradicting symptom)
```

1. If none of a disease's must-have symptoms are present, its score is 0.
2. Negated symptoms reduce keyword credit.
3. Scores are normalized to a 0 to 99% confidence range.
4. Ranks 1 to 5 are discounted by `[1.0, 0.75, 0.55, 0.40, 0.28]`.
5. A case is flagged as **uncertain** when the top confidence is below 40%.

Disease profiles live in `backend/fusion/decision_fusion.py`, with extras in `extra_diseases.py`. Each profile contains an ORPHA code, category, must-have symptoms, keywords, exclusion symptoms and typical onset ages.

---

## 16. Testing the system

There is no automated test suite yet. Testing is done through the application with prepared patient scenarios.

**Quick smoke test**

1. Confirm all services are running (see [Running the project](#10-running-the-project)).
2. Open http://localhost:3000/new-case and choose **Clinical Notes**.
3. Paste:

```
8-year-old male with massive hepatomegaly and splenomegaly,
bone pain, anemia (hemoglobin 7.8 g/dL), thrombocytopenia
(platelets 68,000) and fatigue. Family history positive.
No seizures.
```

4. Set Age to Childhood, switch Family History on, and click **Start AI Analysis**.
5. On Review, **Gaucher Disease** should appear in the Top-5. Click **Approve**.
6. The Dashboard should now show 1 case, 1 approved case and populated charts.

**Broader evaluation:** write 20 to 25 scenarios covering the major disease categories (lysosomal, neurological, metabolic, muscular, renal, connective tissue and immune). For each one, record whether the expected disease was Top-1 and whether it appeared in the Top-5. Then compute:

```
Top-1 accuracy = cases with the correct disease at rank 1 / total cases x 100
Top-5 accuracy = cases with the correct disease in ranks 1-5 / total cases x 100
```

**Backend checks**

```powershell
# Syntax check a file
python -c "import ast; ast.parse(open('backend/api/routes/dashboard.py').read()); print('ok')"

# Check the API is responding
curl http://localhost:8000/docs
```

---

## 17. Performance

Results from the project's evaluation on **50 clinician-designed synthetic case scenarios** spanning the 30 disease profiles:

| Metric | Result |
|---|---|
| Top-1 accuracy | 62.4% |
| Top-3 accuracy | 78.6% |
| Top-5 accuracy | 87.2% |
| Mean Reciprocal Rank | 0.724 |
| Average analysis time (LLaMA3) | 6.8 minutes |
| Average analysis time (fallback mode) | 4.2 seconds |
| Meta-Agent activation rate | 34% of cases |
| Uncertainty flagging precision | 91.3% |

> These figures come from **synthetic** scenarios, not real patient records. Performance on real clinical data may differ and requires prospective validation.

---

## 18. Security and privacy

- **Local processing:** the LLM, database and vector store run on your own machine. No patient data is sent to a cloud AI service.
- **Authentication:** JWT bearer tokens with bcrypt-hashed passwords. Protected pages redirect to login when no token is present.
- **Anonymization:** an anonymizer module strips identifiers from clinical text before processing.
- **Audit logging:** every analysis, approval, correction and escalation is recorded.
- **External calls:** the only outbound request is the optional PubMed literature search, which sends disease names, not patient data.

This is HIPAA-aware by design, but the project has not undergone formal compliance certification. Do not use real patient data without proper institutional review and safeguards.

---

## 19. Troubleshooting

| Problem | Fix |
|---|---|
| `connection refused` on port 5432, or "Database connection failed" | PostgreSQL is not running. Start Docker Desktop, then `docker compose up postgres chromadb -d`. This also makes the Dashboard show all zeros. |
| `connection refused` on port 11434 | Run `ollama serve` in its own window. |
| Port 8000 or 3000 already in use | `netstat -ano \| findstr :8000`, then `taskkill /PID <pid> /F`. |
| `start.ps1` will not run | `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`, then retry. |
| `venv` not found | `python -m venv venv`, activate it, then `pip install -r requirements.txt`. |
| bcrypt or password hashing errors | `pip install bcrypt==4.0.1`. |
| `useRef is not defined` (React) | Add `useRef` to the React import at the top of that file. |
| Blank frontend page | Open the browser console (F12) and check for import errors. |
| Dashboard shows 0 after analysis | Confirm the case was saved: check the backend log, then query `SELECT COUNT(*) FROM cases;`. |
| Analysis is very slow | Expected with LLaMA3 on CPU. Close other heavy apps or use a GPU. |
| Image OCR fails | Install Tesseract OCR and make sure it is on your PATH. |

---

## 20. Limitations

- Covers **30 diseases** out of more than 7,000 known rare diseases.
- Evaluated on synthetic cases only; no real patient validation yet.
- Text and symptom based. It does not interpret raw medical images or genomic data.
- Full LLaMA3 analysis takes several minutes, which is unsuitable for emergencies.
- Accuracy depends on the quality and completeness of the symptoms entered.
- Single-user local deployment; no multi-hospital or multi-tenant support.
- English only.

---

## 21. Roadmap

- Expand the knowledge base to 300+ rare diseases
- Retrieval-augmented generation using ChromaDB for literature-grounded explanations
- Genomic variant integration for combined phenotype and genotype reasoning
- DICOM and imaging report parsing
- HL7 FHIR integration for EHR connectivity
- Automated test suite and CI
- Mobile-friendly point-of-care interface
- Multi-language support
- Prospective clinical validation with rare disease referral centers

---

## 22. Team

**Final-year B.E. project, Department of Computer Science and Engineering (Data Science), ATME College of Engineering, Mysuru, Karnataka, India** (affiliated to Visvesvaraya Technological University)

| Name | Role |
|---|---|
| Mohan Kumar N | System architecture, backend, AI agent orchestration |
| Nithin N | Frontend development and integration |
| Pratheek C S | NLP pipeline, HPO integration, disease knowledge base |
| Harshitha G | Evaluation, performance analysis, literature review |

**Project guide:** Mrs. Madhu Nagaraj, Assistant Professor, Department of CSE (Data Science)

---

## 23. Acknowledgements

- [Human Phenotype Ontology](https://hpo.jax.org) for standardized phenotype terms
- [Orphanet](https://www.orpha.net) for rare disease reference data
- [PubMed / NCBI E-utilities](https://www.ncbi.nlm.nih.gov/home/develop/api/) for literature search
- [Ollama](https://ollama.com) and Meta's LLaMA3 for local language model inference
- [spaCy](https://spacy.io), [FastAPI](https://fastapi.tiangolo.com), [React](https://react.dev) and [Recharts](https://recharts.org)

---

<p align="center"><b>RareDx AI</b>: reducing the rare disease diagnostic odyssey from years to minutes.</p>

