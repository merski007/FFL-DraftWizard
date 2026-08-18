export default function RosterView({ roster }) {
  const byPosition = (roster || []).reduce((acc, p) => {
    const pos = p.position || 'FLEX';
    acc[pos] = acc[pos] || [];
    acc[pos].push(p);
    return acc;
  }, {});

  return (
    <div className="panel">
      <h3>Your Roster ({(roster || []).length})</h3>
      {Object.keys(byPosition).length === 0 && <p className="muted">No picks yet.</p>}
      {Object.entries(byPosition).map(([pos, players]) => (
        <div key={pos} className="roster-group">
          <span className={`pos-badge pos-${pos.toLowerCase()}`}>{pos}</span>
          <ul>
            {players.map((p, i) => (
              <li key={`${p.name}-${i}`}>{p.name}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
