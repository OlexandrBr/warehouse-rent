import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Button } from '../components/ui.jsx';
import DoorRow from '../components/DoorRow.jsx';
import FlapText from '../components/FlapText.jsx';

// 3D-база важка (three.js), тому вантажимо її окремим файлом
const Base3D = lazy(() => import('../components/Base3D.jsx'));

// Паспорт бази: короткі факти
const FACTS = [
  ['Територія', '1,5 га під охороною'],
  ['Бокси', '10 боксів по 90 м²'],
  ['Склад', '970 м², три доки для фур'],
  ['Офіс', '640 м² на двох поверхах'],
  ['Доступ', 'цілодобово, КПП і камери']
];

const OFFERS = [
  {
    type: 'box', building: 'boxes', img: '/img/boxes.jpg', title: 'Бокси',
    text: 'Для речей, товару, інструментів або техніки. У ворота 5 метрів заїде бус, а висоти 6 метрів вистачить для стелажів.',
    facts: ['90 м² кожен', 'висота 6 м', 'світло і розетка']
  },
  {
    type: 'warehouse', building: 'warehouse', img: '/img/warehouse.jpg', title: 'Склад №1',
    text: 'Для логістики та оптової торгівлі. Три доки з вирівнювачами, стелажі на 5 рядів, секції-клітки й окремий офіс усередині.',
    facts: ['970 м²', 'висота 9 м', '3 доки для фур']
  },
  {
    type: 'office', building: 'office', img: '/img/office.jpg', title: 'Офіс',
    text: 'Двоповерхова будівля біля в’їзду: рецепція, open space на 16 робочих місць, переговорна, лаунж і окремий кабінет.',
    facts: ['640 м²', '2 поверхи', '16 робочих місць']
  }
];

const STEPS = [
  ['Оберіть приміщення', 'Подивіться базу в 3D, зайдіть усередину або знайдіть потрібне в каталозі.'],
  ['Подайте заявку', 'Вкажіть дату початку і на скільки місяців орендуєте. Потрібен лише акаунт.'],
  ['Отримайте договір', 'Адміністратор схвалює заявку, а договір і рахунки з’являються у вашому кабінеті.'],
  ['Оплатіть і користуйтеся', 'Оплачуйте рахунки щомісяця в кабінеті. Доступ на базу — цілодобово.']
];

// Показати будівлю в 3D-сцені нагорі
function show3D(building) {
  document.getElementById('base3d')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.dispatchEvent(new CustomEvent('base3d:focus', { detail: building }));
}

