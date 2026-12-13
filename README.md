# Rutas Vivas Casablanca

Portal web interactivo para descubrir noticias, sabores, prestadores y encuentros en el Valle de Casablanca, Chile.

## Desarrollo local

Requisitos: Node.js y npm.

```sh
git clone <this-repository-url>
cd <repository-name>
Copy-Item .env.example .env
# Completa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env
npm install
npm run dev
```

### Cuentas y roles

- Se puede explorar sin iniciar sesión. Todo registro crea una cuenta de turista; los prestadores solicitan acreditación desde **Mi perfil** y esperan la revisión municipal.
- Antes de habilitar registros, aplica `supabase/migrations/20261212000000_provider_verification.sql` en el SQL Editor de Supabase. La migración crea perfiles, solicitudes con RLS, el alta automática como turista y la función protegida de aprobación.
- Los administradores deben recibir `app_metadata.role = "admin"`, `"admin municipal"` o `"admin_muni"` desde un proceso confiable o el panel de Supabase. Nunca asignes privilegios desde `user_metadata`, un formulario ni una variable `VITE_*`.
- La migración proporciona `public.puede_publicar_aviso()` para proteger las escrituras. La estructura de `publicaciones`/`notices` no está versionada en este repositorio; confirma cuál tabla usa el proyecto y añade/verifica sus políticas RLS para permitir inserciones solo con ese helper y estado pendiente. No habilites escrituras de producción hasta probar esas políticas con cuentas turista, prestador aprobado y administrador.
- Con el rol municipal asignado, abre **Mi perfil**, pulsa **Editar** en una publicación y usa **Fotos de referencia** para cambiar imágenes. Para guardar archivos en Supabase Storage, configura el bucket `imagenes-rutas` y sus políticas de carga.
- Supabase puede requerir confirmación de correo. En ese caso la cuenta se crea, pero el usuario debe confirmar su dirección antes de iniciar sesión.
- No subas `.env` al repositorio. Usa `.env.example` como plantilla; solo la clave pública `anon`/publishable debe estar en el frontend, nunca la `service_role`.

## Pruebas

```sh
npm test
```
