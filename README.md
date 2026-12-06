\# RepoChat – AI-Powered Codebase Understanding Agent



RepoChat is an AI-powered codebase understanding application that helps developers understand unfamiliar codebases by uploading a ZIP repository and asking questions in natural language.



Powered by Google Gemini AI, RepoChat analyzes project files, explains code functionality, identifies important components, and provides source file references with line numbers.



\## Features



\- \*\*Repository Upload:\*\* Upload project repositories in ZIP format.

\- \*\*Automatic Extraction:\*\* Extracts and processes source code files.

\- \*\*AI-Powered Q\&A:\*\* Ask questions about your codebase using Google Gemini AI.

\- \*\*Code Understanding:\*\* Understand project architecture, functionality, and technologies.

\- \*\*Source Citations:\*\* Get file names and line-number references in AI responses.

\- \*\*Code Explorer:\*\* Browse repository files and view source code.

\- \*\*Line Highlighting:\*\* Navigate directly to cited source lines.

\- \*\*Markdown Responses:\*\* Read structured AI answers with headings, lists, and code blocks.

\- \*\*Chat History:\*\* Save, search, rename, and delete conversations.

\- \*\*Export Conversations:\*\* Download chat history as TXT or Markdown.

\- \*\*Copy Answers:\*\* Copy AI-generated responses easily.



\## Technology Stack



\### Frontend

\- React

\- Vite

\- JavaScript

\- CSS

\- React Markdown

\- Lucide React



\### Backend

\- Python

\- FastAPI

\- Uvicorn



\### AI Integration

\- Google Gemini AI

\- Google Gen AI SDK



\## Project Structure



```text

RepoChat/

├── backend/

│   ├── main.py

│   ├── requirements.txt

│   ├── .env

│   └── uploads/

│

├── frontend/

│   ├── src/

│   │   ├── App.jsx

│   │   ├── App.css

│   │   └── main.jsx

│   ├── package.json

│   └── index.html

│

└── README.md

```



\## Installation and Setup



\### 1. Clone the repository



```bash

git clone YOUR\_GITHUB\_REPOSITORY\_URL

cd repochat

```



\### 2. Backend Setup



```bash

cd backend

python -m venv venv

venv\\Scripts\\activate

pip install -r requirements.txt

```



Create a `.env` file inside the backend folder:



```env

GEMINI\_API\_KEY=your\_google\_gemini\_api\_key

```



Start the backend:



```bash

uvicorn main:app --reload

```



Backend URL: http://127.0.0.1:8000



API Documentation: http://127.0.0.1:8000/docs



\### 3. Frontend Setup



Open another terminal:



```bash

cd frontend

npm install

npm run dev

```



Open the frontend URL displayed in the terminal, usually:



http://localhost:5173



\## How to Use



1\. Start the backend and frontend.

2\. Open RepoChat in your browser.

3\. Upload a ZIP file containing a code repository.

4\. Wait for the repository extraction to complete.

5\. Ask questions about the uploaded codebase.

6\. Explore source files and follow citations to understand the code.



\## Security



\- Gemini API keys should be stored in environment variables.

\- Never commit `.env` files or API keys to GitHub.

\- Uploaded repositories are processed by the backend.



\## Future Enhancements



\- Support for direct GitHub repository URLs.

\- Advanced code search and retrieval.

\- Repository architecture visualization.

\- AI-powered bug detection and suggestions.

\- Online deployment.



\## Author



Developed as an AI and software engineering portfolio project.



\*\*RepoChat – Understand Your Codebase with AI.\*\*



