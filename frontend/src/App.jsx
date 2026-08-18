import { BrowserRouter, Routes, Route } from 'react-router-dom';
import NavBar from './components/NavBar';
import Home from './pages/Home';
import LeagueSelect from './pages/LeagueSelect';
import DraftBoard from './pages/DraftBoard';
import MockDraft from './pages/MockDraft';
import PlayerSearch from './pages/PlayerSearch';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <NavBar />
      <main className="app-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/leagues" element={<LeagueSelect />} />
          <Route path="/draft/:leagueKey" element={<DraftBoard />} />
          <Route path="/mock" element={<MockDraft />} />
          <Route path="/players" element={<PlayerSearch />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
