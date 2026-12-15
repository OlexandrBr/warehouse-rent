// Перекидне табло, як на вокзалі: кожен символ «перегортається» по черзі,
// коли табло з'являється на екрані.

import { useEffect, useRef, useState } from 'react';

export default function FlapText({ value }) {
  const text = String(value);
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setShown(true);
        io.disconnect();
      }
    }, { threshold: 0.6 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} className="inline-flex gap-[0.08em] [perspective:400px]" aria-label={text}>
      {[...text].map((ch, i) =>
        ch.trim() === '' ? (
          <span key={i} className="w-[0.25em]" />
        ) : (
          <span
            key={text + i}
            className={'flap ' + (shown ? 'flap-go' : 'opacity-0')}
            style={{ animationDelay: `${i * 70}ms` }}
            aria-hidden="true"
          >
            {ch}
          </span>
        )
      )}
    </span>
  );
}
