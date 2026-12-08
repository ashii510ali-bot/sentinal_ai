# SentinelAI
### AI-Powered Cybersecurity & Security Operations Platform

SentinelAI is an AI-powered cybersecurity and Security Operations Center (SOC) platform designed to help users detect potential cyber threats, analyze suspicious activity, manage security alerts, and support security investigations through specialized AI agents.

The platform combines rule-based security checks with AI-powered analysis to provide risk assessments and actionable security insights.

**Repository:** https://github.com/ashii510ali-bot/sentinal_ai

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [AI Agents](#ai-agents)
- [Dashboards and Modules](#dashboards-and-modules)
- [Threat Detection Workflow](#threat-detection-workflow)
- [Risk Assessment](#risk-assessment)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [Environment Configuration](#environment-configuration)
- [Security](#security)
- [Testing](#testing)
- [Future Improvements](#future-improvements)
- [Project Status](#project-status)

---

## Project Overview

Cybersecurity teams receive large amounts of security information, suspicious URLs, phishing emails, alerts, and potentially harmful messages.

Manually analyzing all this information can take time and make it difficult to prioritize threats.

SentinelAI aims to simplify this process through:

- Automated security scanning.
- AI-powered threat analysis.
- Specialized cybersecurity AI agents.
- Centralized security alert management.
- SOC investigation support.
- Security reporting and analytics.

The platform is designed for cybersecurity learners, security analysts, SOC teams, and organizations interested in AI-assisted security operations.

## Key Features

### 1. Multi-Type Security Scanning

SentinelAI supports three main scan types:

**URL Security Scanning**
- Analyzes suspicious URLs.
- Checks for suspicious URL patterns.
- Identifies shortened URLs.
- Detects potentially suspicious domains and URL structures.
- Produces a rule-based risk assessment.
- Sends eligible scans for AI analysis.

**Email Security Scanning**
- Analyzes potentially malicious emails.
- Detects suspicious language and phishing indicators.
- Examines supplied email headers.
- Considers sender and authentication evidence when available.
- Supports AI-powered phishing analysis.

**Message Security Scanning**
- Analyzes suspicious messages.
- Detects urgency, credential requests, and potential social engineering.
- Identifies suspicious payment-related instructions.
- Supports AI-powered phishing assessment.

### 2. AI-Powered Security Analysis

- Specialized agents analyze security-related tasks.
- AI findings complement rule-based detection.
- Risk scores and confidence values are considered.
- Low-confidence AI results can require additional review.
- Analysis results can be stored with the related security records.

### 3. Security Alert Management

- Centralized security alerts.
- Severity-based prioritization.
- Alert investigation and status management.
- Association between alerts and related security scans.
- Support for SOC analyst workflows.

### 4. AI Agent Task Management

- Centralized AI agent execution.
- Sequential background task processing.
- Pending, running, completed, and failed task states.
- Execution results and error tracking.
- Association between agent runs and related security records.

### 5. Threat Intelligence

- Security indicator management.
- Association of indicators with security scans.
- Threat investigation support.
- Access to related threat information.

### 6. Security Reports and Analytics

- Security report generation.
- AI-assisted report analysis.
- Scan and alert summaries.
- Security activity trends.
- Report history and report downloads.

---

## AI Agents

SentinelAI uses specialized AI agents. Each agent has a defined cybersecurity responsibility.

| AI Agent | Main Purpose |
|---|---|
| Threat Detection Agent | Analyzes URLs and potential threats |
| Phishing Detection Agent | Analyzes suspicious emails and messages |
| Incident Response Agent | Supports incident assessment and response planning |
| Log Analysis Agent | Helps analyze security logs and identify suspicious activity |
| Vulnerability Assessment Agent | Supports vulnerability analysis and security assessment |
| SOC Assistant Agent | Provides SOC assistance, security analysis, and report support |

### 1. Threat Detection Agent

**Purpose:** Identify and analyze potentially malicious URLs and other supported threat indicators.

Responsibilities:
- Analyze URL-related evidence.
- Examine suspicious URL patterns.
- Evaluate available scan findings.
- Produce AI-based risk scores and confidence.
- Explain potential security concerns.
- Support threat assessment.

The agent should only make claims supported by the evidence supplied to it.

### 2. Phishing Detection Agent

**Purpose:** Identify potential phishing and social engineering attempts.

Responsibilities:
- Analyze email and message content.
- Identify suspicious requests for passwords or OTPs.
- Detect urgency and manipulation indicators.
- Analyze available sender and email-header evidence.
- Assess potential credential theft and payment fraud.
- Provide findings, confidence, and review recommendations.

### 3. Incident Response Agent

**Purpose:** Help SOC analysts understand and respond to security incidents.

Responsibilities:
- Assess incident type and potential attack techniques.
- Identify affected users and systems when evidence is available.
- Evaluate potential business impact.
- Analyze available evidence of unauthorized access.
- Identify possible data exposure concerns.
- Suggest containment, investigation, and recovery actions.

The agent provides recommendations; it does not replace human incident-response decisions.

### 4. Log Analysis Agent

**Purpose:** Support analysis of system and security logs.

Responsibilities:
- Examine supplied log information.
- Identify unusual or suspicious activity.
- Highlight possible authentication anomalies.
- Summarize relevant security events.
- Support further SOC investigation.

### 5. Vulnerability Assessment Agent

**Purpose:** Support security and vulnerability assessment.

Responsibilities:
- Analyze supplied vulnerability information.
- Explain potential security weaknesses.
- Help prioritize identified vulnerabilities.
- Describe potential impact.
- Suggest remediation and mitigation measures.

### 6. SOC Assistant Agent

**Purpose:** Act as an AI-assisted support agent for Security Operations Center workflows.

Responsibilities:
- Assist with security-related questions.
- Summarize supplied security information.
- Support SOC investigation workflows.
- Analyze security report context.
- Generate report-oriented security insights.
- Help analysts understand security findings.

---

## Dashboards and Modules

SentinelAI organizes security information into role-oriented dashboards and functional modules.

### 1. User Dashboard

Designed to give users access to their security activities.

Main capabilities:
- Submit URL scans.
- Submit email scans.
- Submit suspicious messages.
- View personal scan history.
- Review scan results and risk levels.
- View relevant security alerts.

### 2. Admin Dashboard

Designed for administrative oversight and platform management.

Main capabilities:
- Administrative overview.
- Organization-related information.
- User and role management.
- Security activity visibility.
- AI agent activity monitoring.
- Access to administrative modules.

### 3. SOC Dashboard

Designed for security operations and analyst workflows.

Main capabilities:
- Security alert monitoring.
- Threat visibility.
- Scan and investigation information.
- Security incident workflows.
- AI agent activity.
- SOC operational insights.

### 4. Reports & Analytics

Provides a centralized view of security reporting.

Main capabilities:
- Generate security reports.
- Select report categories and formats.
- Select reporting periods.
- View report history.
- Review AI-assisted report analysis.
- Download completed reports.

### 5. Security Alerts

Provides a centralized place to review security alerts.

Main capabilities:
- View security alerts.
- Review alert severity.
- Access related scan information.
- Support investigation and response workflows.

### 6. Threat Intelligence

Supports the management and investigation of security indicators.

Main capabilities:
- View threat indicators.
- Review indicator details.
- Access related security information.
- Support threat investigation workflows.

### 7. Threat Investigations

Supports SOC investigation activities.

Main capabilities:
- Investigate security indicators.
- Review available threat evidence.
- Use AI agent assistance.
- Support investigation workflows.

### 8. AI Agent Runs

Provides visibility into AI agent task execution.

Main capabilities:
- View agent execution records.
- Track task status.
- Review task results.
- Identify failed executions.
- Monitor execution information.

---

## Threat Detection Workflow

A typical security scan follows this workflow:

1. A user submits a URL, email, or message.
2. The backend validates the scan request.
3. Rule-based checks analyze available input.
4. A risk score and security findings are generated.
5. Eligible tasks are submitted to the AI agent queue.
6. The appropriate specialized AI agent analyzes the supplied evidence.
7. The backend combines supported rule-based and AI assessment results.
8. Relevant security alerts are created or updated.
9. Results are stored in PostgreSQL.
10. Users and SOC analysts can review the results through their dashboards.

---

## Risk Assessment

SentinelAI uses a numerical risk scoring system.

| Risk Score | Risk Level |
|---|---|
| 0–14 | Safe |
| 15–34 | Low |
| 35–54 | Medium |
| 55–79 | High |
| 80–100 | Critical |

### Combined Rule-Based and AI Assessment

For supported phishing and threat-detection assessments, the platform uses a weighted approach:

- Rule-based assessment: 45%
- AI assessment: 55%

The AI confidence threshold is 50%.

When AI confidence is below the threshold, the system can retain the rule-based score and require additional review.

The existing rule-based score acts as a risk floor so AI analysis cannot automatically downgrade the original risk assessment.

The platform also supports review requirements for uncertain or potentially suspicious evidence.

---

## System Architecture

SentinelAI is organized into frontend, backend, database, and AI service components.

```mermaid
flowchart TD
    A[User / SOC Analyst / Admin] --> B[React Frontend]
    B --> C[Express Backend API]
    C --> D[Authentication and Authorization]
    C --> E[Security Scanning]
    C --> F[AI Agent Queue]
    E --> G[PostgreSQL Database]
    F --> H[AI Agent Orchestrator]
    H --> I[Threat Detection Agent]
    H --> J[Phishing Detection Agent]
    H --> K[Incident Response Agent]
    H --> L[Log Analysis Agent]
    H --> M[Vulnerability Assessment Agent]
    H --> N[SOC Assistant Agent]
    H --> O[AI Service / Model Integration]
    O --> H
    H --> G
    G --> C
    C --> B
```

### Frontend

Responsible for:
- User interfaces.
- Dashboards.
- Security scan forms.
- Results visualization.
- Alerts and reporting interfaces.

### Backend

Responsible for:
- REST API endpoints.
- Authentication and authorization.
- Scan processing.
- Security alert management.
- AI task orchestration.
- Report management.
- Database operations.

### Database

PostgreSQL stores application information, including:
- Users and organizations.
- Scan history.
- Security alerts.
- AI agent runs.
- Threat intelligence records.
- Security reports.
- Investigation-related information.

### AI Service

Provides the AI model integration used for specialized security analysis.

The project has used local Ollama model integration during development.

---

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React |
| Frontend Tooling | Vite |
| Styling | Tailwind CSS |
| Backend | Node.js |
| API Framework | Express.js |
| Database | PostgreSQL |
| AI Model Integration | Ollama |
| AI Model Used During Development | Qwen 2.5 3B |
| Authentication | JWT-based authentication |
| Password Security | bcrypt |
| Background Processing | Sequential AI Agent Queue |

---

## Project Structure

The repository contains three main application directories:

```text
SentinelAI/
│
├── ai-service/
│   └── AI model integration and related service files
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   │   ├── agents/
│   │   ├── agentQueue.js
│   │   └── agentOrchestrator.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── ...
│   └── package.json
│
├── .gitignore
└── README.md
```

*This is a high-level structure; actual folders and filenames may vary with the current implementation.*

---

## Installation and Setup

### Prerequisites

Install the following before running the project:

- Git
- Node.js and npm
- PostgreSQL
- Ollama, if using the local Ollama model integration
- Python or other AI-service runtime requirements, depending on the `ai-service` implementation

### 1. Clone the Repository

```bash
git clone https://github.com/ashii510ali-bot/sentinal_ai.git
cd sentinal_ai
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a local `.env` file using the configuration in `.env.example`.

Start the backend using its development script:

```bash
npm run dev
```

### 3. Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite in the terminal.

### 4. Database Setup

- Install and start PostgreSQL.
- Create the SentinelAI database.
- Configure database connection settings in the backend environment file.
- Apply the project's database schema and migrations before starting the application.

### 5. AI Service Setup

The AI service requires its corresponding runtime and dependencies.

Follow the setup instructions and configuration files inside the `ai-service/` directory.

If using Ollama, install the required model and ensure the Ollama service is available to the backend/AI integration.

---

## Environment Configuration

Sensitive configuration must be stored in local environment files.

Typical configuration categories include:

- PostgreSQL database connection.
- Backend port.
- JWT authentication secret.
- AI service URL.
- AI model configuration.
- Other service-specific credentials.

Use the supplied example environment files as the source of truth for the actual variable names.

**Important security rules:**

- Never upload `.env` files.
- Never publish database passwords.
- Never expose JWT secrets.
- Never commit API keys or private credentials.
- Use `.env.example` with placeholder values only.

---

## Security

SentinelAI includes security-related application controls such as:

- JWT-based authentication.
- Password hashing.
- Role-based access control.
- Protected API routes.
- Input validation.
- Security scanning and alert workflows.
- Environment-based secret configuration.

AI-generated analysis is intended to support security decisions and should be reviewed by qualified analysts where necessary.

---

## Testing

The project has undergone development and functional testing.

Testing areas include:

- URL scanning.
- Email scanning.
- Message scanning.
- Rule-based risk assessment.
- AI-powered security analysis.
- AI agent task processing.
- Security alert workflows.
- Dashboard data retrieval.
- Role-based access.
- Threat intelligence and investigation workflows.
- Reports and analytics.

Test results should be evaluated in the context of the configured local environment and database.

---

## Future Improvements

Potential areas for future development include:

- Advanced threat intelligence integrations.
- More extensive security log ingestion.
- Additional AI security agents.
- Automated incident-response integrations.
- Advanced threat correlation.
- Expanded reporting and visualization.
- Docker-based deployment.
- Cloud deployment and scalability improvements.

---

## Project Status

**Status:** Completed development and functional testing for the current project scope.

SentinelAI is an AI and cybersecurity portfolio project demonstrating how specialized AI agents can support security scanning, threat analysis, and SOC operations.

---

## License

No open-source license has been specified yet.

Until a license is added to this repository, all rights remain with the copyright holder. Do not assume the code is available for unrestricted reuse.

---

## Author

**GitHub:** [@ashii510ali-bot](https://github.com/ashii510ali-bot)

**Project Repository:** [SentinelAI](https://github.com/ashii510ali-bot/sentinal_ai)

---

*SentinelAI — Bringing AI-powered intelligence to cybersecurity operations.*