// Спільні UI-компоненти. Використовуйте їх на своїх сторінках,
// щоб весь сайт виглядав однаково.
// Кольори: brand (помаранчевий), graphite (темний), concrete (фон), steel (сірий текст).

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'btn-door bg-brand hover:bg-brand-dark text-white',
    dark: 'btn-door bg-graphite hover:bg-graphite-2 text-white dark:bg-slate-600 dark:hover:bg-slate-500',
    outline: 'border border-slate-300 bg-white/60 hover:bg-white text-graphite dark:bg-white/5 dark:border-white/15 dark:text-slate-100 dark:hover:bg-white/10',
    light: 'border border-white/30 hover:bg-white/10 text-white',
    danger: 'bg-red-600 hover:bg-red-700 text-white'
  };
  return (
    <button
      className={`px-4 py-2 rounded-md font-semibold transition-colors disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({ label, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-sm text-steel mb-1">{label}</span>}
      <input
        className={`w-full px-3 py-2 rounded-md border border-slate-300 bg-white focus:outline-none focus:border-brand dark:bg-white/5 dark:border-white/15 ${className}`}
        {...props}
      />
    </label>
  );
}

export function Select({ label, children, ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-sm text-steel mb-1">{label}</span>}
      <select
        className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white focus:outline-none focus:border-brand dark:bg-graphite-2 dark:border-white/15"
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function Card({ children, className = '' }) {
  return <div className={`bg-white rounded-lg border border-slate-300/70 dark:bg-graphite-2 dark:border-white/10 ${className}`}>{children}</div>;
}

export function Badge({ children, color = 'slate' }) {
  const colors = {
    slate: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    green: 'bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300',
    red: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
    yellow: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300'
  };
  return <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${colors[color]}`}>{children}</span>;
}

export function ErrorText({ children }) {
  if (!children) return null;
  return <p className="text-red-600 text-sm">{children}</p>;
}

export function PageTitle({ children }) {
  return <h1 className="font-display text-2xl md:text-3xl font-bold mb-6">{children}</h1>;
}
