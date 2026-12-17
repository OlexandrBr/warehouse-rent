
import { useEffect, useState } from 'react';

export default function CompareCheckbox({ unitId }) {
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const ids = JSON.parse(localStorage.getItem('compareUnits') || '[]');
    setChecked(ids.includes(unitId));
  }, [unitId]);

  function toggle(e) {
    const ids = JSON.parse(localStorage.getItem('compareUnits') || '[]');

    if (e.target.checked) {
      if (ids.length >= 3) {
        alert('Можна порівнювати не більше 3 приміщень');
        return;
      }

      if (!ids.includes(unitId)) ids.push(unitId);
    } else {
      const index = ids.indexOf(unitId);
      if (index !== -1) ids.splice(index, 1);
    }

    localStorage.setItem('compareUnits', JSON.stringify(ids));
    setChecked(e.target.checked);
    window.dispatchEvent(new Event('compareUnitsChanged'));
  }

  return (
    <label className="flex items-center gap-2 text-sm cursor-pointer">
      <input type="checkbox" checked={checked} onChange={toggle} />
      Порівняти
    </label>
  );
}
