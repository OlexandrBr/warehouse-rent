import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui.jsx';

// 3D-база важка (three.js), тому вантажимо її окремим файлом
const Base3D = lazy(() => import('../components/Base3D.jsx'));

export default function Home() {
  return (
    <>
      <section className="bg-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 py-10 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <h1 className="text-4xl font-bold mb-3">Оренда складів, боксів і офісів</h1>
            <p className="text-slate-300 text-lg max-w-xl">
              Погляньте на нашу базу в 3D: натисніть на будівлю, щоб зазирнути всередину,
              і оберіть вільне приміщення.
            </p>
          </div>
          <Link to="/catalog"><Button>Переглянути каталог</Button></Link>
        </div>
      </section>

      <Suspense fallback={<div className="h-[75vh] min-h-[520px] bg-slate-200 flex items-center justify-center text-slate-500">Завантаження 3D...</div>}>
        <Base3D />
      </Suspense>

      <section className="max-w-6xl mx-auto px-4 py-12 grid md:grid-cols-3 gap-6">
        {[
          ['Бокси', '10 боксів по 90 м², ворота 5 м, доступ 24/7'],
          ['Склади', 'Склад з рампою на 3 фури і секції всередині'],
          ['Офіси', 'Двоповерховий офіс поруч зі складами']
        ].map(([title, text]) => (
          <div key={title} className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-semibold text-lg mb-1">{title}</h3>
            <p className="text-slate-500">{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}
