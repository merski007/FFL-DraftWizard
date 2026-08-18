const mcpClient = require('../shared/mcpClient');
const rankings = require('../shared/rankings');

// Player search & filter. If a leagueKey is provided we go live through the
// MCP server (Yahoo ownership/availability data); otherwise we search the
// bundled rankings dataset so player search works standalone (e.g. for mock
// drafts with no connected Yahoo league).
module.exports = async function (context, req) {
  const { leagueKey, position, search, count } = req.query;

  try {
    if (leagueKey) {
      const players = await mcpClient.getPlayers(leagueKey, position, count ? Number(count) : undefined);
      context.res = { status: 200, body: players };
      return;
    }

    const { source, players, asOf } = await rankings.getRankings(position);
    const filtered = search
      ? players.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
      : players;

    context.res = {
      status: 200,
      body: { source, asOf, players: filtered.slice(0, count ? Number(count) : filtered.length) }
    };
  } catch (error) {
    context.log.error('Error in Players function:', error);
    context.res = { status: 500, body: { error: 'Failed to fetch players', details: error.message } };
  }
};
