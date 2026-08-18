# Azure Resource Provisioning Script
# Creates all Azure resources for FFL Draft Wizard:
#   - Static Web App (React frontend + Azure Functions API gateway)
#   - Azure Container Registry + Container Apps environment (hosts the
#     fantasy-football-mcp-public Yahoo MCP server)
#   - Cosmos DB free tier (rankings cache + mock draft persistence)
#   - Key Vault (Yahoo/Reddit API secrets for the MCP server)
#   - Application Insights (monitoring)

# Variables - UPDATE THESE BEFORE RUNNING
$RESOURCE_GROUP = "ffl-draftwizard-rg"
$LOCATION = "eastus"
$STATIC_WEB_APP_NAME = "ffl-draftwizard-web"
$COSMOS_ACCOUNT_NAME = "ffl-draftwizard-cosmos"
$KEYVAULT_NAME = "ffl-draftwizard-kv"
$APP_INSIGHTS_NAME = "ffl-draftwizard-insights"
$ACR_NAME = "ffldraftwizardacr"                 # Must be globally unique, alphanumeric only
$CONTAINERAPPS_ENV_NAME = "ffl-draftwizard-env"
$MCP_CONTAINER_APP_NAME = "ffl-mcp-server"
$GITHUB_REPO_URL = "https://github.com/YOUR_USERNAME/FFL-DraftWizard"

Write-Host "Creating Azure resources for FFL Draft Wizard..." -ForegroundColor Green

# Login to Azure (if not already logged in)
Write-Host "`nStep 1: Logging in to Azure..." -ForegroundColor Yellow
az login

# Create Resource Group
Write-Host "`nStep 2: Creating Resource Group..." -ForegroundColor Yellow
az group create `
  --name $RESOURCE_GROUP `
  --location $LOCATION

# Create Azure Static Web App (frontend + Functions API gateway)
Write-Host "`nStep 3: Creating Azure Static Web App..." -ForegroundColor Yellow
az staticwebapp create `
  --name $STATIC_WEB_APP_NAME `
  --resource-group $RESOURCE_GROUP `
  --location $LOCATION `
  --source $GITHUB_REPO_URL `
  --branch main `
  --app-location "/frontend" `
  --api-location "/api" `
  --output-location "dist" `
  --login-with-github

Write-Host "`nStatic Web App created. Save the deployment token for GitHub Actions." -ForegroundColor Cyan

# Create Cosmos DB Account (free tier)
Write-Host "`nStep 4: Creating Cosmos DB Account..." -ForegroundColor Yellow
az cosmosdb create `
  --name $COSMOS_ACCOUNT_NAME `
  --resource-group $RESOURCE_GROUP `
  --locations regionName=$LOCATION failoverPriority=0 isZoneRedundant=False `
  --default-consistency-level Eventual `
  --enable-free-tier true

# Create Cosmos DB Database
Write-Host "`nStep 5: Creating Cosmos DB Database..." -ForegroundColor Yellow
az cosmosdb sql database create `
  --account-name $COSMOS_ACCOUNT_NAME `
  --resource-group $RESOURCE_GROUP `
  --name FFLDraftWizardDB

# Create Cosmos DB Containers
Write-Host "`nStep 6: Creating Cosmos DB Containers..." -ForegroundColor Yellow

az cosmosdb sql container create `
  --account-name $COSMOS_ACCOUNT_NAME `
  --resource-group $RESOURCE_GROUP `
  --database-name FFLDraftWizardDB `
  --name RankingsCache `
  --partition-key-path "/id" `
  --throughput 400

az cosmosdb sql container create `
  --account-name $COSMOS_ACCOUNT_NAME `
  --resource-group $RESOURCE_GROUP `
  --database-name FFLDraftWizardDB `
  --name MockDrafts `
  --partition-key-path "/id" `
  --throughput 400

# Create Key Vault (holds Yahoo/Reddit secrets consumed by the MCP server container)
Write-Host "`nStep 7: Creating Key Vault..." -ForegroundColor Yellow
az keyvault create `
  --name $KEYVAULT_NAME `
  --resource-group $RESOURCE_GROUP `
  --location $LOCATION `
  --enable-rbac-authorization false

$COSMOS_ENDPOINT = az cosmosdb show `
  --name $COSMOS_ACCOUNT_NAME `
  --resource-group $RESOURCE_GROUP `
  --query documentEndpoint -o tsv

$COSMOS_KEY = az cosmosdb keys list `
  --name $COSMOS_ACCOUNT_NAME `
  --resource-group $RESOURCE_GROUP `
  --query primaryMasterKey -o tsv

