const CLAVE_TOKEN = 'feria-andina.token';

export function leerToken(): string | null {
  try {
    const valor = window.localStorage.getItem(CLAVE_TOKEN);
    return valor !== null && valor.trim().length > 0 ? valor : null;
  } catch {
    return null;
  }
}

export function guardarToken(token: string): void {
  try {
    window.localStorage.setItem(CLAVE_TOKEN, token);
  } catch {
    // Si el almacenamiento no está disponible, la sesión dura lo que la pestaña.
  }
}

export function borrarToken(): void {
  try {
    window.localStorage.removeItem(CLAVE_TOKEN);
  } catch {
    // Sin almacenamiento no hay nada que borrar.
  }
}
