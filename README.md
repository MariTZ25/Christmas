# Christmas (en línea)

Cuentas reales (usuario + contraseña), rondas de preguntas con código, ruleta de poses, notas entre amigos y galería.

## Probar en tu computador
    npm install
    npm start
Abre http://localhost:3000 (en celulares de la misma red, usa la IP de tu computador).
Las cuentas se guardan en `data/store.json`.

## Publicar en Render
- Language: Node · Build Command: `npm install` · Start Command: `npm start`

## IMPORTANTE: que las cuentas no se borren
El plan gratis de Render borra los archivos cada vez que el servicio se reinicia o se duerme. Para que
las cuentas, monedas y fotos se conserven, usa una base de datos gratuita (Upstash Redis):
1. Crea una cuenta en upstash.com → Create Database (Redis, plan Free, región cercana).
2. En la pestaña "REST API" copia `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`.
3. En Render → tu servicio → Environment → agrega esas dos variables con esos nombres exactos.
4. Render vuelve a desplegar. En los Logs debe decir "Datos cargados de Upstash".
(Alternativa de pago: un disco persistente de Render montado en /var/data y la variable `DATA_DIR=/var/data`.)

## Qué editar
- Bancos de preguntas: `server.js` (música, impulsivo, sociabilidad; 2 por banco en cada ronda).
- Partes y precios de la pose: `pose.js`.
- Grafo de afinidad: `public/index.html`, clase `Graph` (umbral y pesos; el amigo más cercano es el de mayor peso).
- La compra de la ruleta no tiene límite de tiempo: termina cuando todos marcan "Listo".
