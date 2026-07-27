# Xenon Web Application Monorepo

Welcome to the Xenon monorepo containing all services and frontend applications for the Xenon platform.

## 📁 Repository Structure

```
Website/
├── Admin/           # Admin Panel Frontend (Vite + React + TypeScript + Tailwind CSS)
├── Backend/         # Core Backend Service (Node.js + Express + TypeScript + Prisma)
├── Judge_Frontend/  # Judge Dashboard Interface (Vite + React + TypeScript)
└── User_Frontend/   # Primary User Interface (Vite + React + TypeScript)
```

## 🚀 Projects Overview

- **Admin**: Internal administration portal for managing users, content, and system configurations.
- **Backend**: Express REST API providing authentication, data management, and integration with databases and external services.
- **Judge_Frontend**: Specialized portal for evaluation and judging workflows.
- **User_Frontend**: Customer-facing web application with full interactive capabilities.

## 🛠️ Getting Started

### Prerequisites
- Node.js (v18+)
- npm / yarn / pnpm

### Running Services Locally

1. **Backend**:
   ```bash
   cd Backend
   npm install
   npm run dev
   ```

2. **Admin**:
   ```bash
   cd Admin
   npm install
   npm run dev
   ```

3. **User Frontend**:
   ```bash
   cd User_Frontend
   npm install
   npm run dev
   ```

4. **Judge Frontend**:
   ```bash
   cd Judge_Frontend
   npm install
   npm run dev
   ```

---
*Created and maintained by [Abhiroop001](https://github.com/Abhiroop001).*
