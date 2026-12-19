import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Catalog from './pages/Catalog.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import NotFound from './pages/NotFound.jsx';
import AdminRequests from './pages/AdminRequests.jsx';
import AdminUnits from './pages/AdminUnits.jsx';
import AdminUsers from './pages/AdminUsers.jsx';
import AdminStats from './pages/AdminStats.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Favorites from './pages/Favorites.jsx';
import Compare from './pages/Compare.jsx';
import Cabinet from './pages/Cabinet.jsx';
import UnitPage from './pages/UnitPage.jsx';
import Profile from './pages/Profile.jsx';

// Пускає на сторінку тільки авторизованих (і за потреби тільки адміна)
function Private({ children, admin }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8">Завантаження...</p>;
  if (!user) return <Navigate to="/login" />;
  if (admin && user.role !== 'admin') return <Navigate to="/" />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/units/:id" element={<UnitPage />} />
        <Route path="/profile" element={<Private><Profile /></Private>} />
        <Route path="/favorites" element={<Private><Favorites /></Private>} />
        <Route path="/compare" element={<Compare />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/admin" element={<Navigate to="/admin/requests" />} />
        <Route path="/admin/requests" element={<Private admin><AdminRequests /></Private>} />
        <Route path="/admin/units" element={<Private admin><AdminUnits /></Private>} />
        <Route path="/admin/users" element={<Private admin><AdminUsers /></Private>} />
        <Route path="/admin/stats" element={<Private admin><AdminStats /></Private>} />

        {/* Сюди додаємо нові сторінки:
            /units/:id        — US-18 (Ілля) — готово
            /cabinet          — US-11 (Даня), обгорнути в <Private>
            /profile          — US-12 (Ілля) — готово */}
        <Route path="/cabinet" element={<Private><Cabinet /></Private>} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
