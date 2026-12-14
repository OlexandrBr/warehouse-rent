import { Link } from 'react-router-dom';
import { Button } from '../components/ui.jsx';

export default function Home() {
  return (
    <>
      <section className="bg-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 py-20">
          <h1 className="text-4xl font-bold mb-4">Оренда складів, боксів і офісів</h1>
          <p className="text-slate-300 text-lg mb-8 max-w-xl">
            Оберіть приміщення в каталозі, подайте заявку онлайн і стежте за договором та рахунками в особистому кабінеті.
          </p>
          <Link to="/catalog"><Button>Переглянути каталог</Button></Link>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-12 grid md:grid-cols-3 gap-6">
        {[
          ['Бокси', 'Від 4 м² для особистих речей'],
          ['Склади', 'Великі приміщення з рампою'],
          ['Офіси', 'Поруч зі складами']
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
