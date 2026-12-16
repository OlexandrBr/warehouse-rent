// Меню адмінки: темна панель «пульт керування» з вкладками. Нові розділи адмінки додаємо сюди.
import { NavLink } from 'react-router-dom';

const links = [
  ['/admin/requests', 'Заявки'],
  ['/admin/units', 'Приміщення'],
  ['/admin/users', 'Користувачі'],
  ['/admin/stats', 'Статистика']
];

export default function AdminNav() {
  return (
    <div className="mb-6 rounded-lg overflow-hidden bg-graphite text-white">
      <div className="px-5 pt-5 pb-4">
        <span className="text-sm text-hazard font-semibold">Пульт керування базою</span>
        <h1 className="font-display text-2xl md:text-3xl font-bold mt-1">Адмін-панель</h1>
      </div>
      <nav className="flex overflow-x-auto px-3 gap-1">
        {links.map(([to, text]) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              'px-4 py-2.5 rounded-t-md text-sm font-semibold whitespace-nowrap ' +
              (isActive
                ? 'bg-concrete text-graphite dark:bg-[#16181c] dark:text-white'
                : 'text-slate-300 hover:text-white hover:bg-white/10')
            }
          >
            {text}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
