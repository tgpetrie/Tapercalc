import React, { useEffect, useId, useRef, useState } from 'react';

const DRAWINGS = {
  today: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v3m0 13v3m9.5-9.5h-3m-13 0h-3m16.2-6.7-2.1 2.1m-9.2 9.2-2.1 2.1m13.4 0-2.1-2.1M7.4 7.4 5.3 5.3" /></>,
  path: <><path d="M5 4.5h5.5a3 3 0 0 1 0 6H9a4 4 0 0 0 0 8h8" /><circle cx="5" cy="4.5" r="1.5" /><circle cx="19" cy="18.5" r="1.5" /></>,
  plan: <><rect x="5.5" y="3" width="13" height="18" rx="2" /><path d="M8 7h8m-7 4h1m4 0h1m-6 3h1m4 0h1m-6 3h1m4 0h1" /></>,
  book: <path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1v13M6 8h2m8 0h2M6 11h2m8 0h2" />,
  account: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="2.6" /><path d="M6.7 17c1-2 2.9-3 5.3-3s4.3 1 5.3 3" /></>,
  'sign-in': <path d="M11 4h8a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-8m-7-8h11m-4-4 4 4-4 4" />,
  sun: <><circle cx="12" cy="12" r="3.5" /><path d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2m-3.8-6.7-1.4 1.4M7.7 16.3l-1.4 1.4m0-12.4 1.4 1.4m8.6 8.6 1.4 1.4" /></>,
  contrast: <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" /></>,
  moon: <path d="M19.5 15.5A7.5 7.5 0 0 1 8.5 4.5 7.5 7.5 0 1 0 19.5 15.5Z" />,
  nightstand: <><path d="M4 19h16M7 16a5 5 0 0 1 10 0M12 4v3M4 8l2 2m14-2-2 2" /><path d="M9 19h6" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="m10 3-.6 2.5-1.5.9-2.4-.7-2 3.5 1.8 1.8v2l-1.8 1.8 2 3.5 2.4-.7 1.5.9L10 21h4l.6-2.5 1.5-.9 2.4.7 2-3.5-1.8-1.8v-2l1.8-1.8-2-3.5-2.4.7-1.5-.9L14 3z" /></>,
  wave: <path d="M3 10c3-4 5-4 8 0s5 4 10 0M3 15c3-4 5-4 8 0s5 4 10 0" />,
  balance: <path d="M12 3v17m-5 0h10M4 6h16M7 6l-3 7h6L7 6zm10 0-3 7h6zM4 13a3 3 0 0 0 6 0m4 0a3 3 0 0 0 6 0" />,
  sheet: <path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6" />,
  video: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m10 9 5 3-5 3z" /></>,
  medicine: <path d="M5 19a4.5 4.5 0 0 1 0-6.4l7.6-7.6a4.5 4.5 0 0 1 6.4 6.4L11.4 19A4.5 4.5 0 0 1 5 19zm4-10 6 6" />,
  search: <><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 4.5 4.5" /></>,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  down: <path d="m6 9 6 6 6-6" />,
  'tier-emergency': <><path d="M12 3.5 21 19.5H3z" /><path d="M12 9.5v4.5m0 2.6v.1" /></>,
  'tier-now': <path d="M7.2 3.8 9.6 8l-1.9 1.6a11 11 0 0 0 6.7 6.7l1.6-1.9 4.2 2.4-1 3.2c-7.6.4-14.5-6.5-14-14z" />,
  'tier-prompt': <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
};

export function CompassIcon({ name, size = 22 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {DRAWINGS[name]}
  </svg>;
}

export function EditorialRail({ children, as: List = 'div', className = '', label, wrap = false }) {
  const rail = useRef(null);
  const id = useId();
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const element = rail.current;
    const measure = () => {
      const start = element.scrollLeft < 2;
      const end = element.scrollLeft + element.clientWidth >= element.scrollWidth - 2;
      setEdges(current => current.start === start && current.end === end ? current : { start, end });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.addEventListener('scroll', measure, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', measure);
    };
  }, [children]);

  function scroll(direction) {
    const element = rail.current;
    const atEdge = direction < 0 ? edges.start : edges.end;
    if (atEdge) {
      if (wrap) element.scrollTo({ left: direction < 0 ? element.scrollWidth - element.clientWidth : 0 });
      return;
    }
    const first = element.firstElementChild;
    if (first) {
      const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
      element.scrollBy({ left: direction * (first.getBoundingClientRect().width + gap) });
    }
  }

  return <div className={`editorial-rail-frame${wrap ? ' editorial-rail-frame--wrap' : ''}`}>
    <div className="editorial-rail-controls" role="group" aria-label={`${label} controls`}>
      <button className="chip" type="button" aria-controls={id} aria-label={`Previous ${label}`}
        aria-disabled={!wrap && edges.start} onClick={() => scroll(-1)}>‹</button>
      <button className="chip" type="button" aria-controls={id} aria-label={`Next ${label}`}
        aria-disabled={!wrap && edges.end} onClick={() => scroll(1)}>›</button>
    </div>
    <List ref={rail} id={id} className={`editorial-rail ${className}`}>
      {children}
    </List>
  </div>;
}

export function DoorGrid({ items, onOpen, label, wrap }) {
  return <EditorialRail className="explore-grid" label={label} wrap={wrap}>
    {items.map(({ id, icon, title, description }) => <button className="explore-door" key={id} type="button" onClick={() => onOpen(id)}>
      <span className="explore-door__art"><CompassIcon name={icon} size={25} /><CompassIcon name="arrow" size={16} /></span>
      <span className="explore-door__title">{title}</span>
      {description && <span className="explore-door__description">{description}</span>}
    </button>)}
  </EditorialRail>;
}
