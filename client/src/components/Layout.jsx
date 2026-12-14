import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const linkClass = ({ isActive }) =>
    'px-3 py-2 rounded-lg ' + (isActive ? 'bg-slate-700 text-white' : 'text-slate-300 hover:text-white');

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-slate-900">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-bold text-white">
            Склад<span className="text-brand">Оренда</span>
          </Link>

          <nav className="flex items-center gap-2">
            <NavLink to="/catalog" className={linkClass}>Каталог</NavLink>

            {user ? (
              <>
                {user.role === 'admin' && <NavLink to="/admin" className={linkClass}>Адмінка</NavLink>}
                {user.role === 'tenant' && <NavLink to="/cabinet" className={linkClass}>Кабінет</NavLink>}
                <span className="text-slate-400 text-sm ml-2">{user.name}</span>
                <button
                  onClick={() => { logout(); navigate('/'); }}
                  className="ml-2 px-3 py-2 text-slate-300 hover:text-white"
                >
                  Вийти
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>Вхід</NavLink>
                <Link to="/register" className="ml-1 px-4 py-2 rounded-lg bg-brand hover:bg-brand-dark text-slate-900 font-medium">
                  Реєстрація
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-slate-900 text-slate-400 text-sm text-center py-4">
        © 2026 СкладОренда — командний проєкт IT Step
      </footer>
    </div>
  );
}
