import { useEffect, useRef, type RefObject } from 'react';

const SELECTOR_ENFOCABLES = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Administra el foco y el cierre por Escape de un diálogo (modal o panel lateral).
 * Devuelve la referencia que debe asignarse al contenedor del diálogo.
 */
export function useDialogo(
  activo: boolean,
  onCerrar: () => void,
  puedeCerrar = true,
): RefObject<HTMLDivElement | null> {
  const contenedor = useRef<HTMLDivElement | null>(null);
  const cerrarRef = useRef(onCerrar);
  const puedeCerrarRef = useRef(puedeCerrar);

  useEffect(() => {
    cerrarRef.current = onCerrar;
  }, [onCerrar]);

  useEffect(() => {
    puedeCerrarRef.current = puedeCerrar;
  }, [puedeCerrar]);

  useEffect(() => {
    if (!activo) {
      return;
    }

    const elementoPrevio =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const nodo = contenedor.current;
    const enfocables = (): HTMLElement[] => {
      if (!nodo) {
        return [];
      }
      return Array.from(nodo.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES));
    };

    const primero = enfocables()[0];
    primero?.focus();

    function manejarTecla(evento: KeyboardEvent): void {
      if (evento.key === 'Escape') {
        if (puedeCerrarRef.current) {
          evento.preventDefault();
          cerrarRef.current();
        }
        return;
      }

      if (evento.key !== 'Tab') {
        return;
      }

      const lista = enfocables();
      const primeroEl = lista[0];
      const ultimoEl = lista[lista.length - 1];
      if (!primeroEl || !ultimoEl) {
        return;
      }

      const activoEl = document.activeElement;
      if (evento.shiftKey && (activoEl === primeroEl || activoEl === nodo)) {
        evento.preventDefault();
        ultimoEl.focus();
        return;
      }
      if (!evento.shiftKey && activoEl === ultimoEl) {
        evento.preventDefault();
        primeroEl.focus();
      }
    }

    document.addEventListener('keydown', manejarTecla);
    return () => {
      document.removeEventListener('keydown', manejarTecla);
      elementoPrevio?.focus();
    };
  }, [activo]);

  return contenedor;
}
