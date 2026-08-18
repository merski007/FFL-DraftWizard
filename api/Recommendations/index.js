const mcpClient = require('../shared/mcpClient');
const rankings = require('../shared/rankings');
const { recommendPicks } = require('../shared/recommendationEngine');

/**
 * POST body:
 * {
 *   "leagueKey": "nfl.l.123456",   // optional - omit for a standalone mock draft
 *   "teamKey": "nfl.l.123456.t.1", // optional, required if leagueKey is set
 *   "draftedByPosition": { "RB": 2, "WR": 1 },
 *   "rosterSlots": "QB:1,RB:2,WR:2,TE:1,FLEX:1,K:1,DEF:1,BENCH:6",
 *   "draftedPlayerNames": ["Ja'Marr Chase", ...], // names already off the board
 *   "strategy": "balanced"
 * }
 */
module.exports = async function (context, req) {
  const body = req.body || {};
  const {
    leagueKey,
    teamKey,
    draftedByPosition = {},
    rosterSlots,
    draftedPlayerNames = [],
    strategy = 'balanced'
  } = body;

  try {
    if (leagueKey && teamKey) {
      // Live league: prefer Yahoo/MCP's own recommendation + draft-state analysis.
      const [recommendation, draftState] = await Promise.all([
        mcpClient.getDraftRecommendation(leagueKey, strategy),
        mcpClient.analyzeDraftState(leagueKey, teamKey)
      ]);
      context.res = { status: 200, body: { source: 'yahoo-mcp', recommendation, draftState } };
      return;
    }

    // Standalone / mock draft: use the local VBD + needs engine against rankings data.
    const { players } = await rankings.getRankings();
    const drafted = new Set(draftedPlayerNames.map((n) => n.toLowerCase()));
    const available = players.filter((p) => !drafted.has(p.name.toLowerCase()));

    const result = recommendPicks(available, draftedByPosition, rosterSlots, Number(body.topN) || 10);
    context.res = { status: 200, body: { source: 'local-engine', ...result } };
  } catch (error) {
    context.log.error('Error in Recommendations function:', error);
    context.res = { status: 500, body: { error: 'Failed to compute recommendations', details: error.message } };
  }
};
