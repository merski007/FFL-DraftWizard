const { CosmosClient } = require('@azure/cosmos');

let cosmosClient;
let database;
let rankingsCacheContainer;
let mockDraftsContainer;

function initializeCosmosClient() {
  if (cosmosClient) return;

  const endpoint = process.env.COSMOS_DB_ENDPOINT;
  const key = process.env.COSMOS_DB_KEY;
  const databaseId = process.env.COSMOS_DB_DATABASE || 'FFLDraftWizardDB';

  if (!endpoint || !key) {
    throw new Error('Cosmos DB endpoint and key must be configured');
  }

  cosmosClient = new CosmosClient({ endpoint, key });
  database = cosmosClient.database(databaseId);
  rankingsCacheContainer = database.container('RankingsCache');
  mockDraftsContainer = database.container('MockDrafts');
}

module.exports = {
  initializeCosmosClient,
  getDatabase: () => {
    if (!database) initializeCosmosClient();
    return database;
  },
  getRankingsCacheContainer: () => {
    if (!rankingsCacheContainer) initializeCosmosClient();
    return rankingsCacheContainer;
  },
  getMockDraftsContainer: () => {
    if (!mockDraftsContainer) initializeCosmosClient();
    return mockDraftsContainer;
  }
};
