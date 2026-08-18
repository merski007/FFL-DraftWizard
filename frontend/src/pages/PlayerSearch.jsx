import { useEffect, useMemo, useState } from 'react';
import { getPlayers } from '../api/client';

const POSITIONS = ['ALL', 'QB', 'RB', 'WR', 'TE', 'K', 'DEF'];

export default function PlayerSearch() {
  const [players, setPlayers] = useState([]);
  const [position, setPosition] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState(null);

  useEffect(() => {
    setLoading(true);
    getPlayers({ position: position === 'ALL' ? undefined : position, search: search || undefined })
      .then((data) => {
        setPlayers(data.players || []);
        setSource(data.source);
      })
      .finally(() => setLoading(false));
  }, [position, search]);

  const sorted = useMemo(() => [...players].sort((a, b) => (a.rank || a.adp || 0) - (b.rank || b.adp || 0)), [players]);

  return (
    <div className="page">
      <h1>Player Rankings</h1>
      {source && <p className="muted">Source: {source}</p>}

      <div className="filters">
        <input
          type="text"
          placeholder="Search player name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={position} onChange={(e) => setPosition(e.target.value)}>
          {POSITIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="muted">Loading players...</p>
      ) : (
        <table className="rec-table full-width">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Player</th>
              <th>Pos</th>
              <th>Team</th>
              <th>Bye</th>
              <th>ADP</th>
              <th>Tier</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.name}>
                <td>{p.rank}</td>
                <td>{p.name}</td>
                <td>
                  <span className={`pos-badge pos-${(p.position || '').toLowerCase()}`}>{p.position}</span>
                </td>
                <td>{p.team}</td>
                <td>{p.bye}</td>
                <td>{typeof p.adp === 'number' ? p.adp.toFixed(1) : p.adp}</td>
                <td>{p.tier}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
