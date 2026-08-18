/**
 * Rankings helper: fetches ADP/rankings data via the MCP server (Yahoo's
 * pre-draft rankings) and falls back to a small bundled seed dataset when the
 * MCP server is unreachable (e.g. no Yahoo app configured yet, or purely
 * doing a standalone mock draft with no league context).
 */
const mcpClient = require('./mcpClient');
const seedRankings = require('../data/rankings-2025.json');

/**
 * Normalizes whatever shape ff_get_draft_rankings returns into a flat array of:
 * { rank, name, position, team, bye, adp, tier }
 */
function normalizeMcpRankings(payload) {
  if (!payload) return null;
  const list = Array.isArray(payload) ? payload : payload.players || payload.rankings || null;
  if (!Array.isArray(list) || list.length === 0) return null;

  return list.map((p, idx) => ({
    rank: p.rank || p.overall_rank || idx + 1,
    name: p.name || p.full_name || p.player_name,
    position: p.position || p.primary_position || p.eligible_positions?.[0],
    team: p.team || p.editorial_team_abbr,
    bye: p.bye_week || p.bye || null,
    adp: p.adp || p.average_draft_position || null,
    tier: p.tier || null
  }));
}

async function getRankings(position) {
  try {
    const mcpData = await mcpClient.getDraftRankings(position);
    const normalized = normalizeMcpRankings(mcpData);
    if (normalized) return { source: 'yahoo-mcp', players: normalized };
  } catch (err) {
    // Fall through to the seed dataset - MCP server may not be configured yet.
  }

  const filtered = position
    ? seedRankings.players.filter((p) => p.position.toUpperCase() === position.toUpperCase())
    : seedRankings.players;

  return { source: 'seed-dataset', asOf: seedRankings.asOf, players: filtered };
}

module.exports = { getRankings, normalizeMcpRankings };