az keyvault secret set --vault-name $KEYVAULT_NAME --name "CosmosDbEndpoint" --value $COSMOS_ENDPOINT
az keyvault secret set --vault-name $KEYVAULT_NAME --name "CosmosDbKey" --value $COSMOS_KEY

Write-Host "`nStep 8: Add your Yahoo Developer App credentials to Key Vault (see docs/YAHOO_SETUP.md):" -ForegroundColor Yellow
Write-Host '  az keyvault secret set --vault-name '"$KEYVAULT_NAME"' --name "YahooClientId" --value "<consumer-key>"' -ForegroundColor White
Write-Host '  az keyvault secret set --vault-name '"$KEYVAULT_NAME"' --name "YahooClientSecret" --value "<consumer-secret>"' -ForegroundColor White
Write-Host '  az keyvault secret set --vault-name '"$KEYVAULT_NAME"' --name "YahooAccessToken" --value "<access-token>"' -ForegroundColor White
Write-Host '  az keyvault secret set --vault-name '"$KEYVAULT_NAME"' --name "YahooRefreshToken" --value "<refresh-token>"' -ForegroundColor White
Write-Host '  az keyvault secret set --vault-name '"$KEYVAULT_NAME"' --name "YahooGuid" --value "<yahoo-guid>"' -ForegroundColor White

# Create Azure Container Registry (hosts the mcp-server image)
Write-Host "`nStep 9: Creating Azure Container Registry..." -ForegroundColor Yellow
az acr create `
  --name $ACR_NAME `
  --resource-group $RESOURCE_GROUP `
  --sku Basic `
  --admin-enabled true

# Create Container Apps environment + the MCP server container app
Write-Host "`nStep 10: Creating Container Apps environment..." -ForegroundColor Yellow
az extension add --name containerapp --upgrade --yes
az provider register --namespace Microsoft.App --wait
az provider register --namespace Microsoft.OperationalInsights --wait

az containerapp env create `
  --name $CONTAINERAPPS_ENV_NAME `
  --resource-group $RESOURCE_GROUP `
  --location $LOCATION

Write-Host "`nStep 11: Deploying MCP server placeholder container (build & push your image via GitHub Actions first)..." -ForegroundColor Yellow
az containerapp create `
  --name $MCP_CONTAINER_APP_NAME `
  --resource-group $RESOURCE_GROUP `
  --environment $CONTAINERAPPS_ENV_NAME `
  --image mcr.microsoft.com/k8se/quickstart:latest `
  --target-port 8080 `
  --ingress external `
  --min-replicas 1 `
  --max-replicas 1 `
  --cpu 0.5 --memory 1.0Gi

Write-Host "`nStep 12: Creating Application Insights..." -ForegroundColor Yellow
az monitor app-insights component create `
  --app $APP_INSIGHTS_NAME `
  --location $LOCATION `
  --resource-group $RESOURCE_GROUP `
  --application-type web

Write-Host "`n========================================" -ForegroundColor Green
Write-Host "Azure Resources Created Successfully!" -ForegroundColor Green
Write-Host "========================================`n" -ForegroundColor Green

Write-Host "Resource Group: $RESOURCE_GROUP" -ForegroundColor Cyan
Write-Host "Static Web App: $STATIC_WEB_APP_NAME" -ForegroundColor Cyan
Write-Host "Cosmos DB: $COSMOS_ACCOUNT_NAME" -ForegroundColor Cyan
Write-Host "Key Vault: $KEYVAULT_NAME" -ForegroundColor Cyan
Write-Host "Container Registry: $ACR_NAME" -ForegroundColor Cyan
Write-Host "MCP Server Container App: $MCP_CONTAINER_APP_NAME" -ForegroundColor Cyan
Write-Host "App Insights: $APP_INSIGHTS_NAME" -ForegroundColor Cyan

Write-Host "`nNext Steps:" -ForegroundColor Yellow
Write-Host "1. Register a Yahoo Developer App and authenticate (see docs/YAHOO_SETUP.md)" -ForegroundColor White
Write-Host "2. Push Yahoo secrets to Key Vault (commands printed above)" -ForegroundColor White
Write-Host "3. Set GitHub Actions secrets (AZURE_STATIC_WEB_APPS_API_TOKEN, ACR credentials, AZURE_CREDENTIALS)" -ForegroundColor White
Write-Host "4. Push to main - both workflows (SWA + mcp-server) will deploy automatically" -ForegroundColor White
Write-Host "`nSee docs/AZURE_SETUP.md for detailed instructions.`n" -ForegroundColor White
