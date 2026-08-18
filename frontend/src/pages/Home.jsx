import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getHealth } from '../api/client';

export default function Home() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch(() => setHealth({ api: 'ok', mcpServer: 'unreachable' }));
  }, []);

  return (
    <div className="page home-page">
      <h1>Draft Wizard</h1>
      <p className="muted">
        Live Yahoo draft boards, player rankings, mock drafts, and pick recommendations for your fantasy football
        league.
      </p>

      <div className={`status-badge ${health?.mcpServer === 'ok' ? 'status-ok' : 'status-warn'}`}>
        Yahoo connection: {health ? health.mcpServer : 'checking...'}
        {health?.mcpServer !== 'ok' && (
          <span className="status-hint"> - connect your Yahoo league in docs/YAHOO_SETUP.md</span>
        )}
      </div>

      <div className="card-grid">
        <Link to="/leagues" className="card">
          <h2>My Leagues</h2>
          <p>View your connected Yahoo leagues and jump into a live draft board.</p>
        </Link>
        <Link to="/mock" className="card">
          <h2>Mock Draft</h2>
          <p>Run a full mock draft against bot GMs using ADP-based rankings - no Yahoo league required.</p>
        </Link>
        <Link to="/players" className="card">
          <h2>Player Rankings</h2>
          <p>Search and filter players by position, team, bye week, ADP, and tier.</p>
        </Link>
      </div>
    </div>
  );
}
