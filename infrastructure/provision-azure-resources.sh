#!/bin/bash
# Azure Resource Provisioning Script (bash/macOS/Linux equivalent)
# See provision-azure-resources.ps1 for full inline documentation.
set -euo pipefail

RESOURCE_GROUP="ffl-draftwizard-rg"
LOCATION="eastus"
STATIC_WEB_APP_NAME="ffl-draftwizard-web"
COSMOS_ACCOUNT_NAME="ffl-draftwizard-cosmos"
KEYVAULT_NAME="ffl-draftwizard-kv"
APP_INSIGHTS_NAME="ffl-draftwizard-insights"
ACR_NAME="ffldraftwizardacr"
CONTAINERAPPS_ENV_NAME="ffl-draftwizard-env"
MCP_CONTAINER_APP_NAME="ffl-mcp-server"
GITHUB_REPO_URL="https://github.com/YOUR_USERNAME/FFL-DraftWizard"

echo "Creating Azure resources for FFL Draft Wizard..."

echo -e "\nStep 1: Logging in to Azure..."
az login

echo -e "\nStep 2: Creating Resource Group..."
az group create --name "$RESOURCE_GROUP" --location "$LOCATION"

echo -e "\nStep 3: Creating Azure Static Web App..."
az staticwebapp create \
  --name "$STATIC_WEB_APP_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$LOCATION" \
  --source "$GITHUB_REPO_URL" \
  --branch main \
  --app-location "/frontend" \
  --api-location "/api" \
  --output-location "dist" \
  --login-with-github

echo -e "\nStep 4: Creating Cosmos DB Account..."
az cosmosdb create \
  --name "$COSMOS_ACCOUNT_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --locations regionName="$LOCATION" failoverPriority=0 isZoneRedundant=False \
  --default-consistency-level Eventual \
  --enable-free-tier true

echo -e "\nStep 5: Creating Cosmos DB Database..."
az cosmosdb sql database create \
  --account-name "$COSMOS_ACCOUNT_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --name FFLDraftWizardDB

echo -e "\nStep 6: Creating Cosmos DB Containers..."
az cosmosdb sql container create \
  --account-name "$COSMOS_ACCOUNT_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --database-name FFLDraftWizardDB \
  --name RankingsCache \
  --partition-key-path "/id" \
  --throughput 400

az cosmosdb sql container create \
  --account-name "$COSMOS_ACCOUNT_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --database-name FFLDraftWizardDB \
  --name MockDrafts \
  --partition-key-path "/id" \
  --throughput 400

echo -e "\nStep 7: Creating Key Vault..."
az keyvault create \
  --name "$KEYVAULT_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$LOCATION" \
  --enable-rbac-authorization false

COSMOS_ENDPOINT=$(az cosmosdb show --name "$COSMOS_ACCOUNT_NAME" --resource-group "$RESOURCE_GROUP" --query documentEndpoint -o tsv)
COSMOS_KEY=$(az cosmosdb keys list --name "$COSMOS_ACCOUNT_NAME" --resource-group "$RESOURCE_GROUP" --query primaryMasterKey -o tsv)

az keyvault secret set --vault-name "$KEYVAULT_NAME" --name "CosmosDbEndpoint" --value "$COSMOS_ENDPOINT"
az keyvault secret set --vault-name "$KEYVAULT_NAME" --name "CosmosDbKey" --value "$COSMOS_KEY"

echo -e "\nStep 8: Add your Yahoo Developer App credentials to Key Vault (see docs/YAHOO_SETUP.md):"
echo "  az keyvault secret set --vault-name $KEYVAULT_NAME --name YahooClientId --value <consumer-key>"
echo "  az keyvault secret set --vault-name $KEYVAULT_NAME --name YahooClientSecret --value <consumer-secret>"
echo "  az keyvault secret set --vault-name $KEYVAULT_NAME --name YahooAccessToken --value <access-token>"
echo "  az keyvault secret set --vault-name $KEYVAULT_NAME --name YahooRefreshToken --value <refresh-token>"
echo "  az keyvault secret set --vault-name $KEYVAULT_NAME --name YahooGuid --value <yahoo-guid>"

echo -e "\nStep 9: Creating Azure Container Registry..."
az acr create --name "$ACR_NAME" --resource-group "$RESOURCE_GROUP" --sku Basic --admin-enabled true

echo -e "\nStep 10: Creating Container Apps environment..."
az extension add --name containerapp --upgrade --yes
az provider register --namespace Microsoft.App --wait
az provider register --namespace Microsoft.OperationalInsights --wait

az containerapp env create \
  --name "$CONTAINERAPPS_ENV_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$LOCATION"

echo -e "\nStep 11: Deploying MCP server placeholder container (replace with your built image via CI/CD)..."
az containerapp create \
  --name "$MCP_CONTAINER_APP_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --environment "$CONTAINERAPPS_ENV_NAME" \
  --image mcr.microsoft.com/k8se/quickstart:latest \
  --target-port 8080 \
  --ingress external \
  --min-replicas 1 \
  --max-replicas 1 \
  --cpu 0.5 --memory 1.0Gi

echo -e "\nStep 12: Creating Application Insights..."
az monitor app-insights component create \
  --app "$APP_INSIGHTS_NAME" \
  --location "$LOCATION" \
  --resource-group "$RESOURCE_GROUP" \
  --application-type web

echo -e "\n========================================"
echo "Azure Resources Created Successfully!"
echo "========================================"
echo "Resource Group: $RESOURCE_GROUP"
echo "Static Web App: $STATIC_WEB_APP_NAME"
echo "Cosmos DB: $COSMOS_ACCOUNT_NAME"
echo "Key Vault: $KEYVAULT_NAME"
echo "Container Registry: $ACR_NAME"
echo "MCP Server Container App: $MCP_CONTAINER_APP_NAME"
echo "App Insights: $APP_INSIGHTS_NAME"
echo -e "\nSee docs/AZURE_SETUP.md for detailed next steps.\n"
