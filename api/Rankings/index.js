const rankings = require('../shared/rankings');
const { getRankingsCacheContainer } = require('../shared/cosmosClient');

const CACHE_ID = 'draft-rankings';

async function readCache() {
  try {
    const container = getRankingsCacheContainer();
    const { resource } = await container.item(CACHE_ID, CACHE_ID).read();
    return resource;
  } catch {
    return null; // Container/item may not exist yet, or Cosmos isn't configured locally.
  }
}

async function writeCache(payload) {
  try {
    const container = getRankingsCacheContainer();
    await container.items.upsert({ id: CACHE_ID, ...payload, cachedAt: Date.now() });
  } catch (err) {
    // Caching is a best-effort optimization - never fail the request over it.
  }
}

module.exports = async function (context, req) {
  const { position, refresh } = req.query;
  const ttlSeconds = Number(process.env.RANKINGS_CACHE_TTL_SECONDS || 3600);

  try {
    if (!position && refresh !== 'true') {
      const cached = await readCache();
      if (cached && Date.now() - cached.cachedAt < ttlSeconds * 1000) {
        context.res = { status: 200, body: { ...cached, cached: true } };
        return;
      }
    }

    const result = await rankings.getRankings(position);
    if (!position) await writeCache(result);

    context.res = { status: 200, body: { ...result, cached: false } };
  } catch (error) {
    context.log.error('Error in Rankings function:', error);
    context.res = { status: 500, body: { error: 'Failed to fetch rankings', details: error.message } };
  }
};
