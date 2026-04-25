import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Portfolio from './pages/Portfolio';
import Sentiment from './pages/Sentiment';
import Login from './pages/Login';
import { SquaresFour, ChartPieSlice, Brain, SignOut, TrendUp } from '@phosphor-icons/react';

function AppLayout({ setIsAuthenticated }: { setIsAuthenticated: (v: boolean) => void }) {
  const location = useLocation();

  const user = JSON.parse(localStorage.getItem('user') || '{"name": "Demo User"}');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
  };

  const navItems = [
    { to: '/', icon: SquaresFour, label: 'Dashboard' },
    { to: '/portfolio', icon: ChartPieSlice, label: 'Portfolio' },
    { to: '/sentiment', icon: Brain, label: 'Sentiment AI' },
  ];

  return (
    <div className="grid gap-4 p-4 grid-cols-1 md:grid-cols-[220px_1fr] h-screen overflow-hidden bg-stone-100 text-stone-950">
      
      {/* ─── Sidebar ─── */}
      <div className="hidden md:flex flex-col overflow-y-auto pr-2 custom-scrollbar">
        
        {/* Account Toggle Mockup */}
        <div className="border-b mb-4 mt-2 pb-4 border-stone-300">
          <button className="flex p-0.5 hover:bg-stone-200 rounded transition-colors relative gap-2 w-full items-center">
            <img
              src={`https://api.dicebear.com/9.x/notionists/svg?seed=${user.name}`}
              alt="avatar"
              className="w-8 h-8 rounded shrink-0 bg-stone-200 shadow"
            />
            <div className="text-start truncate">
              <span className="text-sm font-bold block truncate">{user.name}</span>
              <span className="text-xs block text-stone-500 truncate">user@stocksense.idx</span>
            </div>
          </button>
        </div>

        {/* Nav section */}
        <nav className="space-y-1 flex-1">
          {navItems.map(({ to, icon: Icon, label }) => {
            const isActive = location.pathname === to || (to !== '/' && location.pathname.startsWith(to));
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center justify-start gap-2 w-full rounded px-2 py-1.5 text-sm transition-[box-shadow,_background-color,_color] ${
                  isActive
                    ? "bg-white text-stone-950 shadow"
                    : "hover:bg-stone-200 bg-transparent text-stone-500 shadow-none"
                }`}
              >
                <Icon size={18} className={isActive ? "text-violet-500" : ""} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom logout */}
        <div className="mt-4 border-t border-stone-300 pt-4">
          <button
            onClick={handleLogout}
            className="flex items-center justify-start gap-2 w-full rounded px-2 py-1.5 text-sm hover:bg-red-100 bg-transparent text-stone-500 hover:text-red-700 transition-colors"
          >
            <SignOut size={18} />
            <span>Log out</span>
          </button>
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <main className="bg-white rounded-lg shadow pb-24 md:pb-4 overflow-y-auto custom-scrollbar flex flex-col">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/sentiment" element={<Sentiment />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* ─── Mobile Bottom Navigation ─── */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full bg-white/90 backdrop-blur-xl border-t border-stone-200 z-50 px-6 py-3 flex justify-between items-center shadow-[0_-4px_24px_rgba(0,0,0,0.04)]" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        {navItems.map(({ to, icon: Icon, label }) => {
          const isActive = location.pathname === to || (to !== '/' && location.pathname.startsWith(to));
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-violet-500' : 'text-stone-400 hover:text-stone-600'}`}
            >
              <Icon size={24} weight={isActive ? "duotone" : "regular"} />
              <span className="text-[10px] font-semibold tracking-wide">{label}</span>
            </Link>
          );
        })}
        <button
          onClick={handleLogout}
          className="flex flex-col items-center gap-1 text-stone-400 hover:text-red-500 transition-colors"
        >
          <SignOut size={24} />
          <span className="text-[10px] font-semibold tracking-wide">Logout</span>
        </button>
      </nav>
    </div>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) setIsAuthenticated(true);
  }, []);

  if (!isAuthenticated) {
    return (
      <Router>
        <Routes>
          <Route path="*" element={<Login setAuth={setIsAuthenticated} />} />
        </Routes>
      </Router>
    );
  }

  return (
    <Router>
      <AppLayout setIsAuthenticated={setIsAuthenticated} />
    </Router>
  );
}

export default App;
