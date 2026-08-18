import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getLeagues } from '../api/client';

export default function LeagueSelect() {
  const [leagues, setLeagues] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getLeagues()
      .then((data) => {
        const list = Array.isArray(data) ? data : data.leagues || [];
        setLeagues(list);
      })
      .catch((err) =>
        setError(
          'Could not reach the Yahoo MCP server. Make sure MCP_SERVER_URL is configured and the Yahoo app is authenticated (see docs/YAHOO_SETUP.md).'
        )
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <h1>My Leagues</h1>
      {loading && <p className="muted">Loading leagues...</p>}
      {error && <p className="status-warn">{error}</p>}
      {!loading && !error && leagues.length === 0 && <p className="muted">No leagues found.</p>}

      <ul className="league-list">
        {leagues.map((lg) => (
          <li key={lg.league_key || lg.leagueKey}>
            <Link to={`/draft/${encodeURIComponent(lg.league_key || lg.leagueKey)}`}>
              {lg.name || lg.league_name || lg.league_key}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
