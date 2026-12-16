import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

// Логотип: помаранчевий куб у шестикутнику (як на вивісці офісу в 3D)
export function LogoMark({ className = 'w-8 h-8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M16 2 28 9v14L16 30 4 23V9z" fill="#ee6a12" />
      <path d="M16 8.5 22.5 12v8L16 23.5 9.5 20v-8z" fill="none" stroke="#24272c" strokeWidth="2" strokeLinejoin="round" />
      <path d="M9.5 12 16 15.5 22.5 12M16 15.5v8" fill="none" stroke="#24272c" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

// compact — на вузькому телефоні в шапці лишається тільки значок
export function Logo({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 text-white" aria-label="СкладОренда, на головну">
      <LogoMark />
      <span className={'font-display text-lg font-bold tracking-tight ' + (compact ? 'max-sm:hidden' : '')}>
        Склад<span className="text-brand">Оренда</span>
      </span>
    </Link>
  );
}

// Перемикач день / ніч: сонце або місяць
function NightToggle() {
  const { night, toggleNight } = useTheme();
  return (
    <button
      onClick={toggleNight}
      aria-pressed={night}
      title={night ? 'Увімкнути день' : 'Увімкнути ніч'}
      className="w-9 h-9 rounded-md flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10"
    >
      <span className="sr-only">{night ? 'День' : 'Ніч'}</span>
      {night ? (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
      )}
    </button>
  );
}

// При переході на іншу сторінку екран закривають рулонні ворота і піднімаються
function Shutter() {
  const location = useLocation();
  const first = useRef(true);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setCount(c => c + 1);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return count > 0 ? <div key={count} className="shutter" aria-hidden="true" /> : null;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const linkClass = ({ isActive }) =>
    'px-2 sm:px-3 py-2 rounded-md text-sm font-medium ' + (isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:text-white');

  return (
    <div className="min-h-screen flex flex-col">
      <Shutter />
      <header className="bg-graphite border-b border-white/5 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Logo compact />

          <nav className="flex items-center sm:gap-1">
            <NightToggle />
            <NavLink to="/catalog" className={linkClass}>Каталог</NavLink>
            <a href="/#how" className="hidden sm:block px-3 py-2 rounded-md text-sm font-medium text-slate-300 hover:text-white">
              Як орендувати
            </a>

            {user ? (
              <>
                {user.role === 'admin' && <NavLink to="/admin" className={linkClass}>Адмінка</NavLink>}
                {user.role === 'tenant' && <NavLink to="/cabinet" className={linkClass}>Кабінет</NavLink>}
                {user.role === 'tenant' && (
                  <NavLink to="/favorites" title="Обране" className={({ isActive }) => 'w-9 h-9 rounded-md flex items-center justify-center hover:bg-white/10 ' + (isActive ? 'text-brand' : 'text-slate-300 hover:text-white')}>
                    <span className="sr-only">Обране</span>
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
                    </svg>
                  </NavLink>
                )}
                {/* Профіль: кружечок з першою літерою імені */}
                <NavLink to="/profile" title="Профіль" className="ml-1 flex items-center gap-2 text-sm text-slate-300 hover:text-white">
                  <span className="w-8 h-8 rounded-full bg-graphite-2 border border-white/15 flex items-center justify-center font-semibold text-white">
                    {user.name.trim()[0]?.toUpperCase()}
                  </span>
                  <span className="hidden md:inline">{user.name}</span>
                </NavLink>
                <button
                  onClick={() => { logout(); navigate('/'); }}
                  title="Вийти"
                  className="ml-1 px-2 sm:px-3 py-2 text-sm text-slate-300 hover:text-white"
                >
                  <span className="hidden sm:inline">Вийти</span>
                  {/* На телефоні замість слова — значок дверей зі стрілкою */}
                  <svg viewBox="0 0 24 24" className="w-5 h-5 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 16l4-4-4-4M14 12H4" />
                  </svg>
                  <span className="sr-only sm:hidden">Вийти</span>
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>Вхід</NavLink>
                <Link to="/register" className="ml-1 px-4 py-2 rounded-md bg-brand hover:bg-brand-dark text-white text-sm font-semibold">
                  Реєстрація
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>

      <footer className="bg-graphite text-slate-400 text-sm">
        <div className="hazard h-2" />
        <div className="max-w-6xl mx-auto px-4 py-10 grid gap-8 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm">
              Бокси, склад і офіс в оренду на одній охоронюваній базі. Доступ цілодобово, під’їзд для фур.
            </p>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-2">Сайт</h3>
            <ul className="space-y-1">
              <li><Link to="/catalog" className="hover:text-white">Каталог приміщень</Link></li>
              <li><a href="/#how" className="hover:text-white">Як орендувати</a></li>
              <li><Link to="/register" className="hover:text-white">Реєстрація</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-2">Проєкт</h3>
            <p>Командний проєкт з веброзробки, IT Step, 2026</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
