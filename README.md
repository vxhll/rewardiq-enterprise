
# 🎯 RewardIQ

### AI-Powered Employee Rewards & Recognition Platform

<p align="center">
  <strong>Recognize Better. Engage Smarter. Automate More.</strong>
</p>

<p align="center">
  An intelligent employee rewards platform combining AI-powered personalization, automated HR workflows, and actionable workforce analytics.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/AI-Google_Gemini-8E75B2?style=flat-square" alt="Google Gemini" />
  <img src="https://img.shields.io/badge/Automation-Node--Cron-orange?style=flat-square" alt="Node Cron" />
  <img src="https://img.shields.io/badge/Styling-Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Containerization-Docker-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
</p>

---

## ✨ Overview

**RewardIQ** is an AI-powered employee rewards and recognition platform designed to transform traditional employee engagement into an intelligent and automated experience.

It enables HR teams to manage employees, personalize reward recommendations, monitor engagement, automate repetitive workflows, and make data-driven decisions through interactive analytics.

### 💡 Why RewardIQ?

- 🧠 **Intelligent Recommendations** – Personalized rewards based on employee preferences and redemption behavior.
- ⚙️ **Workflow Automation** – Automated monitoring of budgets, reward expiry, and employee engagement.
- 📊 **Workforce Analytics** – Interactive insights into employee participation and reward utilization.
- 🤖 **AI Assistant** – AI-assisted support for HR-related queries.
- 🎯 **Campaign Management** – Centralized management of employee engagement campaigns.

---

## 📸 Platform Modules

| Module | Description |
|:---|:---|
| 📊 Dashboard | Employee statistics, campaign performance, and key metrics |
| 👥 Employees | Employee profiles, departments, points, and engagement |
| 🎁 Rewards Catalogue | Reward discovery, management, and redemption |
| 🧠 AI Recommendations | Personalized reward suggestions |
| 🎯 Campaigns | Campaign creation, participation, and budget tracking |
| ⚙️ Automation Center | Scheduled workflows and automated alerts |
| 📈 Analytics | Department-wise and campaign-wise insights |
| 🤖 AI Assistant | AI-powered HR assistance |
| 🔔 Notifications | Automated alerts and activity tracking |
| ⚙️ Settings | Platform configuration |

---

## 🚀 Core Features

### 🧠 01. AI-Powered Reward Recommendations

RewardIQ implements a hybrid recommendation approach combining deterministic scoring with LLM-assisted enhancement.

**Recommendation factors:**

- Employee reward preferences.
- Available points balance.
- Previous redemption history.
- Department-wise reward popularity.

**Recommendation Workflow:**

```text
Employee Data
     ↓
Recommendation Scoring
     ↓
Reward Ranking
     ↓
Google Gemini Enhancement
     ↓
Personalized Recommendations
```

The recommendation engine evaluates employee-specific information to identify suitable rewards and helps HR teams make more relevant recognition decisions.

### ⚙️ 02. Automation Center

The Automation Center is one of RewardIQ's core components. It automates repetitive HR monitoring activities using scheduled background jobs powered by **Node-Cron**.

#### Automated Workflows

| Automation | Function |
|:---|:---|
| 💰 Budget Monitoring | Tracks campaign spending and budget thresholds |
| ⏳ Expiry Alerts | Identifies rewards approaching expiration |
| 📉 Engagement Monitoring | Detects employees with low engagement |
| 🎯 Recommendation Engine | Refreshes personalized recommendations |
| 📅 Weekly Reports | Generates scheduled weekly reports |

#### Automation Rules

- 🟡 **80% Budget Utilization:** Generates a warning notification.
- 🔴 **90% Budget Utilization:** Generates a critical alert.
- ⏳ **Reward Expiry:** Identifies rewards expiring within 7 days.
- 📉 **Low Engagement:** Identifies employees with engagement below 70%.
- 🎁 **Unused Points:** Identifies employees with unused points of 3,500 or more.
- 🔔 **Notification Deduplication:** Prevents duplicate notifications.
- 📋 **Audit Logs:** Maintains automation execution history.
- ▶️ **Manual Execution:** Allows administrators to trigger workflows through Run Now.

#### Scheduled Execution

| Scheduled Job | Frequency |
|:---|:---|
| Budget Monitoring | Every hour |
| Expiry Alerts | Daily – 9:00 AM |
| Engagement Monitoring | Daily – 9:15 AM |
| Recommendation Engine | Daily – 9:30 AM |
| Weekly Reports | Monday – 8:30 AM |

<p align="center">
  <img src="https://img.shields.io/badge/Scheduler-Node--Cron-orange?style=for-the-badge" alt="Node Cron Scheduler" />
  <img src="https://img.shields.io/badge/Timezone-Asia%2FKolkata-blue?style=for-the-badge" alt="Timezone" />
</p>

### 📊 03. Analytics & Insights

- Department-wise redemption analysis.
- Employee engagement monitoring.
- Campaign budget utilization.
- Reward popularity analysis.
- Interactive charts and visual reporting.
- Data-driven insights for HR administrators.

### 👥 04. Employee Management

- Centralized employee records.
- Employee profile management.
- Department-wise organization.
- Employee points tracking.
- Employment status monitoring.
- Individual redemption history.

### 🎁 05. Rewards & Campaign Management

- Centralized rewards catalogue.
- Reward availability and points tracking.
- Campaign creation and management.
- Campaign participation monitoring.
- Budget utilization tracking.
- Reward redemption management.

