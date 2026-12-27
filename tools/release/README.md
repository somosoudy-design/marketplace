# Actualizaciones con pestañas abiertas

Una página que ya llegó al navegador todavía puede necesitar los estilos y el código de la versión anterior. Los nombres de los archivos de Next son inmutables. Al preparar una actualización se pueden conservar los que faltan durante una sola versión.

## Preparación

1. Usar una copia de confianza de la última publicación verificada del mismo portal. Comprobar su identificación con la versión activa y el registro de los archivos publicados. Si se retiró un archivo por seguridad, omitir esta opción para esa actualización.
2. Desde la copia anterior, ejecutar `node tools/release/static-transition.mjs save storefront RUTA_EXTERNA`. En el panel, usar `admin` en lugar de `storefront`. La carpeta de destino debe existir fuera del repositorio. Conservar el archivo que imprime el comando junto al registro de la versión. Contiene solo archivos públicos de estilos y JavaScript de esa compilación.
3. En la copia nueva, definir para el proceso de compilación `MAYAMI_PREVIOUS_STOREFRONT` o `MAYAMI_PREVIOUS_PANEL` con la ruta absoluta de esa instantánea. No son variables del navegador ni del Worker. La compilación de Cloudflare de la tienda y la exportación del panel adjuntan los archivos válidos antes de verificar el resultado. Las pruebas y primeras publicaciones sin esta variable no arrastran archivos.
4. Verificar la compilación completa y la lista de archivos públicos. Hacer la prueba abriendo una página desde la versión anterior, cargar sus archivos desde la nueva y usar sus controles. Incluir una pestaña de catálogo, navegación, registro y acceso al panel. Interrumpir después un archivo y comprobar que el aviso permite recuperar la misma dirección.
5. Después de comprobar la versión publicada, preparar la instantánea que servirá para la siguiente. El origen es `.next/static/chunks`, sin las copias de compatibilidad del directorio de publicación.

La comprobación de contenido sirve para detectar alteraciones. La confianza en el origen requiere contrastar la publicación anterior. La utilidad rechaza un destino distinto, nombres ajenos a los archivos de Next y un mismo nombre con contenido diferente. No transporta HTML, mapas de código, datos de navegación, precios, credenciales ni sesiones.

Las páginas con una carga incompleta permiten recargar manualmente. El aviso explica que se pueden perder los cambios sin guardar y se puede cerrar. Se vuelven a solicitar solo los estilos y scripts locales interrumpidos sin enviar cookies. Una reconexión no manda acciones ni vuelve a abrir una página por sí sola.

Ejecutar `node --test tools/release/static-transition.test.mjs` para probar las reglas del paquete. Los recorridos de tienda y panel incluyen la interrupción de estilos y scripts en Chromium y WebKit.
