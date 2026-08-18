/**
 * Recommendation engine used for:
 *  - Standalone mock drafts (no Yahoo league context)
 *  - A local fallback/cross-check alongside ff_get_draft_recommendation when
 *    a real Yahoo league is connected.
 *
 * Approach: Value-Based Drafting (VBD) adjusted by positional need.
 *   - "Value" = how much better a player is than a replacement-level player
 *     at the same position (using ADP rank as a proxy for projected points).
 *   - "Need" = how thin the drafting team's roster is at that position
 *     relative to required starting slots.
 *   - Final score = value * (1 + needWeight * needFactor)
 */

const DEFAULT_REPLACEMENT_RANK = { QB: 14, RB: 30, WR: 36, TE: 14, K: 12, DEF: 12 };

function parseRosterSlots(rosterSlotsString) {
  // e.g. "QB:1,RB:2,WR:2,TE:1,FLEX:1,K:1,DEF:1,BENCH:6"
  const slots = {};
  (rosterSlotsString || 'QB:1,RB:2,WR:2,TE:1,FLEX:1,K:1,DEF:1,BENCH:6')
    .split(',')
    .forEach((pair) => {
      const [pos, count] = pair.split(':');
      if (pos) slots[pos.trim().toUpperCase()] = Number(count) || 0;
    });
  return slots;
}

/** Rough point value derived from ADP rank so we can compute VBD without live projections. */
function estimatedValue(rank) {
  return Math.max(0, 400 - 4 * Math.sqrt(rank * 10));
}

function computeTeamNeeds(rosterSlots, draftedByPosition) {
  const needs = {};
  Object.keys(rosterSlots).forEach((pos) => {
    if (pos === 'BENCH' || pos === 'FLEX') return;
    const required = rosterSlots[pos];
    const have = draftedByPosition[pos] || 0;
    needs[pos] = {
      required,
      have,
      remaining: Math.max(0, required - have),
      // 0 = fully satisfied, 1 = completely empty
      urgency: required > 0 ? Math.max(0, (required - have) / required) : 0
    };
  });
  return needs;
}

/**
 * @param {Array} availablePlayers - [{ name, position, team, bye, adp, tier, rank }]
 * @param {Object} draftedByPosition - e.g. { RB: 2, WR: 1 }
 * @param {string} rosterSlotsString - e.g. "QB:1,RB:2,WR:2,TE:1,FLEX:1,K:1,DEF:1,BENCH:6"
 * @param {number} topN - how many recommendations to return
 */
function recommendPicks(availablePlayers, draftedByPosition = {}, rosterSlotsString, topN = 10) {
  const rosterSlots = parseRosterSlots(rosterSlotsString);
  const needs = computeTeamNeeds(rosterSlots, draftedByPosition);
  const needWeight = 0.6;

  const scored = availablePlayers.map((p) => {
    const rank = p.rank || p.adp || 999;
    const replacementRank = DEFAULT_REPLACEMENT_RANK[p.position?.toUpperCase()] || 24;
    const value = Math.max(0, estimatedValue(rank) - estimatedValue(replacementRank));
    const need = needs[p.position?.toUpperCase()];
    const needFactor = need ? need.urgency : 0;
    const score = value * (1 + needWeight * needFactor);

    return {
      ...p,
      value: Math.round(value * 10) / 10,
      needFactor: Math.round(needFactor * 100) / 100,
      score: Math.round(score * 10) / 10
    };
  });

  scored.sort((a, b) => b.score - a.score);

  return {
    needs,
    recommendations: scored.slice(0, topN)
  };
}

module.exports = { recommendPicks, computeTeamNeeds, parseRosterSlots };
