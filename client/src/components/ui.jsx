// Спільні UI-компоненти. Використовуйте їх на своїх сторінках,
// щоб весь сайт виглядав однаково.

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-brand hover:bg-brand-dark text-slate-900',
    dark: 'bg-slate-800 hover:bg-slate-700 text-white',
    outline: 'border border-slate-300 hover:bg-slate-100 text-slate-700',
    danger: 'bg-red-600 hover:bg-red-700 text-white'
  };
  return (
    <button
      className={`px-4 py-2 rounded-lg font-medium transition disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({ label, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-sm text-slate-600 mb-1">{label}</span>}
      <input
        className={`w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-brand ${className}`}
        {...props}
      />
    </label>
  );
}

export function Select({ label, children, ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-sm text-slate-600 mb-1">{label}</span>}
      <select
        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-brand"
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function Card({ children, className = '' }) {
  return <div className={`bg-white rounded-xl shadow-sm border border-slate-200 ${className}`}>{children}</div>;
}

export function Badge({ children, color = 'slate' }) {
  const colors = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-green-100 text-green-700',
    red: 'bg-red-100 text-red-700',
    yellow: 'bg-amber-100 text-amber-700'
  };
  return <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${colors[color]}`}>{children}</span>;
}

export function ErrorText({ children }) {
  if (!children) return null;
  return <p className="text-red-600 text-sm">{children}</p>;
}

export function PageTitle({ children }) {
  return <h1 className="text-2xl font-bold mb-6">{children}</h1>;
}