export default function Home() {
  const [units, setUnits] = useState([]);

  useEffect(() => {
    api('/units').then(setUnits).catch(() => setUnits([]));
  }, []);

  const freeBoxes = units.filter(u => u.type === 'box' && u.status === 'free').length;

  function priceOf(type) {
    const list = units.filter(u => u.type === type);
    if (list.length === 0) return null;
    return Math.min(...list.map(u => u.price_month));
  }

  function freeOf(type) {
    return units.filter(u => u.type === type && u.status === 'free').length;
  }

  return (
    <>
      {/* Перший екран: 3D-база на весь екран. Спочатку в'їзд через КПП, потім з'являється заголовок */}
      <section id="base3d" className="scroll-mt-16">
        <Suspense fallback={<div className="h-[calc(100svh-4rem)] min-h-[560px] bg-slate-300 dark:bg-[#0a101c] flex items-center justify-center text-steel">Завантаження 3D...</div>}>
          <Base3D className="h-[calc(100svh-4rem)] min-h-[560px]">
            <div className="fade-up pointer-events-none absolute z-20 inset-x-2 top-2 md:inset-x-auto md:top-auto md:left-6 md:bottom-6 md:max-w-xl">
              <div className="bg-graphite/90 text-white rounded-lg p-4 md:p-7 shadow-xl">
                <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-[1.08] tracking-tight">
                  Бокси, склад і&nbsp;офіс на одній базі
                </h1>
                <p className="hidden sm:block mt-4 text-slate-300 max-w-md">
                  Натисніть на будівлю, щоб зазирнути всередину, і подайте заявку на вільне приміщення онлайн.
                </p>
                <div className="pointer-events-auto mt-4 md:mt-6 flex flex-wrap gap-2 md:gap-3">
                  <a href="#doors"><Button className="md:px-5 md:py-3">Обрати бокс</Button></a>
                  <Link to="/catalog"><Button variant="light" className="md:px-5 md:py-3">Каталог приміщень</Button></Link>
                </div>
              </div>
            </div>
          </Base3D>
        </Suspense>
      </section>

      {/* Паспорт бази: короткі факти */}
      <section className="bg-graphite text-white">
        <dl className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-5 gap-x-6 gap-y-4">
          {FACTS.map(([k, v]) => (
            <div key={k} className="border-l-2 border-brand pl-3">
              <dt className="text-slate-400 text-sm">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Ряд воріт: які бокси вільні */}
      <section id="doors" className="max-w-6xl mx-auto px-4 py-16 scroll-mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold">
              {freeBoxes > 0 ? <>Зараз вільно боксів: <FlapText value={freeBoxes} /> з 10</> : 'Усі бокси зараз зайняті'}
            </h2>
            <p className="text-steel mt-2 max-w-xl">
              Відчинені ворота — бокс вільний, натисніть на нього, щоб подати заявку. Зачинені помаранчеві — бокс уже орендують.
            </p>
          </div>
          <Button variant="outline" onClick={() => show3D('boxes')}>Подивитися бокси в 3D</Button>
        </div>
        <DoorRow units={units} />
      </section>

      {/* Що здаємо */}
      <section className="bg-white border-y border-slate-300/70 dark:bg-[#1c1f24] dark:border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-16 space-y-16">
          <h2 className="font-display text-2xl md:text-3xl font-bold">Що можна орендувати</h2>
          {OFFERS.map((o, i) => {
            const price = priceOf(o.type);
            const free = freeOf(o.type);
            return (
              <article key={o.type} className="grid gap-8 md:grid-cols-2 md:items-center">
                <img
                  src={o.img}
                  alt={o.title}
                  loading="lazy"
                  className={'w-full aspect-[8/5] object-cover rounded-lg bg-slate-200 ' + (i % 2 ? 'md:order-2' : '')}
                />
                <div>
                  <h3 className="font-display text-2xl font-bold">{o.title}</h3>
                  <p className="text-steel mt-3 leading-relaxed">{o.text}</p>
                  <ul className="flex flex-wrap gap-2 mt-4">
                    {o.facts.map(f => (
                      <li key={f} className="px-3 py-1 rounded-md bg-concrete dark:bg-white/10 text-sm font-medium">{f}</li>
                    ))}
                  </ul>
                  <p className="mt-5 text-lg">
                    {price !== null && <>від <b><FlapText value={price.toLocaleString('uk-UA')} /> грн</b> на місяць</>}
                    {price !== null && (
                      <span className={'ml-3 text-sm font-semibold ' + (free ? 'text-free' : 'text-steel')}>
                        {free ? 'є вільні' : 'зараз зайнято'}
                      </span>
                    )}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Button onClick={() => show3D(o.building)}>Подивитися в 3D</Button>
                    <Link to={`/catalog?type=${o.type}`}><Button variant="outline">У каталозі</Button></Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Як орендувати: це послідовність кроків, тому з номерами */}
      <section id="how" className="max-w-6xl mx-auto px-4 py-16 scroll-mt-16">
        <h2 className="font-display text-2xl md:text-3xl font-bold mb-8">Як орендувати</h2>
        <ol className="grid gap-6 md:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="relative pt-6 border-t-4 border-graphite dark:border-slate-500">
              <span className="absolute -top-4 left-0 w-7 h-7 rounded-full bg-brand text-white font-display text-sm font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <h3 className="font-semibold text-lg">{title}</h3>
              <p className="text-steel mt-2 text-sm leading-relaxed">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Заклик до дії */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="bg-graphite text-white rounded-lg overflow-hidden dark:ring-1 dark:ring-white/10">
          <div className="hazard h-2" />
          <div className="px-6 py-10 md:px-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl font-bold">Знайдіть приміщення під свою задачу</h2>
              <p className="text-slate-300 mt-2">У каталозі можна відфільтрувати за типом, площею і ціною.</p>
            </div>
            <Link to="/catalog"><Button className="px-6 py-3 whitespace-nowrap">Відкрити каталог</Button></Link>
          </div>
        </div>
      </section>
    </>
  );
}
