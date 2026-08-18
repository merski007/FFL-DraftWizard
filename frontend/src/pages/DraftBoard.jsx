import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getLeagueSettings, getDraftResults, postRecommendations } from '../api/client';
import TeamNeedsPanel from '../components/TeamNeedsPanel';
import RecommendationList from '../components/RecommendationList';

const POLL_INTERVAL_MS = 6000;

export default function DraftBoard() {
  const { leagueKey } = useParams();
  const [settings, setSettings] = useState(null);
  const [draft, setDraft] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [error, setError] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => {
    getLeagueSettings(leagueKey).then(setSettings).catch(() => setError('Failed to load league settings.'));
  }, [leagueKey]);

  useEffect(() => {
    const teamKey = settings?.team_key || settings?.my_team?.team_key;

    async function poll() {
      try {
        const results = await getDraftResults(leagueKey);
        setDraft(results);

        if (teamKey) {
          const rec = await postRecommendations({ leagueKey, teamKey });
          setRecommendation(rec);
        }
      } catch {
        setError('Lost connection to the draft feed - retrying...');
      }
    }

    poll();
    pollRef.current = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(pollRef.current);
  }, [leagueKey, settings]);

  const picks = draft?.picks || draft?.draft_results || [];

  return (
    <div className="page draft-board-page">
      <h1>Live Draft Board</h1>
      <p className="muted">{leagueKey}</p>
      {error && <p className="status-warn">{error}</p>}

      <div className="draft-layout">
        <div className="panel draft-grid-panel">
          <h3>Picks ({picks.length})</h3>
          <table className="draft-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Round</th>
                <th>Team</th>
                <th>Player</th>
              </tr>
            </thead>
            <tbody>
              {picks.map((p, i) => (
                <tr key={i}>
                  <td>{p.pick || p.pick_number || i + 1}</td>
                  <td>{p.round}</td>
                  <td>{p.team_name || p.team_key}</td>
                  <td>{p.player_name || p.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="draft-sidebar">
          <TeamNeedsPanel needs={recommendation?.draftState?.needs || recommendation?.needs} />
          <RecommendationList
            recommendations={
              recommendation?.recommendation?.recommendations || recommendation?.recommendations
            }
          />
        </div>
      </div>
    </div>
  );
}
