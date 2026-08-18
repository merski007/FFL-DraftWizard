const mcpClient = require('../shared/mcpClient');

module.exports = async function (context, req) {
  const leagueKey = context.bindingData.leagueKey;
  try {
    const info = await mcpClient.getLeagueInfo(leagueKey);
    context.res = { status: 200, body: info };
  } catch (error) {
    context.log.error('Error in LeagueSettings function:', error);
    context.res = {
      status: 502,
      body: { error: 'Failed to reach fantasy MCP server', details: error.message }
    };
  }
};
