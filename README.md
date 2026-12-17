# Cat Market

Tienda en línea con carrito → pedido por WhatsApp, y un panel para editar catálogo, Hot Sale y **todos los textos** de la página. Los cambios del panel se publican solos: la tienda se actualiza en unos segundos sin recargar.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La tienda (lo que ven tus clientes) |
| `admin.html` | Panel de administración (protegido con contraseña) |
| `netlify/functions/products.mjs` | Servidor `/api/products`: guarda catálogo, Hot Sale y textos en Netlify Blobs |
| `netlify.toml` | Configuración de Netlify |
| `package.json` | Dependencia `@netlify/blobs` (Netlify la instala sola) |

## Subirlo a GitHub

1. Crea un repositorio nuevo en github.com (por ejemplo `cat-market`).
2. Sube **todos** los archivos de esta carpeta, incluida la carpeta `netlify/`. No subas `node_modules/`.

## Publicarlo en Netlify

1. En Netlify: **Add new site → Import an existing project → GitHub** y elige el repositorio.
2. Deja la configuración tal cual (Netlify lee `netlify.toml`). Pulsa **Deploy**.
3. **Importante:** ve a **Site configuration → Environment variables** y agrega:
   - `ADMIN_PASSWORD` = la contraseña que usarás para entrar al panel.
4. Vuelve a publicar (**Deploys → Trigger deploy**) para que tome la contraseña.

Listo:
- Tienda: `https://TU-SITIO.netlify.app/`
- Panel: `https://TU-SITIO.netlify.app/admin.html`

> Si vienes de la tienda anterior, tu catálogo guardado vivía en otro almacenamiento. La primera vez la tienda mostrará los 3 modelos originales; entra al panel y usa **Importar products.json** con tu respaldo, o edita los productos ahí.

## Uso del panel

- **Catálogo:** nombre, precio, foto, sabores, disponible/agotado, orden.
- **Modo Hot Sale:** franja roja con cuenta regresiva y descuento en toda la tienda.
- **Textos de la página:** todos los textos (nombre, portada, catálogo, pasos, contacto, carrito, pie de página, número y mensaje de WhatsApp). Usa el buscador para encontrar uno rápido; «↺ Original» regresa un texto a como estaba.
- **Descargar respaldo:** guarda una copia (`products.json`) con catálogo, Hot Sale y textos.

## Acceso al panel

Cada administrador entra con su propio usuario y contraseña (apartado **Cuenta** del panel). La sesión queda abierta 180 días en cada teléfono. `ADMIN_PASSWORD` sigue sirviendo como acceso maestro de recuperación: usuario vacío + esa contraseña.
