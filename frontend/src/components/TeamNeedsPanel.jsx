export default function TeamNeedsPanel({ needs }) {
  if (!needs) return null;
  const positions = Object.keys(needs);

  return (
    <div className="panel needs-panel">
      <h3>Team Needs</h3>
      <ul className="needs-list">
        {positions.map((pos) => {
          const n = needs[pos];
          const pct = Math.round(n.urgency * 100);
          return (
            <li key={pos} className="needs-item">
              <span className="needs-pos">{pos}</span>
              <span className="needs-count">
                {n.have}/{n.required}
              </span>
              <div className="needs-bar">
                <div className="needs-bar-fill" style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
