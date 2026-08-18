const mcpClient = require('../shared/mcpClient');

// Used by the live draft board to poll for new picks during an in-progress
// Yahoo draft. Kept intentionally lightweight - the frontend polls this
// endpoint every few seconds while a draft is live.
module.exports = async function (context, req) {
  const leagueKey = context.bindingData.leagueKey;
  try {
    const results = await mcpClient.getDraftResults(leagueKey);
    context.res = { status: 200, body: results };
  } catch (error) {
    context.log.error('Error in DraftResults function:', error);
    context.res = {
      status: 502,
      body: { error: 'Failed to reach fantasy MCP server', details: error.message }
    };
  }
};
