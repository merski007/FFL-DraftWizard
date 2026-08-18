export default function RecommendationList({ recommendations, onDraft }) {
  if (!recommendations || recommendations.length === 0) {
    return (
      <div className="panel">
        <h3>Recommended Picks</h3>
        <p className="muted">No recommendations yet.</p>
      </div>
    );
  }

  return (
    <div className="panel">
      <h3>Recommended Picks</h3>
      <table className="rec-table">
        <thead>
          <tr>
            <th>Player</th>
            <th>Pos</th>
            <th>Tier</th>
            <th>Score</th>
            {onDraft && <th />}
          </tr>
        </thead>
        <tbody>
          {recommendations.map((p) => (
            <tr key={p.name}>
              <td>{p.name}</td>
              <td>
                <span className={`pos-badge pos-${(p.position || '').toLowerCase()}`}>{p.position}</span>
              </td>
              <td>{p.tier ?? '-'}</td>
              <td>{p.score ?? '-'}</td>
              {onDraft && (
                <td>
                  <button className="btn-small" onClick={() => onDraft(p)}>
                    Draft
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
