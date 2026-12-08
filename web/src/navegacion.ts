import { useEffect, useState } from 'react';
import type { UsuarioAutenticado } from './dominio';

export interface RutaLogin {
  nombre: 'login';
}

export interface RutaCompradorCatalogo {
  nombre: 'comprador-catalogo';
}

export interface RutaCompradorPedidos {
  nombre: 'comprador-pedidos';
}

export interface RutaCompradorPedido {
  nombre: 'comprador-pedido';
  id: number;
}

export interface RutaCooperativaInicio {
  nombre: 'cooperativa-inicio';
}

export interface RutaCooperativaProductos {
  nombre: 'cooperativa-productos';
}

export interface RutaCooperativaPedidos {
  nombre: 'cooperativa-pedidos';
}

export interface RutaCooperativaPedido {
  nombre: 'cooperativa-pedido';
  id: number;
}

export interface RutaCooperativaVentas {
  nombre: 'cooperativa-ventas';
}

export interface RutaNoEncontrada {
  nombre: 'no-encontrada';
}

export type Vista =
  | RutaLogin
  | RutaCompradorCatalogo
  | RutaCompradorPedidos
  | RutaCompradorPedido
  | RutaCooperativaInicio
  | RutaCooperativaProductos
  | RutaCooperativaPedidos
  | RutaCooperativaPedido
  | RutaCooperativaVentas
  | RutaNoEncontrada;

function parsearId(valor: string | undefined): number | null {
  if (valor === undefined || !/^\d+$/.test(valor)) {
    return null;
  }
  const numero = Number(valor);
  return Number.isSafeInteger(numero) && numero >= 1 ? numero : null;
}

/**
 * Convierte el hash del navegador en una vista tipada.
 */
export function parsearHash(hash: string): Vista {
  const limpio = hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  if (limpio.length === 0 || limpio === 'login') {
    return { nombre: 'login' };
  }

  const partes = limpio.split('/').filter((parte) => parte.length > 0);
  const seccion = partes[0];
  const subseccion = partes[1];
  const tercero = partes[2];

  if (seccion === 'comprador') {
    if (subseccion === undefined) {
      return { nombre: 'comprador-catalogo' };
    }
    if (subseccion === 'pedidos') {
      if (tercero === undefined) {
        return { nombre: 'comprador-pedidos' };
      }
      const id = parsearId(tercero);
      return id === null
        ? { nombre: 'no-encontrada' }
        : { nombre: 'comprador-pedido', id };
    }
    return { nombre: 'no-encontrada' };
  }

  if (seccion === 'cooperativa') {
    if (subseccion === undefined) {
      return { nombre: 'cooperativa-inicio' };
    }
    if (subseccion === 'productos') {
      return { nombre: 'cooperativa-productos' };
    }
    if (subseccion === 'pedidos') {
      if (tercero === undefined) {
        return { nombre: 'cooperativa-pedidos' };
      }
      const id = parsearId(tercero);
      return id === null
        ? { nombre: 'no-encontrada' }
        : { nombre: 'cooperativa-pedido', id };
    }
    if (subseccion === 'ventas') {
      return { nombre: 'cooperativa-ventas' };
    }
    return { nombre: 'no-encontrada' };
  }

  return { nombre: 'no-encontrada' };
}

export function hashDeVista(vista: Vista): string {
  switch (vista.nombre) {
    case 'login':
      return '#/login';
    case 'comprador-catalogo':
      return '#/comprador';
    case 'comprador-pedidos':
      return '#/comprador/pedidos';
    case 'comprador-pedido':
      return `#/comprador/pedidos/${vista.id}`;
    case 'cooperativa-inicio':
      return '#/cooperativa';
    case 'cooperativa-productos':
      return '#/cooperativa/productos';
    case 'cooperativa-pedidos':
      return '#/cooperativa/pedidos';
    case 'cooperativa-pedido':
      return `#/cooperativa/pedidos/${vista.id}`;
    case 'cooperativa-ventas':
      return '#/cooperativa/ventas';
    default:
      return '#/login';
  }
}

/**
 * Resuelve la vista efectiva según la sesión: sin sesión siempre login y
 * cada rol solo accede a sus propias secciones.
 */
export function resolverVista(
  vista: Vista,
  usuario: UsuarioAutenticado | null,
): Vista {
  if (usuario === null) {
    return { nombre: 'login' };
  }

  if (usuario.rol === 'cooperativa') {
    switch (vista.nombre) {
      case 'cooperativa-inicio':
      case 'cooperativa-productos':
      case 'cooperativa-pedidos':
      case 'cooperativa-pedido':
      case 'cooperativa-ventas':
        return vista;
      default:
        return { nombre: 'cooperativa-inicio' };
    }
  }

  switch (vista.nombre) {
    case 'comprador-catalogo':
    case 'comprador-pedidos':
    case 'comprador-pedido':
      return vista;
    default:
      return { nombre: 'comprador-catalogo' };
  }
}

/**
 * Hook que sigue los cambios de hash del navegador.
 */
export function useRuta(): Vista {
  const [ruta, setRuta] = useState<Vista>(() => parsearHash(window.location.hash));

  useEffect(() => {
    const manejarCambio = (): void => {
      setRuta(parsearHash(window.location.hash));
    };
    window.addEventListener('hashchange', manejarCambio);
    return () => {
      window.removeEventListener('hashchange', manejarCambio);
    };
  }, []);

  return ruta;
}
