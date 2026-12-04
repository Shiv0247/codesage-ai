
# 🚀 CodeSage AI – AI-Powered Code Review Platform

CodeSage AI is an AI-powered web application that analyzes Python source code, identifies potential bugs and security issues, evaluates code quality, and provides intelligent suggestions for improvement.

## ✨ Features

- 🤖 AI-powered code review
- 🔍 Static code analysis
- 🔐 Security issue detection
- 📊 Code quality scoring
- 🧠 AI-generated code improvement suggestions
- 📈 Code complexity analysis
- 📋 Review history with search and filters
- 📄 Downloadable PDF review reports
- 📊 Dashboard analytics and visualizations
- 👤 User authentication and profile management

## 🛠️ Technologies Used

| Category | Technologies |
|---|---|
| Programming Language | Python |
| Backend | Django, Django REST Framework |
| Frontend | HTML, CSS, JavaScript |
| Database | PostgreSQL |
| Authentication | JWT |
| AI Integration | GLM API |
| PDF Generation | ReportLab |
| Version Control | Git, GitHub |

## 📁 Project Structure

```text
codesage-ai/
├── accounts/
├── analyzer/
├── config/
├── dashboard/
├── reviews/
├── static/
│   ├── css/
│   └── js/
├── templates/
├── manage.py
├── requirements.txt
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Shiv0247/codesage-ai.git
cd codesage-ai
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

### 3. Activate the environment

Windows:

```bash
venv\Scripts\activate
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure environment variables

Create a `.env` file in the project root and configure the required settings, including your Django secret key, database credentials, and AI API key.

Never upload your `.env` file or API keys to GitHub.

### 6. Apply database migrations

```bash
python manage.py migrate
```

### 7. Run the development server

```bash
python manage.py runserver
```

Open:

http://127.0.0.1:8000/

## 📊 Main Modules

- **Authentication:** User login and profile management.
- **Code Review:** AI-based code analysis and recommendations.
- **Complexity Analysis:** Measures code structure and complexity.
- **Review History:** Stores and manages previous code reviews.
- **Analytics Dashboard:** Displays code review statistics.
- **PDF Reports:** Generates downloadable code review reports.

## 🎯 Project Objective

The objective of CodeSage AI is to simplify code review by combining static analysis techniques with AI-powered recommendations, helping developers write cleaner, safer, and more maintainable code.

## 🔮 Future Enhancements

- Support for additional programming languages.
- Advanced code quality metrics.
- Team collaboration and shared reviews.
- Cloud deployment.
- CI/CD integration.

## 👨‍💻 Developer

**Shiv0247**

GitHub: https://github.com/Shiv0247

---

⭐ If you find this project interesting, consider giving the repository a star!
