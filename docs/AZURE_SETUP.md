# Azure Setup Guide

FFL Draft Wizard deploys as three pieces in a single resource group:

| Component | Azure Service | Notes |
|---|---|---|
| `frontend/` + `api/` | Azure Static Web Apps (Free tier) | React SPA + Azure Functions API gateway |
| `mcp-server/` | Azure Container Apps | Runs the Yahoo Fantasy Sports MCP server (Python) |
| Rankings cache / mock draft state | Cosmos DB (Free tier) | `RankingsCache` and `MockDrafts` containers |
| Secrets | Key Vault | Yahoo/Reddit credentials, Cosmos keys |
| Monitoring | Application Insights | Wired into both the Functions API and the SWA |

## Prerequisites

- Azure subscription + `az` CLI (`az login`)
- GitHub repository (see main [README](../README.md) for repo setup)
- A Yahoo Developer App (see [YAHOO_SETUP.md](YAHOO_SETUP.md)) - optional at
  first; the app runs in offline/seed-data mode without it

## 1. Provision Azure resources

```powershell
cd infrastructure
.\provision-azure-resources.ps1
```

(or `./provision-azure-resources.sh` on macOS/Linux). This creates:

- Resource group `ffl-draftwizard-rg`
- Static Web App `ffl-draftwizard-web` (linked to your GitHub repo)
- Cosmos DB account `ffl-draftwizard-cosmos` with `RankingsCache` and `MockDrafts` containers
- Key Vault `ffl-draftwizard-kv`
- Azure Container Registry `ffldraftwizardacr`
- Container Apps environment `ffl-draftwizard-env` + a placeholder `ffl-mcp-server` app
- Application Insights `ffl-draftwizard-insights`

> Resource names must be globally unique for Cosmos DB, Key Vault, and ACR -
> edit the variables at the top of the script if the defaults collide with
> an existing resource.

## 2. Configure GitHub secrets

In your repo's **Settings > Secrets and variables > Actions**, add:

| Secret | Value |
|---|---|
| `AZURE_STATIC_WEB_APPS_API_TOKEN` | `az staticwebapp secrets list --name ffl-draftwizard-web --query "properties.apiKey" -o tsv` |
| `MCP_SERVER_URL` | `https://<container-app-fqdn>/mcp` (from `az containerapp show`) |
| `COSMOS_DB_ENDPOINT` / `COSMOS_DB_KEY` | From the Key Vault secrets created by the provisioning script |
| `ACR_NAME` / `ACR_USERNAME` / `ACR_PASSWORD` | `az acr credential show --name ffldraftwizardacr` |
| `AZURE_CREDENTIALS` | `az ad sp create-for-rbac --name ffl-draftwizard-ci --role contributor --scopes /subscriptions/<sub-id>/resourceGroups/ffl-draftwizard-rg --sdk-auth` |
| `RESOURCE_GROUP` | `ffl-draftwizard-rg` |
| `CONTAINER_APP_NAME` | `ffl-mcp-server` |

## 3. Push Yahoo credentials to the MCP server container

Set them as Container App secrets (never commit `.env`):

```powershell
az containerapp secret set --name ffl-mcp-server --resource-group ffl-draftwizard-rg `
  --secrets yahoo-client-id=<consumer-key> yahoo-client-secret=<consumer-secret> `
            yahoo-access-token=<token> yahoo-refresh-token=<refresh-token> yahoo-guid=<guid>

az containerapp update --name ffl-mcp-server --resource-group ffl-draftwizard-rg `
  --set-env-vars YAHOO_CLIENT_ID=secretref:yahoo-client-id YAHOO_CLIENT_SECRET=secretref:yahoo-client-secret `
                 YAHOO_ACCESS_TOKEN=secretref:yahoo-access-token YAHOO_REFRESH_TOKEN=secretref:yahoo-refresh-token `
                 YAHOO_GUID=secretref:yahoo-guid PORT=8080
```

## 4. Deploy

Push to `main` - both workflows deploy automatically:

- `.github/workflows/azure-static-web-apps.yml` builds/deploys `frontend/` + `api/`
- `.github/workflows/deploy-mcp-server.yml` builds/pushes the `mcp-server/` image and updates the Container App

## Cost estimate (personal/single-league use)

| Service | Tier | Est. cost |
|---|---|---|
| Static Web Apps | Free | $0 |
| Cosmos DB | Free tier (25 GB, 1000 RU/s) | $0 |
| Container Apps | Consumption, 1 replica, scale-to-zero idle | ~$0-5/mo |
| Container Registry | Basic | ~$5/mo |
| Key Vault | Pay-per-operation | ~$0.03/10K ops |
| Application Insights | First 5 GB/month free | $0 |

**Estimated monthly cost: $5-10.**
