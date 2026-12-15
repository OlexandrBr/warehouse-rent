// Ряд воріт боксів, як на справжній будівлі.
// Зачинені помаранчеві ворота — бокс зайнятий, відчинені — вільний (можна орендувати).

import { useState } from 'react';
import RequestForm from './RequestForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function DoorRow({ units }) {
  const { user } = useAuth();
  const [unit, setUnit] = useState(null);

  const boxes = units
    .filter(u => (u.model_key || '').startsWith('box_'))
    .sort((a, b) => a.model_key.localeCompare(b.model_key));

  if (boxes.length === 0) return null;

  return (
    <>
      <div className="cladding rounded-t-lg px-3 sm:px-5 pt-5 overflow-x-auto">
        <div className="grid grid-cols-10 gap-2 sm:gap-3 min-w-[640px]">
          {boxes.map(b => {
            const free = b.status === 'free';
            const num = b.model_key.slice(4);
            return (
              <button
                key={b.id}
                disabled={!free || user?.role === 'admin'}
                onClick={() => setUnit(b)}
                title={free ? `${b.title}: вільний, натисніть, щоб орендувати` : `${b.title}: зайнятий`}
                className="group text-left disabled:cursor-default"
              >
                <span className="block mx-auto w-10 text-center bg-brand text-white font-display text-xs font-bold rounded-sm py-0.5 mb-2">
                  {num}
                </span>
                <span className="relative block aspect-[5/6] rounded-t-sm overflow-hidden bg-[#15171a] ring-1 ring-black/40">
                  {free ? (
                    <>
                      {/* Відчинені ворота: видно порожній бокс і зелену підлогу */}
                      <span className="door-slats absolute inset-x-0 top-0 h-[12%] transition-all duration-500 group-hover:h-[6%]" />
                      <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-free/70 to-transparent" />
                      <span className="absolute inset-x-0 bottom-2 text-center text-[11px] sm:text-xs font-semibold text-white">
                        вільний
                      </span>
                    </>
                  ) : (
                    <span className="door-slats absolute inset-0" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {/* Бетонний майданчик перед воротами з жовтою розміткою */}
      <div className="h-6 bg-[#c9cbc8] rounded-b-lg border-t-4 border-hazard/80" />

      {unit && <RequestForm unit={unit} onClose={() => setUnit(null)} />}
    </>
  );
}
