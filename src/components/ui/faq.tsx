'use client';

import { useEffect, useRef } from 'react';
import { BidiText } from './bidi-text';

type FaqProps = {
  items: readonly { question: string; answer: string }[];
};

export function Faq({ items }: FaqProps) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const details = [...(root.current?.querySelectorAll('details') || [])];
    const sync = () =>
      details.forEach((item) =>
        item
          .querySelector('summary')
          ?.setAttribute('aria-expanded', String(item.open)),
      );
    details.forEach((item) => item.addEventListener('toggle', sync));
    sync();
    return () =>
      details.forEach((item) => item.removeEventListener('toggle', sync));
  }, [items]);
  return (
    <div ref={root} className="faq-list">
      {items.map((item, index) => (
        <details
          className="faq-item"
          key={item.question}
          data-reveal
          data-reveal-kind="small"
        >
          <summary aria-controls={`faq-answer-${index}`}>
            <span className="faq-question">
              <BidiText>{item.question}</BidiText>
            </span>
            <span className="faq-icon" aria-hidden="true">
              +
            </span>
          </summary>
          <div className="faq-answer" id={`faq-answer-${index}`}>
            <p>
              <BidiText>{item.answer}</BidiText>
            </p>
          </div>
        </details>
      ))}
    </div>
  );
}
