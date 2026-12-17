# 🎯 RewardIQ

### AI-Powered Employee Rewards & Recognition Platform

\<p align="center">
&#x20; \<strong>Recognize Better. Engage Smarter. Automate More.\</strong>
\</p>

\<p align="center">
&#x20; An intelligent employee rewards platform that combines AI-powered personalization, automated HR workflows, and actionable workforce analytics.
\</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge\&logo=react\&logoColor=black)" />
&#x20; \<img src="[https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge\&logo=typescript\&logoColor=white)" />
&#x20; \<img src="[https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=nodedotjs&logoColor=white](https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge\&logo=nodedotjs\&logoColor=white)" />
&#x20; \<img src="[https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge&logo=sqlite&logoColor=white](https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge\&logo=sqlite\&logoColor=white)" />
\</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?style=flat-square](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?style=flat-square)" />
&#x20; \<img src="[https://img.shields.io/badge/Automation-Node--Cron-orange?style=flat-square](https://img.shields.io/badge/Automation-Node--Cron-orange?style=flat-square)" />
&#x20; \<img src="[https://img.shields.io/badge/Deployment-Docker-2496ED?style=flat-square&logo=docker&logoColor=white](https://img.shields.io/badge/Deployment-Docker-2496ED?style=flat-square\&logo=docker\&logoColor=white)" />
\</p>

---

## ✨ Overview

**RewardIQ** is an AI-powered employee rewards and recognition platform designed to transform traditional employee engagement into an intelligent, automated experience.

It helps HR teams manage employees, personalize rewards, monitor engagement, automate repetitive workflows, and make data-driven decisions through interactive analytics.

### 💡 What makes RewardIQ different?

- 🧠 **Intelligent Recommendations** – Personalized rewards based on employee preferences and redemption behavior.
- ⚙️ **Workflow Automation** – Automated monitoring of budgets, reward expiry, and employee engagement.
- 📊 **Workforce Analytics** – Interactive insights into employee participation and reward utilization.
- 🤖 **AI Assistant** – AI-assisted support for HR-related queries.

---

## 📸 Platform Highlights

| Module                | Description                                                |
| --------------------- | ---------------------------------------------------------- |
| 📊 Dashboard          | Employee statistics, campaign performance, and key metrics |
| 👥 Employees          | Employee profiles, departments, points, and engagement     |
| 🎁 Rewards Catalogue  | Reward discovery, management, and redemption               |
| 🧠 AI Recommendations | Personalized reward suggestions                            |
| 🎯 Campaigns          | Campaign creation, participation, and budget tracking      |
| ⚙️ Automation Center  | Scheduled workflows and automated alerts                   |
| 📈 Analytics          | Department-wise and campaign-wise insights                 |
| 🤖 AI Assistant       | AI-powered HR assistance                                   |
| 🔔 Notifications      | Automated alerts and activity tracking                     |
| ⚙️ Settings           | Platform configuration                                     |

---

## 🚀 Core Features

### 🧠 01. AI-Powered Reward Recommendations

RewardIQ uses a hybrid recommendation approach combining deterministic scoring with LLM-assisted enhancement.

**Recommendation factors:**

- Employee reward preferences.
- Available points balance.
- Previous redemption history.
- Department-wise reward popularity.

**Workflow:**

`Employee Data → Recommendation Scoring → Gemini Enhancement → Personalized Rewards`

### ⚙️ 02. Automation Center

The Automation Center reduces repetitive HR tasks through scheduled background jobs using Node-Cron.

| Automated Workflow       | Function                               |
| :----------------------- | :------------------------------------- |
| 💰 Budget Monitoring     | Tracks campaign spending               |
| ⏳ Expiry Alerts          | Detects rewards expiring within 7 days |
| 📉 Engagement Monitoring | Identifies engagement below 70%        |
| 🎯 Recommendation Engine | Refreshes personalized recommendations |
| 📅 Weekly Reports        | Generates scheduled reports            |

**Automation Rules**

- 80% budget utilization → Warning.
- 90% budget utilization → Critical alert.
- Engagement below 70% → Low engagement alert.
- Unused points ≥ 3,500 → Identifies employees for engagement follow-up.
- Duplicate notification prevention.
- Execution history and audit logs.
- Manual execution through Run Now.

**Scheduled Execution**

