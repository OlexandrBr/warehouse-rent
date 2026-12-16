// Оформлення сторінок входу і реєстрації: зліва фото бази, справа форма у вигляді пропуску на КПП.
// Використання: <AuthShell title="Вхід" note="..." footer={...}>форма</AuthShell>

export default function AuthShell({ title, note, children, footer }) {
  return (
    <div className="grid md:grid-cols-2 min-h-[calc(100svh-4rem)]">
      {/* Фото бази (на телефоні ховаємо) */}
      <div className="relative hidden md:block">
        <img src="/img/warehouse.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-graphite via-graphite/40 to-transparent" />
        <div className="absolute left-10 right-10 bottom-10 text-white">
          <p className="font-display text-3xl lg:text-4xl font-bold leading-tight">Бокси, склад і офіс на одній базі</p>
          <p className="mt-3 text-slate-300 max-w-md">
            Заявка онлайн, договір і рахунки в особистому кабінеті, пропуск на в’їзд — у телефоні.
          </p>
        </div>
      </div>

      {/* Форма-пропуск */}
      <div className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white dark:bg-graphite-2 border-2 border-graphite dark:border-slate-500 rounded-md shadow-[6px_6px_0_rgba(36,39,44,0.15)] overflow-hidden">
          <div className="bg-graphite text-white px-6 pt-5 pb-4">
            <span className="text-sm text-hazard font-semibold">Пропуск на базу</span>
            <h1 className="font-display text-3xl font-bold mt-1">{title}</h1>
            {note && <p className="text-slate-300 text-sm mt-2">{note}</p>}
          </div>
          <div className="hazard h-2" />
          <div className="p-6">{children}</div>
          {footer && (
            <div className="px-6 py-4 border-t border-dashed border-graphite/30 dark:border-slate-500 text-sm text-steel">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
