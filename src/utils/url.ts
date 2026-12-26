const base = import.meta.env.BASE_URL.replace(/\/+$/, '');

/**
 * Antepone la carpeta donde está publicado el sitio a una ruta interna ('/brand/x.webp').
 * Astro solo lo hace con sus propios archivos (_astro/): toda ruta a /public o a otra página pasa por acá.
 */
export const url = (path: string) => `${base}${path}`;
