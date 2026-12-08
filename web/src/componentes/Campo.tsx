import { cx } from '../utilidades/clases';
import estilos from './Campo.module.css';

export type TipoCampo = 'text' | 'email' | 'password' | 'number' | 'month';

export interface CampoProps {
  id: string;
  etiqueta: string;
  valor: string;
  alCambiar: (valor: string) => void;
  tipo?: TipoCampo;
  nombre?: string;
  ayuda?: string;
  error?: string | null;
  requerido?: boolean;
  autoComplete?: string;
  placeholder?: string;
  autoFocus?: boolean;
  deshabilitado?: boolean;
  min?: number;
  max?: number;
  step?: number;
  inputMode?: 'text' | 'numeric' | 'decimal';
}

export function Campo({
  id,
  etiqueta,
  valor,
  alCambiar,
  tipo = 'text',
  nombre,
  ayuda,
  error,
  requerido = false,
  autoComplete,
  placeholder,
  autoFocus = false,
  deshabilitado = false,
  min,
  max,
  step,
  inputMode,
}: CampoProps) {
  const idAyuda = ayuda !== undefined ? `${id}-ayuda` : undefined;
  const idError = error !== null && error !== undefined ? `${id}-error` : undefined;
  const descrito = [idAyuda, idError].filter((valorId): valorId is string => valorId !== undefined);

  return (
    <div className={estilos.campo}>
      <label htmlFor={id} className={estilos.etiqueta}>
        {etiqueta}
      </label>
      <input
        id={id}
        name={nombre ?? id}
        type={tipo}
        className={cx(estilos.entrada, error ? estilos.entradaInvalida : undefined)}
        value={valor}
        onChange={(evento) => alCambiar(evento.target.value)}
        required={requerido}
        autoComplete={autoComplete}
        placeholder={placeholder}
        autoFocus={autoFocus}
        disabled={deshabilitado}
        min={min}
        max={max}
        step={step}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={descrito.length > 0 ? descrito.join(' ') : undefined}
      />
      {ayuda !== undefined && (
        <p id={idAyuda} className={estilos.ayuda}>
          {ayuda}
        </p>
      )}
      {idError !== undefined && (
        <p id={idError} className={estilos.error}>
          {error}
        </p>
      )}
    </div>
  );
}