| Job                   | Frequency        |
| :-------------------- | :--------------- |
| Budget Monitoring     | Every hour       |
| Expiry Alerts         | Daily – 9:00 AM  |
| Engagement Monitoring | Daily – 9:15 AM  |
| Recommendation Engine | Daily – 9:30 AM  |
| Weekly Reports        | Monday – 8:30 AM |

\<sub>Timezone: Asia/Kolkata (IST)\</sub>

### 📊 03. Analytics & Insights

- Department-wise redemption analysis.
- Campaign budget utilization.
- Employee engagement monitoring.
- Reward popularity tracking.
- Interactive charts and visual reporting.

### 👥 04. Employee & Reward Management

- Centralized employee records.
- Employee points tracking.
- Reward catalogue management.
- Redemption history.
- Department and employment-status tracking.

---

## 🏗️ Architecture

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

## 🛠️ Technology Stack

| Category         | Technologies         |
| :--------------- | :------------------- |
| Frontend         | React 19, TypeScript |
| Build Tool       | Vite                 |
| Styling          | Tailwind CSS v4      |
| Backend          | Node.js, Express.js  |
| Database         | SQLite               |
| AI Integration   | Google Gemini API    |
| Automation       | Node-Cron            |
| Charts           | Recharts             |
| Icons            | Lucide React         |
| Containerization | Docker               |

---

## 📊 Demo Dataset

The platform includes a seeded demonstration dataset.

\<p align="center">   \<img src="[https://img.shields.io/badge/Employees-300-2563EB?style=for-the-badge](https://img.shields.io/badge/Employees-300-2563EB?style=for-the-badge)" />   \<img src="[https://img.shields.io/badge/Active-267-16A34A?style=for-the-badge](https://img.shields.io/badge/Active-267-16A34A?style=for-the-badge)" />   \<img src="[https://img.shields.io/badge/Rewards-4-F59E0B?style=for-the-badge](https://img.shields.io/badge/Rewards-4-F59E0B?style=for-the-badge)" />   \<img src="[https://img.shields.io/badge/Campaigns-3-8B5CF6?style=for-the-badge](https://img.shields.io/badge/Campaigns-3-8B5CF6?style=for-the-badge)" /> \</p>

| Metric           |     Value |
| :--------------- | --------: |
| Total Employees  |       300 |
| Active Employees |       267 |
| On Leave         |        20 |
| Inactive         |        13 |
| Rewards          |         4 |
| Campaigns        |         3 |
| Redemptions      |       100 |
| Total Budget     | ₹2,25,000 |
| Amount Spent     |   ₹77,000 |

---

## 💻 Getting Started

### Prerequisites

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

Create a `.env` file in the root directory.

```env
GEMINI_API_KEY=your_gemini_api_key
```

### 4. Start the Application

```bash
npm run dev
```

Open [**http://localhost:3000**](http://localhost:3000)

### 🐳 Docker Setup

```bash
docker build -t rewardiq-app .
docker run -d -p 3001:3000 --name rewardiq-app rewardiq-app
```

Open [**http://localhost:3001**](http://localhost:3001)

---

## 🔄 How RewardIQ Works

```mermaid
flowchart LR
    A["Employee Data"] --> B["Data Processing"]
    B --> C["Recommendation Engine"]
    C --> D["AI Enhancement"]
    D --> E["Personalized Rewards"]

    F["Scheduled Jobs"] --> G["Business Rule Evaluation"]
    G --> H["Automated Notifications"]
    H --> I["Audit Logs"]
```

---

## 🔮 Future Enhancements

- Advanced predictive engagement analytics.
- RAG-powered HR assistant.
- Role-based access control.
- HRMS integrations.
- Email and messaging notifications.
- Advanced machine learning recommendation models.
- Multi-tenant enterprise support.

---

## 👨‍💻 Developer

\<p align="center">
&#x20; \<strong>Vishal J\</strong>\<br/>
&#x20; Artificial Intelligence & Data Science Engineer
\</p>

\<p align="center">
&#x20; \<a href="[https://github.com/vxhll](https://github.com/vxhll)">GitHub\</a> •
&#x20; \<a href="[https://www.linkedin.com/in/vishal-j-btech](https://www.linkedin.com/in/vishal-j-btech)">LinkedIn\</a> •
&#x20; \<a href="[https://vxhll.github.io/](https://vxhll.github.io/)">Portfolio\</a>
\</p>

---

\<p align="center">
&#x20; \<strong>🎯 RewardIQ\</strong>\<br/>
&#x20; Recognize Better. Engage Smarter. Automate More.
\</p>
