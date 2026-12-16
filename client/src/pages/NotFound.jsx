// 404: зачинені ворота з табличкою «404»
import { Link } from 'react-router-dom';
import { Button } from '../components/ui.jsx';

export default function NotFound() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16 text-center">
      <div className="mx-auto max-w-sm cladding p-4 pt-3 rounded-t-md">
        <div className="mx-auto w-20 mb-3 py-1 bg-brand text-white font-display font-bold rounded-sm">404</div>
        <div className="door-slats h-48 rounded-sm" />
      </div>
      <div className="hazard h-3 max-w-sm mx-auto" />

      <h1 className="font-display text-3xl md:text-4xl font-bold mt-8">Такого бокса на базі немає</h1>
      <p className="text-steel mt-3">Сторінку не знайдено. Можливо, посилання застаріло або в адресі помилка.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/"><Button>На головну</Button></Link>
        <Link to="/catalog"><Button variant="outline">До каталогу</Button></Link>
      </div>
    </div>
  );
}