### 🤖 06. AI Assistant & Notifications

- AI-assisted HR queries.
- Automated budget alerts.
- Reward expiration notifications.
- Employee engagement alerts.
- Automation execution tracking.
- Notification history and audit logs.

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    A["HR Administrator"] --> B["React Frontend"]
    B --> C["Express Backend"]

    C --> D["Employee Management"]
    C --> E["Rewards & Campaigns"]
    C --> F["Analytics"]

    D --> G[("SQLite Database")]
    E --> G
    F --> G

    G --> H["AI Recommendation Engine"]
    H --> I["Google Gemini API"]

    G --> J["Automation Center"]
    J --> K["Node-Cron Scheduler"]
    K --> L["Notifications & Audit Logs"]

    I --> M["Personalized Recommendations"]
    L --> N["Automated HR Alerts"]
```

---

## 🔄 AI & Automation Workflow

### AI Recommendation Pipeline

```mermaid
flowchart LR
    A["Employee Data"] --> B["Data Processing"]
    B --> C["Scoring Engine"]
    C --> D["Reward Ranking"]
    D --> E["Gemini Enhancement"]
    E --> F["Personalized Rewards"]
```

### Automation Pipeline

```mermaid
flowchart TD
    A["Node-Cron Scheduler"] --> B["Scheduled Job Execution"]
    B --> C["Retrieve Database Records"]
    C --> D["Evaluate Business Rules"]
    D --> E{"Condition Met?"}
    E -->|Yes| F["Generate Notification"]
    E -->|No| G["Continue Monitoring"]
    F --> H["Deduplication Check"]
    H --> I["Save Notification & Audit Log"]
    G --> J["Next Scheduled Execution"]
    I --> J
```

---

## 🛠️ Technology Stack

<p align="center">
  <img src="https://skillicons.dev/icons?i=react,ts,vite,tailwind,nodejs,express,sqlite,docker,git,github" alt="Technology Stack" />
</p>

| Category | Technologies |
|:---|:---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS v4 |
| Backend | Node.js, Express.js |
| Database | SQLite |
| AI Integration | Google Gemini API |
| Automation | Node-Cron |
| Data Visualization | Recharts |
| Icons | Lucide React |
| Containerization | Docker |
| Version Control | Git, GitHub |

---

## 📊 Demo Dataset

RewardIQ includes a seeded demonstration dataset for showcasing and testing platform functionality.

<p align="center">
  <img src="https://img.shields.io/badge/Employees-300-2563EB?style=for-the-badge" alt="300 Employees" />
  <img src="https://img.shields.io/badge/Active-267-16A34A?style=for-the-badge" alt="267 Active" />
  <img src="https://img.shields.io/badge/Rewards-4-F59E0B?style=for-the-badge" alt="4 Rewards" />
  <img src="https://img.shields.io/badge/Campaigns-3-8B5CF6?style=for-the-badge" alt="3 Campaigns" />
</p>

| Metric | Value |
|:---|---:|
| Total Employees | 300 |
| Active Employees | 267 |
| On Leave | 20 |
| Inactive | 13 |
| Rewards | 4 |
| Campaigns | 3 |
| Redemptions | 100 |
| Total Reward Budget | ₹2,25,000 |
| Amount Spent | ₹77,000 |

> Note: These are demonstration dataset figures, not live organizational statistics.

---

## 💻 Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Docker (optional)
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd rewardiq
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root.

```env
GEMINI_API_KEY=your_gemini_api_key
```

Use the exact environment variable names expected by your backend configuration.

### 4. Start the Development Server

```bash
npm run dev
```

Open the application:

**http://localhost:3000**

### 🐳 Docker Setup

Build the Docker image:

```bash
docker build -t rewardiq-app .
```

Run the container:

```bash
docker run -d -p 3001:3000 --name rewardiq-app rewardiq-app
```

Access the application:

**http://localhost:3001**

---

## 🔐 Security & Reliability

- Server-side AI API integration.
- Environment-based API key configuration.
- Persistent SQLite database.
- Automated notification deduplication.
- Automation execution history.
- Audit logging for operational visibility.

---

## 🔮 Future Enhancements

- Advanced predictive employee engagement analytics.
- RAG-powered HR assistant.
- Role-based access control.
- HRMS platform integrations.
- Email and messaging-based notifications.
- Advanced machine learning recommendation models.
- Multi-tenant enterprise architecture.

---

## 👨‍💻 Developer

<p align="center">
  <img src="https://img.shields.io/badge/Developed%20By-Vishal%20J-0D1117?style=for-the-badge" alt="Developed by Vishal J" />
</p>

<p align="center">
  <strong>Artificial Intelligence & Data Science Engineer</strong>
</p>

<p align="center">
  <a href="https://github.com/vxhll">
    <img src="https://img.shields.io/badge/GitHub-vxhll-181717?style=for-the-badge&logo=github" alt="GitHub" />
  </a>
  <a href="https://www.linkedin.com/in/vishal-j-btech">
    <img src="https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin" alt="LinkedIn" />
  </a>
  <a href="https://vxhll.github.io/">
    <img src="https://img.shields.io/badge/Portfolio-Visit-14B8A6?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Portfolio" />
  </a>
</p>

---

<p align="center">
  <h3 align="center">🎯 RewardIQ</h3>
  <p align="center">
    <strong>Recognize Better. Engage Smarter. Automate More.</strong>
  </p>
  <p align="center">
    Built with ❤️ using AI, Automation, and Modern Web Technologies.
  </p>
</p>
