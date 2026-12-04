# Nuestra casita de diciembre

## Publicar por primera vez

1. Descomprime el ZIP. La raíz del proyecto es la carpeta **casita-de-adviento**, donde están `netlify.toml`, `package.json`, `public/`, `netlify/` y `servidor/`.
2. Copia tus fotos `ft1.jpeg` a `ft12.jpeg` a **`public/recursos/contenido/`**. Ya aparecen referenciadas con sus mensajes. Si prefieres limitar quién ve esas fotos, recuerda que la página publicada permite verlas a quien tenga el enlace.
3. Crea un repositorio **privado** en GitHub y sube el contenido completo de la raíz del proyecto. En Netlify, crea un proyecto nuevo con **Add new project → Import an existing project** y elige ese repositorio. La carpeta base es la raíz del repositorio. Netlify lee la carpeta pública `public` y la carpeta de funciones de `netlify.toml`. Puedes dejar vacío **Build command**.
4. En el proyecto de Netlify abre **Project configuration → Environment variables**. Agrega `CASITA_CLAVE` con la contraseña entregada en el chat o una tuya de al menos 10 caracteres. Si puedes elegir el alcance, incluye **Functions**. Haz un nuevo **Deploy** si agregaste la variable después del primero. Guarda la contraseña para ti y pégala ahí y en el editor. Mantén la contraseña fuera de GitHub, de los archivos públicos y del ZIP.
5. Abre la dirección principal `.netlify.app`. Desde allí toca **Escribir carta**, selecciona el día, escribe tu carta y pulsa **Publicar carta**. Confirma que puedes leerla desde la puerta correspondiente en otra pestaña. Comparte solo la dirección del sitio.

El calendario y el editor necesitan la función de Netlify. Abrir `index.html` como archivo local sirve para ver la casita, el árbol y la mesita. La publicación con Git incluye también la función.

## Ya con el enlace definitivo

- Escribe y publica las cartas del 1 al 24 desde la web. El editor selecciona el último día abierto y permite volver a un día anterior. Al publicar, la carta de ese día se reemplaza. El guardado se hace en Netlify Blobs para que se pueda leer en otros dispositivos y conservarse en despliegues del mismo proyecto.
- Las puertas antiguas se siguen abriendo, incluso después del 24. Las futuras se desbloquean a medianoche en Colombia. Los juegos están preparados del 1 al 24 y se pueden abrir aunque falte la carta de ese día.
- Las fotos se cargan desde la carpeta pública. Las canciones y el audio de la tacita se pueden completar luego en `public/contenido.js`. Puedes guardar el repositorio privado para futuras ediciones de código. Al actualizar el repositorio conectado, conservas el mismo enlace.
