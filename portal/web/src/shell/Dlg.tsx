import { useEffect, useRef, type ReactNode } from 'react';

// A small window. It closes with Escape, with its own button, or by touching outside it.
export function Dlg({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog className="dlg" ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()} style={wide ? { width: `min(${wide}px, calc(100vw - 24px))` } : undefined} aria-label={title}>
      <div className="dlg-in">
        <div className="dlg-top">
          <h2>{title}</h2>
          <button type="button" className="dlg-x" aria-label="Close" onClick={() => ref.current?.close()}>×</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
