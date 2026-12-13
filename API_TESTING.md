# Guía de Pruebas de API y Uso de Postman - Rutas Vivas Casablanca

Este documento detalla cómo realizar pruebas de integración y API para la plataforma **Rutas Vivas Casablanca**, incluyendo recomendaciones sobre el uso de **Postman**, pruebas automatizadas y validación de endpoints.

---

## 1. ¿Debo usar Postman para probar la API?

**Sí, Postman es una herramienta altamente recomendada** en las siguientes circunstancias dentro del proyecto:
1. **Pruebas de Supabase (Base de Datos y Auth):** Si necesitas verificar consultas REST a las tablas de Supabase (`noticias`, `rutas`, `prestadores`, etc.) o probar flujos de autenticación de administradores y prestadores.
2. **Server Functions de TanStack Start / Endpoints Backend:** Si la aplicación expone rutas de servidor (Server Actions o API Routes bajo `/api/*`), Postman te permite enviar peticiones `GET`, `POST`, `PUT`, `DELETE` con cabeceras personalizadas y payloads JSON.

---

## 2. Configuración de Postman para Rutas Vivas Casablanca

Para configurar una colección en Postman para este proyecto:

### Variables de Entorno en Postman (`Environment`):
* `base_url`: `http://localhost:3000` (o la URL de producción desplegada).
* `supabase_url`: Tu URL de proyecto de Supabase (ej. `https://xxx.supabase.co`).
* `supabase_anon_key`: Tu clave anónima (`anon key`) de Supabase.
* `auth_token`: Token JWT obtenido tras iniciar sesión como administrador/prestador.

---

## 3. Endpoints Clave para Pruebas en Postman

### A. Endpoints Públicos (Acceso Anónimo)
* **Obtener listado de rutas turísticas:**
  * **Método:** `GET`
  * **URL:** `{{base_url}}/api/rutas` (o consulta directa a Supabase `{{supabase_url}}/rest/v1/rutas`)
  * **Headers:** `apikey: {{supabase_anon_key}}`, `Authorization: Bearer {{supabase_anon_key}}`
* **Consultar noticias y avisos:**
  * **Método:** `GET`
  * **URL:** `{{base_url}}/api/noticias`

### B. Endpoints Protegidos (Requieren Autenticación)
* **Creación / Edición de Avisos o Fichas (Prestador / Admin):**
  * **Método:** `POST`
  * **URL:** `{{base_url}}/api/noticias`
  * **Headers:**
    * `apikey: {{supabase_anon_key}}`
    * `Authorization: Bearer {{auth_token}}`
    * `Content-Type: application/json`
  * **Body (JSON):**
    ```json
    {
      "title": "Nuevo evento en Casablanca",
      "category": "Viñas",
      "content": "Detalles del evento de cata de vinos..."
    }
    ```

---

## 4. Pruebas Automatizadas en el Proyecto (`Vitest`)

Además de Postman, el proyecto cuenta con una suite robusta de pruebas automatizadas con **Vitest** ubicada en `src/test/`:
* **`rutas.test.ts`:** Valida la lógica de negocio, almacenamiento local de avisos, filtrado de categorías y validación de esquemas con Zod.
* **`app-routing.test.tsx`:** Valida el enrutamiento de páginas principales (Inicio, Mapa, Cuenta) y la carga correcta de componentes.

Para ejecutar las pruebas localmente:
```bash
npm test
```
*(Todas las 16 pruebas unitarias y de integración se ejecutan y superan exitosamente).*

---

## 5. Verificación de Producción

Para verificar que el paquete de producción está listo para desplegarse en Vercel, Cloudflare Pages o similar:
```bash
npm run build
```
Esto genera la carpeta `.output/` optimizada para SSR con Nitro y TanStack Start.
