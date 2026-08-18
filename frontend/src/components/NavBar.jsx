import { NavLink } from 'react-router-dom';

export default function NavBar() {
  return (
    <header className="navbar">
      <div className="navbar-brand">🏈 FFL Draft Wizard</div>
      <nav>
        <NavLink to="/" end>
          Home
        </NavLink>
        <NavLink to="/leagues">My Leagues</NavLink>
        <NavLink to="/mock">Mock Draft</NavLink>
        <NavLink to="/players">Players</NavLink>
      </nav>
    </header>
  );
}
