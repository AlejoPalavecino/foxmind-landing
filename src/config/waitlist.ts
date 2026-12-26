/**
 * Conexión de la lista de espera con Google Forms.
 *
 * Cómo completarlo:
 * 1. Crear el formulario con las preguntas: Nombre, Correo, Rol, Institución (opcional), Idioma.
 * 2. En el formulario: ⋮ → «Obtener vínculo prellenado», completar cada campo y copiar el enlace.
 *    Cada pregunta aparece como `entry.NNNNNNN=` en ese enlace.
 * 3. `action` es la URL del formulario cambiando `/viewform` por `/formResponse`.
 *
 * Mientras `action` esté vacío, el sitio no envía nada y avisa que el formulario no está conectado.
 * Google Forms no permite leer la respuesta desde otro dominio (modo no-cors): el sitio no puede
 * confirmar que Google guardó el envío, solo que la solicitud salió.
 */
export const waitlistConfig = {
  action: '', // https://docs.google.com/forms/d/e/<ID>/formResponse
  fields: {
    name: 'entry.0000000001',
    email: 'entry.0000000002',
    role: 'entry.0000000003',
    org: 'entry.0000000004',
    lang: 'entry.0000000005',
  },
  /** Correo para ejercer derechos sobre los datos. Si queda vacío, el aviso no lo muestra. */
  contactEmail: 'edufoxmind@gmail.com',
};
