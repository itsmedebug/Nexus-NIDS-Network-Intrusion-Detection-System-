<img width="1356" height="599" alt="Screenshot 2026-12-02 110618" src="https://github.com/user-attachments/assets/b7667767-4890-4f81-8a3a-278ee96fee65" />
<img width="1358" height="597" alt="Screenshot 2026-12-02 110730" src="https://github.com/user-attachments/assets/1ea74775-11ee-4e5f-baed-246361d77954" />
<img width="1365" height="600" alt="Screenshot 2026-12-02 110847" src="https://github.com/user-attachments/assets/c42732f9-2486-4da1-a29f-915b348f5a79" />
<img width="1363" height="596" alt="Screenshot 2026-12-02 111029" src="https://github.com/user-attachments/assets/e65b8882-03e0-41da-a2ea-3aa426829847" />
<img width="1365" height="601" alt="Screenshot 2026-12-02 111112" src="https://github.com/user-attachments/assets/2f30470b-41f3-4918-9d71-aac24f2ef16e" />
<img width="1365" height="594" alt="Screenshot 2026-12-02 111150" src="https://github.com/user-attachments/assets/23a2e34e-0bab-4aa1-9763-96be80a383f1" />
<img width="1365" height="603" alt="Screenshot 2026-12-02 111312" src="https://github.com/user-attachments/assets/1c8ee42a-7c95-4d25-92b6-0e96534d4a56" />
<img width="1365" height="601" alt="Screenshot 2026-12-02 111411" src="https://github.com/user-attachments/assets/19bb06a0-df8a-4ffa-a3a9-699ef0a3dfb0" />
<img width="1364" height="602" alt="Screenshot 2026-12-02 111558" src="https://github.com/user-attachments/assets/c5b0c02d-6fdf-4451-9c98-a47c842518d3" />
# NEXUS NIDS - AI-Powered Network Intrusion Detection System

NEXUS NIDS is a production-ready, feature-rich frontend for a cybersecurity Security Operations Center (SOC) application. It provides real-time visibility into network traffic, threat detection using simulated AI models, and comprehensive analysis tools.

![NEXUS NIDS Overview](public/icons.svg)

## 🚀 Key Features

- **Security Command Center**: Unified dashboard with real-time metrics and threat distribution.
- **Live Traffic Monitoring**: Interactive visualization of incoming/outgoing flows with AI classification.
- **AI Threat Analysis**: SHAP-style feature importance explanations for detected threats.
- **Network Topology**: Interactive graph visualization of monitored hosts and suspicious connections.
- **Dataset Management**: Tools for importing, validating, and managing training datasets (e.g., CICIDS2017).
- **Model Performance**: Comprehensive metrics (Accuracy, Precision, Recall, F1) for Random Forest, XGBoost, and MLP models.
- **Security Alerts**: Management system for investigating and resolving detected incidents.
- **Reporting**: Customizable report generation with export (PDF/CSV) and print capabilities.

## 🛠️ Technology Stack

- **React 18 + TypeScript**: Type-safe component-based architecture.
- **Vite**: Ultra-fast build tool and dev server.
- **Tailwind CSS**: Modern utility-first CSS framework with custom premium dark theme.
- **shadcn/ui (Radix UI)**: Accessible and performant UI components.
- **Recharts**: High-performance data visualization charts.
- **React Flow**: Powerful node-based graph editor for network topology.
- **Framer Motion**: Smooth, high-quality UI animations and transitions.
- **Lucide React**: Beautifully consistent icon set.

## 💻 Technical Highlights

- **Custom Data Table**: A lightweight, high-performance table implementation supporting sorting, filtering, and pagination.
- **Simulated Traffic Engine**: Deterministic mock data generation that responds to page interactions.
- **Premium Dark Mode**: Deep-space color palette optimized for long-duration SOC shifts.
- **Responsive Design**: Fully functional across desktop, tablet, and mobile breakpoints.
- **DEMO MODE Integrity**: Honest labeling of simulated data and mock logic for transparency.

## 📦 Getting Started

### Prerequisites

- Node.js 18.x or higher
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## 📝 Project Structure

- `src/components/layout`: Global layout components (Sidebar, Header).
- `src/components/ui`: Atomic UI components built on Radix primitives.
- `src/components/charts`: Specialized data visualization components.
- `src/pages`: All 10 feature pages of the application.
- `src/types`: Global TypeScript interface and type definitions.
- `src/constants`: Comprehensive mock data and application constants.
- `src/utils`: Formatting, validation, and helper utilities.
- `src/hooks`: Custom React hooks (useToast, etc.).

## 🛡️ License

This project is built for academic and demonstration purposes. All simulated data is purely illustrative.

