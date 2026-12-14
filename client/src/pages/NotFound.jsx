import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-20 text-center">
      <h1 className="text-5xl font-bold mb-2">404</h1>
      <p className="text-slate-500 mb-6">Сторінку не знайдено (або її ще не зробили 🙂)</p>
      <Link to="/" className="text-brand-dark hover:underline">На головну</Link>
    </div>
  );
}
