
# MIRRORVERSE

### AI-Powered Smart City Digital Twin & Simulation Platform

MIRRORVERSE is an interactive smart city simulation platform designed to model, monitor, analyze, and explore the behavior of a virtual city.

It combines a 3D digital twin environment with city metrics, scenario simulation, incident management, historical analytics, predictive intelligence, and decision-support capabilities.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Available Commands](#available-commands)
- [Application Modules](#application-modules)
- [AI Intelligence](#ai-intelligence)
- [Data Management](#data-management)
- [Project Structure](#project-structure)
- [Simulation Disclaimer](#simulation-disclaimer)
- [Project Status](#project-status)
- [Future Development](#future-development)
- [License](#license)

---

## Overview

MIRRORVERSE provides a virtual smart city environment in which users can:

- Monitor city performance indicators.
- Explore a three-dimensional digital city.
- Simulate hypothetical city scenarios.
- Analyze historical city performance.
- Monitor and manage recorded incidents.
- Identify potential risks and emerging trends.
- Compare interventions through decision intelligence.
- Export and restore city data through JSON backups.

The application uses shared state to connect its major modules.

---

## Key Features

### Command Center

A centralized dashboard for monitoring city conditions.

- City performance indicators.
- Operational statistics.
- District information.
- Simulation status.
- City condition overview.

### Digital Twin

An interactive three-dimensional representation of the simulated city.

- 3D city environment.
- District visualization and selection.
- Traffic visualization.
- Energy indicators.
- Weather visualization.
- Incident markers.
- Visualization layer controls.

### Scenario Lab

A simulation environment for testing hypothetical city interventions.

- Scenario selection.
- Scenario intensity configuration.
- Simulation execution.
- City metric updates.
- Scenario history.

### Analytics

A historical analysis environment.

- Historical city snapshots.
- Metric comparisons.
- City performance trends.
- Scenario-related changes.

### AI Intelligence

An analytical intelligence module.

- Predictive analytics.
- Risk detection.
- District risk assessments.
- Operational alerts.
- Analytical recommendations.
- Estimated recommendation impacts.
- Scenario explanations.

### Decision Intelligence

A decision-support engine for evaluating possible interventions.

- Multiple intervention alternatives.
- Projected metric changes.
- Decision scoring.
- Implementation effort estimates.
- Operational risk assessments.
- Advantages and trade-offs.
- Recommendation rationale.

### Incident Center

A centralized interface for managing recorded city incidents.

- Incident records.
- Severity classification.
- Incident status management.
- District association.
- Incident recommendations.
- Incident timelines.
- Active and resolved incident tracking.

### Settings and Data Management

Application configuration and backup management.

- Simulation settings.
- Visualization preferences.
- JSON backup export.
- JSON backup import.
- City state restoration.

---

## Technology Stack

MIRRORVERSE uses the following technologies and libraries.

| Technology | Purpose |
|---|---|
| Next.js 16.4.6 | Application framework |
| React 19 | User interface |
| TypeScript | Static typing |
| Zustand 5 | Shared application state |
| Three.js | 3D rendering |
| React Three Fiber 9 | React integration for Three.js |
| React Three Drei 10 | 3D helpers and utilities |
| Tailwind CSS 4 | Styling |
| Recharts 3 | Data visualization |
| Lucide React | Interface icons |
| Zod 4 | Data validation |
| jsPDF | PDF generation |
| date-fns 4 | Date utilities |
| Base UI React | Interface primitives |

Additional dependencies include:

- class-variance-authority
- clsx
- tailwind-merge
- tw-animate-css
- jspdf-autotable
- shadcn

Development tools include:

- ESLint 9
- TypeScript 5
- Tailwind CSS Turbopack integration

The exact dependency versions are maintained in `package.json`.

---

## Getting Started

### Prerequisites

Ensure that the following are installed:

- Node.js compatible with Next.js 16.
- npm.
- Visual Studio Code or another code editor.

### Installation

Clone the repository if working from a Git repository:

```bash
git clone <repository-url>
```

Navigate to the project directory:

```bash
cd mirrorverse
```

Install dependencies:

```bash
npm install
```

---

## Available Commands

The following commands are configured in `package.json`.

### Development

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### Production Build

Generate an optimized production build:

```bash
npm run build
```

### Production Server

Start the application using the generated production build:

```bash
npm run start
```

### Lint

Run ESLint:

```bash
npm run lint
```

### Simulation Tests

Run the configured simulation test file:

```bash
npm run test
```

The test script runs:

```bash
node --experimental-strip-types --test src/lib/simulation.test.ts
```

---

## Application Modules

| Module | Responsibility |
|---|---|
| Command Center | City monitoring |
| Digital Twin | 3D city visualization |
| Scenario Lab | Scenario simulation |
| Analytics | Historical analysis |
| AI Intelligence | Predictive and risk analysis |
| Decision Intelligence | Intervention comparison |
| Incident Center | Incident management |
| Settings | Configuration and backups |

The modules use shared application state to coordinate city information and interactions.

---

## AI Intelligence

The intelligence engine analyzes city metrics, district conditions, and available historical snapshots.

Its capabilities include:

- Trend analysis.
- Metric forecasting.
- Risk scoring.
- District-level risk assessment.
- Operational recommendations.
- Estimated intervention impacts.
- Scenario explanations.

The Decision Intelligence engine evaluates alternative interventions and generates projected outcomes based on current simulation conditions.

These capabilities support exploration and decision-making within the virtual city environment.

---

## Data Management

MIRRORVERSE supports JSON-based city backup and restoration.

### Exporting a Backup

1. Open Settings.
2. Locate the backup section.
3. Select Export JSON Backup.
4. Save the generated JSON file.

### Importing a Backup

1. Open Settings.
2. Select Import Backup.
3. Choose a previously exported JSON file.
4. Confirm the import if prompted.
5. Verify the restored city data.

### Backup Considerations

- Importing a backup replaces the current application state.
- Keep separate copies of important backups.
- Verify districts, metrics, scenarios, incidents, and settings after restoration.
- Avoid manually modifying backup files unless you understand their structure.

---

## Project Structure

The application uses a modular architecture.

Important directories include:

```text
mirrorverse/
├── public/
├── src/
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── store/
│   └── types/
├── package.json
├── package-lock.json
├── next.config.ts
├── tsconfig.json
└── README.md
```

Directory responsibilities:

| Directory | Purpose |
|---|---|
| `src/app/` | Next.js application routes |
| `src/components/` | User interface and visual components |
| `src/lib/` | Simulation and analytical engines |
| `src/store/` | Shared application state |
| `src/types/` | TypeScript data models |
| `public/` | Static assets |

---

## Simulation Disclaimer

MIRRORVERSE is a virtual city simulation and decision-support platform.

City metrics, scenario outcomes, predictions, risk assessments, and intervention projections are based on the application's simulation logic and available data.

They should not be interpreted as verified measurements of an actual city or guaranteed real-world forecasts.

The platform is intended for experimentation, visualization, learning, and demonstration.

---

## Project Status

MIRRORVERSE has completed its core application modules and Milestone 8: Advanced AI Intelligence and Predictive Decision Engine.

Completed verification includes:

- Production build validation.
- TypeScript validation during production builds.
- Digital Twin overlay checks.
- Incident integration checks.
- JSON backup export and restoration tests.

Production deployment preparation and further release-readiness checks remain separate tasks.

---

## Future Development

Potential future development areas include:

- More advanced predictive models.
- Additional city simulation scenarios.
- Expanded infrastructure monitoring.
- Enhanced analytics and reporting.
- External data integrations.
- Production deployment and operational monitoring.

These are potential development directions, not claims of existing functionality.

---

## License

No license has been specified for this project yet.

Add an appropriate license before distributing or publishing the project publicly.
