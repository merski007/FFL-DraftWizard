# FFL Draft Wizard

A Yahoo Fantasy Football draft assistant: live draft boards, player
rankings, team-needs analysis, pick recommendations, and a full mock draft
simulator - built with React and Azure Functions, deployed on Azure.

## ✨ Features

- 🏈 **Live Draft Board** - polls your real Yahoo draft and shows picks as they happen
- 📊 **Player Rankings & ADP** - searchable/filterable rankings with tiers
- 🧮 **Team Needs Analysis** - roster gaps computed from your league's settings
- 🤖 **Pick Recommendations** - value-based drafting (VBD) blended with positional need
- 🎮 **Mock Draft Simulator** - full snake draft against bot GMs, no Yahoo league required
- 🔍 **Player Search & Filtering** - by position, team, bye week, ADP

## 🏗️ Architecture

### Tech Stack

**Frontend:**
- React 19 with Vite
- React Router
- Axios

**Backend (API gateway):**
- Azure Functions (Node.js)
- Acts as a thin MCP client - no Yahoo OAuth logic lives here
- Cosmos DB for rankings cache + mock draft persistence

**Yahoo data (`mcp-server/` submodule):**
- [fantasy-football-mcp-public](https://github.com/derekrbreese/fantasy-football-mcp-public) (MIT licensed)
- Owns Yahoo OAuth + Fantasy Sports API access, deployed as its own Azure Container App
- Exposes tools like `ff_get_leagues`, `ff_get_draft_rankings`, `ff_get_draft_recommendation`, `ff_analyze_draft_state`

**Infrastructure:**
- Azure Static Web Apps (frontend + API gateway)
- Azure Container Apps + Container Registry (MCP server)
- Cosmos DB (free tier)
- Key Vault (Yahoo/Reddit secrets)
- Application Insights
- GitHub Actions (CI/CD)

### Project Structure

```
FFL_DraftWizard/
├── frontend/          # React application
├── api/               # Azure Functions API gateway (MCP client)
├── mcp-server/        # git submodule: Yahoo Fantasy Sports MCP server
├── infrastructure/     # Azure provisioning scripts
├── docs/              # Setup guides
└── .github/           # GitHub Actions workflows
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+, Python 3.11+ (for the MCP server)
- Azure CLI, Azure subscription
- Git

### Local Development

```powershell
git clone --recurse-submodules https://github.com/YOUR_USERNAME/FFL-DraftWizard.git
cd FFL-DraftWizard

# Frontend
cd frontend
npm install
npm run dev          # http://localhost:5173

# API gateway (separate terminal)
cd ../api
npm install
copy local.settings.json.example local.settings.json
func start            # http://localhost:7071

# MCP server (separate terminal, optional - app works with seed data without it)
cd ../mcp-server
pip install -r requirements.txt
copy .env.example .env   # then see docs/YAHOO_SETUP.md
python fastmcp_server.py # http://localhost:8000
```

Without a running MCP server, Mock Draft and Player Rankings still work
against the bundled seed dataset (`api/data/rankings-2025.json`); live
league/draft features require it.

## 📚 Documentation

- **[Yahoo Setup Guide](docs/YAHOO_SETUP.md)** - register a Yahoo Developer App and authenticate the MCP server
- **[Azure Setup Guide](docs/AZURE_SETUP.md)** - full deployment instructions and cost estimate

## 🔐 Security

- Yahoo OAuth tokens live only in the MCP server's environment/Key Vault - never in this app's frontend or API gateway
- `.env` and `local.settings.json` are excluded from version control
- Secrets stored in Azure Key Vault / GitHub Actions secrets, not in code
- HTTPS enforced in production

## 🌐 Deployment

Push to `main` and GitHub Actions handles the rest:
- `azure-static-web-apps.yml` deploys `frontend/` + `api/`
- `deploy-mcp-server.yml` builds/pushes the `mcp-server/` container image and updates the Container App

See [docs/AZURE_SETUP.md](docs/AZURE_SETUP.md) for first-time provisioning.

## 💰 Cost Estimate

Personal/single-league use: **~$5-10/month** (mostly the Container Registry;
everything else is free tier). See [docs/AZURE_SETUP.md](docs/AZURE_SETUP.md#cost-estimate-personalsingle-league-use).

## 🛠️ Roadmap

- [x] Project scaffolding, MCP server integration, mock draft engine
- [ ] Live draft board validated against a real in-progress Yahoo draft
- [ ] Waiver wire tools (`ff_get_waiver_wire`) surfaced in-app
- [ ] Trade analyzer (`ff_compare_teams`)
- [ ] Mobile-responsive layout
- [ ] Unit tests for the recommendation engine

## 📝 License

MIT License. The `mcp-server` submodule is MIT-licensed by its author (derekrbreese).
