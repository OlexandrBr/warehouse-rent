// Меню адмінки. Нові розділи адмінки додаємо сюди.
import { NavLink } from 'react-router-dom';

const links = [
  ['/admin/requests', 'Заявки'],
  ['/admin/units', 'Приміщення'],
  ['/admin/users', 'Користувачі'],
  ['/admin/stats', 'Статистика']
];

export default function AdminNav() {
  return (
    <div className="flex gap-2 mb-6 border-b border-slate-200">
      {links.map(([to, text]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            'px-4 py-2 -mb-px border-b-2 ' +
            (isActive ? 'border-brand text-slate-900 font-medium' : 'border-transparent text-slate-500 hover:text-slate-800')
          }
        >
          {text}
        </NavLink>
      ))}
    </div>
  );
}
