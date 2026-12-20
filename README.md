# Christmas (en línea)

Cualquiera con el enlace puede jugar: una persona crea la ronda, recibe un código y los demás entran con él. No necesitan cuenta.

## Probar en tu computador
    npm install
    npm start
Abre http://localhost:3000 en dos pestañas (o en celulares de la misma red, con la IP de tu computador).

## Publicarlo para tu familia (Render, plan gratis)
1. Sube esta carpeta a un repositorio de GitHub.
2. En render.com: New → Web Service → elige el repositorio.
3. Build command: `npm install`. Start command: `npm start`.
4. Render te da un enlace https. Compártelo por WhatsApp.
Nota: en el plan gratis el servicio se "duerme" tras un rato sin uso y tarda cerca de 30 segundos en despertar la primera vez.

## Qué editar
- Preguntas: arriba de `server.js` (lista `QS`).
- Grafo de afinidad: `public/index.html`, funciones `buildGraph` y `closest`.
- Imágenes originales de Canva: ponlas en `public/` y cámbialas por los iconos dibujados en el HTML.
