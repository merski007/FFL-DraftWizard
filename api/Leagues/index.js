const mcpClient = require('../shared/mcpClient');

module.exports = async function (context, req) {
  try {
    const leagues = await mcpClient.getLeagues();
    context.res = { status: 200, body: leagues };
  } catch (error) {
    context.log.error('Error in Leagues function:', error);
    context.res = {
      status: 502,
      body: { error: 'Failed to reach fantasy MCP server', details: error.message }
    };
  }
};
