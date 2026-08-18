# Yahoo Fantasy Football Setup

FFL Draft Wizard never talks to Yahoo directly. All Yahoo OAuth and Fantasy
Sports API access is handled by the [fantasy-football-mcp-public](https://github.com/derekrbreese/fantasy-football-mcp-public)
MCP server, vendored in this repo as the `mcp-server` git submodule. Our
Azure Functions API gateway (`/api`) calls that server's tools over
Streamable HTTP - it never sees your Yahoo credentials.

## 1. Register a Yahoo Developer App

1. Go to [developer.yahoo.com/apps](https://developer.yahoo.com/apps/) and create a new app.
2. Application Type: **Web Application**.
3. Redirect URI: `https://localhost:8000/callback` (matches the MCP server's default; update if you change `YAHOO_CALLBACK_PORT`).
4. API Permissions: enable **Fantasy Sports** (Read).
5. Note the **Consumer Key** (`YAHOO_CLIENT_ID`) and **Consumer Secret** (`YAHOO_CLIENT_SECRET`).
6. **Important:** Yahoo no longer self-serve provisions Fantasy Sports API
   access for new apps, even if "Fantasy Sports" shows as enabled in the app
   dashboard. If `ff_get_leagues` (or any league call) returns
   `oauth_problem=additional_authorization_required`, you must apply for
   access separately at <https://sports.yahoo.com/developer/access/> and
   include your existing Client ID so approval is attached to the app you
   already created. This is a manual Yahoo review step, not a token/config
   problem - re-running the OAuth flow or refreshing tokens will not fix it.
   Until it's approved, the app runs fine in offline/seed-data mode (Mock
   Draft, Player Rankings) but live league features will return this error.

> If you skip this step, the app still works in a limited "offline" mode:
> Mock Draft and Player Rankings use the bundled seed dataset
> (`api/data/rankings-2025.json`). Live league sync, real draft boards, and
> Yahoo-based recommendations require a working MCP server connection.

## 2. Authenticate locally (one-time)

```powershell
cd mcp-server
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt

copy .env.example .env
# Edit .env and set YAHOO_CLIENT_ID / YAHOO_CLIENT_SECRET

cd utils
python setup_yahoo_auth.py   # opens a browser, completes Yahoo OAuth, writes tokens back into ../.env
```

This populates `YAHOO_ACCESS_TOKEN`, `YAHOO_REFRESH_TOKEN`, and `YAHOO_GUID`
in `mcp-server/.env`. Yahoo access tokens expire hourly - the server calls
`ff_refresh_token` automatically, but if you ever see 401s, re-run:

```powershell
cd mcp-server\utils
python refresh_yahoo_token.py
```

## 3. Run the MCP server locally

```powershell
cd mcp-server
python fastmcp_server.py
```

By default it listens on `http://localhost:8000`. Set `PORT=8080` in `.env`
to match the Docker image / Container App configuration used in production.

Point the API gateway at it via `api/local.settings.json`:

```json
"MCP_SERVER_URL": "http://localhost:8080/mcp"
```

## 4. Deploying to Azure

The MCP server runs as its own Azure Container App (see
`infrastructure/provision-azure-resources.ps1` and
`.github/workflows/deploy-mcp-server.yml`). Store the Yahoo credentials as
Container App secrets / Key Vault references rather than in a committed
`.env` file - see [AZURE_SETUP.md](AZURE_SETUP.md) for the full walkthrough.

## Available MCP tools this app uses

| Tool | Used by |
|---|---|
| `ff_get_leagues` | League selector |
| `ff_get_league_info` | Draft board (roster settings, team key) |
| `ff_get_draft_results` | Live draft board polling |
| `ff_get_draft_rankings` | Player rankings / mock draft |
| `ff_get_draft_recommendation` | Live draft recommendations |
| `ff_analyze_draft_state` | Team needs panel (live draft) |
| `ff_get_players` | Player search (live league context) |
| `ff_get_api_status` | Health check |

See the [mcp-server README](https://github.com/derekrbreese/fantasy-football-mcp-public#readme)
for the full tool list (waiver wire, lineup optimization, Reddit sentiment,
trade comparisons, etc.) - those aren't wired into the UI yet but the
gateway can expose them the same way if you want to extend this app.
