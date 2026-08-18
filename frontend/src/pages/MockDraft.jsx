import { useEffect, useMemo, useRef, useState } from 'react';
import { getRankings, postRecommendations } from '../api/client';
import RosterView from '../components/RosterView';
import TeamNeedsPanel from '../components/TeamNeedsPanel';
import RecommendationList from '../components/RecommendationList';

const ROSTER_SLOTS = 'QB:1,RB:2,WR:2,TE:1,FLEX:1,K:1,DEF:1,BENCH:6';
const TOTAL_ROUNDS = ROSTER_SLOTS.split(',').reduce((sum, pair) => sum + Number(pair.split(':')[1] || 0), 0);
const BOT_PICK_DELAY_MS = 900;

/** Standard snake draft order: team index (0-based) for a given 0-based overall pick. */
function teamIndexForPick(pickIndex, teamCount) {
  const round = Math.floor(pickIndex / teamCount);
  const posInRound = pickIndex % teamCount;
  return round % 2 === 0 ? posInRound : teamCount - 1 - posInRound;
}

function countByPosition(players) {
  return players.reduce((acc, p) => {
    acc[p.position] = (acc[p.position] || 0) + 1;
    return acc;
  }, {});
}

export default function MockDraft() {
  const [teamCount, setTeamCount] = useState(12);
  const [userSlot, setUserSlot] = useState(1);
  const [started, setStarted] = useState(false);
  const [players, setPlayers] = useState([]);
  const [picks, setPicks] = useState([]); // { pickIndex, teamIndex, player }
  const [recommendation, setRecommendation] = useState(null);
  const [loadingPick, setLoadingPick] = useState(false);
  const simulating = useRef(false);

  const totalPicks = teamCount * TOTAL_ROUNDS;
  const currentPickIndex = picks.length;
  const currentTeamIndex = teamIndexForPick(currentPickIndex, teamCount);
  const isUserTurn = currentTeamIndex === userSlot - 1;
  const draftedNames = useMemo(() => picks.map((p) => p.player.name), [picks]);
  const draftComplete = currentPickIndex >= totalPicks;

  const rosterFor = (teamIndex) => picks.filter((p) => p.teamIndex === teamIndex).map((p) => p.player);
  const userRoster = rosterFor(userSlot - 1);

  const availablePlayers = useMemo(() => {
    const drafted = new Set(draftedNames);
    return players.filter((p) => !drafted.has(p.name));
  }, [players, draftedNames]);

  async function startDraft() {
    const data = await getRankings();
    setPlayers(data.players || []);
    setPicks([]);
    setStarted(true);
  }

  function makePick(player) {
    setPicks((prev) => [...prev, { pickIndex: prev.length, teamIndex: currentTeamIndex, player }]);
    setRecommendation(null);
  }

  async function fetchRecommendationFor(teamIndex, availableForCall, topN) {
    const draftedByPosition = countByPosition(rosterFor(teamIndex));
    return postRecommendations({
      draftedByPosition,
      rosterSlots: ROSTER_SLOTS,
      draftedPlayerNames: [...draftedNames, ...picks.map((p) => p.player.name)],
      topN
    }).catch(() => null);
  }

  // Fetch recommendations for the user's own turn.
  useEffect(() => {
    if (!started || draftComplete || !isUserTurn) return;
    setLoadingPick(true);
    fetchRecommendationFor(userSlot - 1, availablePlayers, 10)
      .then(setRecommendation)
      .finally(() => setLoadingPick(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, currentPickIndex, isUserTurn]);

  // Auto-play bot turns.
  useEffect(() => {
    if (!started || draftComplete || isUserTurn || simulating.current) return;
    simulating.current = true;

    const timer = setTimeout(async () => {
      const rec = await fetchRecommendationFor(currentTeamIndex, availablePlayers, 3);
      const candidates = rec?.recommendations?.length ? rec.recommendations : availablePlayers.slice(0, 3);
      // Add a little randomness among the top options so bots aren't perfectly deterministic.
      const pick = candidates[Math.floor(Math.random() * candidates.length)] || availablePlayers[0];
      if (pick) makePick(pick);
      simulating.current = false;
    }, BOT_PICK_DELAY_MS);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, currentPickIndex, isUserTurn, draftComplete]);

  if (!started) {
    return (
      <div className="page">
        <h1>Mock Draft</h1>
        <p className="muted">Simulate a full snake draft against bot GMs using ADP-based rankings.</p>
        <div className="mock-setup">
          <label>
            Teams
            <input
              type="number"
              min="4"
              max="16"
              value={teamCount}
              onChange={(e) => setTeamCount(Number(e.target.value))}
            />
          </label>
          <label>
            Your draft slot
            <input
              type="number"
              min="1"
              max={teamCount}
              value={userSlot}
              onChange={(e) => setUserSlot(Number(e.target.value))}
            />
          </label>
          <button className="btn-primary" onClick={startDraft}>
            Start Mock Draft
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page draft-board-page">
      <h1>Mock Draft</h1>
      <p className="muted">
        Round {Math.floor(currentPickIndex / teamCount) + 1} of {TOTAL_ROUNDS} - Pick {currentPickIndex + 1} of{' '}
        {totalPicks} {draftComplete ? '(complete)' : isUserTurn ? '- your turn!' : `- Team ${currentTeamIndex + 1} picking...`}
      </p>

      <div className="draft-layout">
        <div className="panel draft-grid-panel">
          <h3>Draft Board</h3>
          <table className="draft-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Team</th>
                <th>Player</th>
                <th>Pos</th>
              </tr>
            </thead>
            <tbody>
              {picks.map((p) => (
                <tr key={p.pickIndex} className={p.teamIndex === userSlot - 1 ? 'my-pick' : ''}>
                  <td>{p.pickIndex + 1}</td>
                  <td>Team {p.teamIndex + 1}</td>
                  <td>{p.player.name}</td>
                  <td>{p.player.position}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {isUserTurn && !draftComplete && (
            <div className="available-players">
              <h4>Available Players</h4>
              <ul>
                {availablePlayers.slice(0, 15).map((p) => (
                  <li key={p.name}>
                    {p.name} ({p.position}, {p.team}){' '}
                    <button className="btn-small" onClick={() => makePick(p)} disabled={loadingPick}>
                      Draft
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="draft-sidebar">
          <TeamNeedsPanel needs={recommendation?.needs} />
          {isUserTurn && (
            <RecommendationList recommendations={recommendation?.recommendations} onDraft={makePick} />
          )}
          <RosterView roster={userRoster} />
        </div>
      </div>
    </div>
  );
}
