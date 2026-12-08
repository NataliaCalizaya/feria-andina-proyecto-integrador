import type { ReactNode } from 'react';
import { cx } from '../utilidades/clases';
import estilos from './Tabla.module.css';

export interface ColumnaTabla<T> {
  clave: string;
  encabezado: string;
  render: (fila: T) => ReactNode;
  numerica?: boolean;
}

export interface TablaProps<T> {
  etiqueta: string;
  columnas: Array<ColumnaTabla<T>>;
  filas: T[];
  obtenerClave: (fila: T) => string | number;
}

export function Tabla<T>({ etiqueta, columnas, filas, obtenerClave }: TablaProps<T>) {
  return (
    <div className={estilos.contenedor}>
      <table className={estilos.tabla} aria-label={etiqueta}>
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th
                key={columna.clave}
                scope="col"
                className={cx(columna.numerica ? estilos.numerica : undefined)}
              >
                {columna.encabezado}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={obtenerClave(fila)}>
              {columnas.map((columna) => (
                <td
                  key={columna.clave}
                  data-etiqueta={columna.encabezado}
                  className={cx(columna.numerica ? estilos.numerica : undefined)}
                >
                  {columna.render(fila)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
