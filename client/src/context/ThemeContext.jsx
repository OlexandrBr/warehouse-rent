// День / ніч для всього сайту. Вночі на 3D-базі світять ліхтарі,
// а весь сайт переходить у темну тему (клас "dark" на <html>).

import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [night, setNight] = useState(() => localStorage.getItem('night') === '1');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', night);
    localStorage.setItem('night', night ? '1' : '0');
  }, [night]);

  return (
    <ThemeContext.Provider value={{ night, toggleNight: () => setNight(n => !n) }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
