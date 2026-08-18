/**
 * MCP client wrapper.
 *
 * Talks to the fantasy-football-mcp-public server (see /mcp-server submodule)
 * over Streamable HTTP and exposes plain async functions our Azure Functions
 * can call. The MCP server owns the Yahoo OAuth tokens and Fantasy Sports API
 * access - this app never talks to Yahoo directly.
 *
 * MCP_SERVER_URL should point at the deployed mcp-server's /mcp endpoint,
 * e.g. https://ffl-mcp.<region>.azurecontainerapps.io/mcp
 */
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

let clientPromise = null;

function getServerUrl() {
  const url = process.env.MCP_SERVER_URL;
  if (!url) {
    throw new Error('MCP_SERVER_URL is not configured. Set it to the deployed mcp-server /mcp endpoint.');
  }
  return url;
}

async function connect() {
  const transport = new StreamableHTTPClientTransport(new URL(getServerUrl()));
  const client = new Client({ name: 'ffl-draftwizard-api', version: '1.0.0' }, { capabilities: {} });
  await client.connect(transport);
  return client;
}

async function getClient() {
  if (!clientPromise) {
    clientPromise = connect().catch((err) => {
      // Allow retry on next call instead of caching a rejected promise forever.
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}

/**
 * Calls an MCP tool and returns its parsed JSON payload.
 * @param {string} name - tool name, e.g. "ff_get_leagues"
 * @param {object} args - tool arguments
 */
async function callTool(name, args = {}) {
  const client = await getClient();
  const timeoutMs = Number(process.env.MCP_REQUEST_TIMEOUT_MS || 30000);

  const result = await Promise.race([
    client.callTool({ name, arguments: args }),
    new Promise((_, reject) => setTimeout(() => reject(new Error(`MCP tool "${name}" timed out`)), timeoutMs))
  ]);

  if (result.isError) {
    const message = (result.content || []).map((c) => c.text || '').join(' ') || `MCP tool "${name}" failed`;
    throw new Error(message);
  }

  const textBlock = (result.content || []).find((c) => c.type === 'text');
  if (!textBlock) return null;

  try {
    return JSON.parse(textBlock.text);
  } catch {
    return textBlock.text;
  }
}

module.exports = {
  callTool,
  // Thin, named helpers for the tools this app uses.
  getLeagues: () => callTool('ff_get_leagues'),
  getLeagueInfo: (leagueKey) => callTool('ff_get_league_info', { league_key: leagueKey }),
  getDraftResults: (leagueKey) => callTool('ff_get_draft_results', { league_key: leagueKey }),
  getDraftRankings: (position) => callTool('ff_get_draft_rankings', position ? { position } : {}),
  getDraftRecommendation: (leagueKey, strategy) =>
    callTool('ff_get_draft_recommendation', { league_key: leagueKey, strategy: strategy || 'balanced' }),
  analyzeDraftState: (leagueKey, teamKey) =>
    callTool('ff_analyze_draft_state', { league_key: leagueKey, team_key: teamKey }),
  getPlayers: (leagueKey, position, count) =>
    callTool('ff_get_players', { league_key: leagueKey, position, count: count || 50 }),
  getRoster: (leagueKey, teamKey, dataLevel) =>
    callTool('ff_get_roster', { league_key: leagueKey, team_key: teamKey, data_level: dataLevel || 'standard' }),
  getApiStatus: () => callTool('ff_get_api_status')
};
