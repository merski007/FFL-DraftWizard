const mcpClient = require('../shared/mcpClient');

module.exports = async function (context, req) {
  const status = { api: 'ok', mcpServer: 'unknown' };

  try {
    await mcpClient.getApiStatus();
    status.mcpServer = 'ok';
  } catch (error) {
    status.mcpServer = 'unreachable';
    status.mcpError = error.message;
  }

  context.res = { status: 200, body: status };
};
