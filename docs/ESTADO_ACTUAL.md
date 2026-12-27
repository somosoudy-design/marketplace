# Estado actual de mayami

## 27 diciembre 2026 · WIP: Pausa la preparación de fichas tras restablecer la tienda

Trabajo en curso. Pausa solicitada para reiniciar. Tienda restablecida a `0a1723c`, versión `8f0757fa-56be-4174-82b1-fa4f6881bc78`, al 100 % a las 05:49 UTC. Panel activo en `6b53c4b`, versión `eae1de2d-69a1-4420-a306-dd50c231d863`. Aplicación verificada localmente en `aacd0b7`, sin publicación nativa. La versión de tienda 4650e02c se retiró después de errores de CPU en fichas. Las seis fichas, inicio y Audio volvieron a responder con precios al restablecer la versión previa. La causa de consumo aún requiere optimización. Mantener el plan gratuito.

Próxima acción. Retomar con Oliver tras el reinicio. Los filtros de `b277b4f` pasaron 352 recorridos con las ofertas, sin publicar. Esta revisión inicia una vía opcional para entregar fichas preparadas solo si coinciden los datos anónimos actuales. El índice empieza vacío. Faltan el generador, las comprobaciones de integridad, pruebas de datos cambiantes, navegación, aislamiento y mediciones de CPU. No publicar este borrador. Usar siempre la copia aislada con las 15 rutas de ofertas comprobadas, conservar los archivos de la versión activa y revisar el mapa y las comprobaciones de regresión. Continuar el informe visual y revisar los nombres accesibles de la aplicación.

## 27 diciembre 2026 · Facilita elegir disponibilidad y precio desde el catálogo

Trabajo en curso. La tienda 3db8075 está publicada con aviso por cierre parcial y respuesta temporal si el catálogo no está disponible. El panel permanece en 6b53c4b. Los filtros de catálogo y vendedor permiten elegir sin abrir un segundo menú y conservan la consulta al cancelar.

Próxima acción. Validar la nueva selección en las copias con ofertas, completar la comprobación pública del mapa y revisar navegación de la app.

## 27 diciembre 2026 · Separa la interrupción del catálogo de un producto retirado

Trabajo en curso. Panel 6b53c4b publicado al 100 % en eae1de2d-69a1-4420-a306-dd50c231d863. Se verificaron 588 recorridos, 42 respuestas y 74 vistas en local y producción y 16 retornos públicos. App aacd0b7 validada sin publicar, 300 recorridos, 132 pruebas de móvil, 5 de acceso simulado y exportación local iOS y Android con las ofertas privadas.

Tienda en pruebas. Salida sin envío en espera y aviso local, reintento del documento con y sin JavaScript, mensaje de red accesible y señal por solicitud para distinguir un fallo temporal (503) en el Worker. Pasaron 330 pruebas, 12 recorridos dirigidos y 20 vistas sin avisos en el análisis de accesibilidad.

Próxima acción. Simular fallo del proveedor sobre la entrega compilada y validar en ambos navegadores antes de publicar. La versión actual de tienda sigue siendo 0a1723c.

## 27 diciembre 2026 · Mantén el registro y la verificación bajo control del comprador en la app

Trabajo en curso. Acceso, registro, recuperación, cambio de contraseña y reenvíos esperan una acción al volver internet. La comprobación de códigos acepta separadores y rechaza pegados ambiguos. Se indica el resultado de salida y se vuelve al inicio del perfil. Superadas 132 pruebas unitarias de móvil, 5 de la interfaz de Google y 30 recorridos dirigidos con servicios simulados, tipos y lint. Sin OAuth ni envíos reales.

Próxima acción. Validar la copia de la app con ofertas y las exportaciones locales. El panel sigue en pruebas, sin cambiar aún su versión pública.

## 27 diciembre 2026 · Carga el editor cuando lo elige el vendedor

Trabajo en curso. Se eliminó la descarga anticipada de las pantallas enlazadas desde el logo, el cambio de área y las acciones principales del panel. En los resúmenes de 320 y 1280 px bajó de 5 peticiones a 0 en ventas y de 3 a 0 en administración. Pasaron las pruebas dirigidas de navegación, 292 del panel, 41 de herramientas, tipos y lint. Confirmadas en producción las 173 páginas de la tienda, con 152 fichas, 318 ofertas, 32 grupos, marca publicada en 71 fichas y 0 errores en la última lectura.

Próxima acción. Probar el panel completo con ofertas en la copia de publicación. Continúan en paralelo las pruebas de desconexión y acceso de la app.

## 27 diciembre 2026 · Comprueba el acceso completo antes de mostrar el saldo de una tienda

Trabajo en curso. La tienda 0a1723c está activa al 100 % en la versión 8f0757fa-56be-4174-82b1-fa4f6881bc78. Se verificaron las 40 respuestas y las 46 pantallas de producción. La prueba de accesos inconsistentes del panel esperaba el aviso genérico anterior. Ahora exige la pantalla de recuperación de acceso, verifica que no hay resumen ni navegación parciales y comprueba el regreso a la misma sección tras leer de nuevo la lista completa de 251 tiendas. Pasó en ambos motores con datos simulados.

Próxima acción. Repetir toda la validación del panel con las ofertas privadas antes de la publicación.

## 27 diciembre 2026 · Panel con recuperación de acceso y resultado de cierre de sesión

Trabajo en curso. Los enlaces inexistentes y los fallos de carga muestran rutas de salida en español. La consulta de roles distingue una interrupción de una respuesta sin permisos. La salida mantiene la protección de borradores e informa si solo se confirmó el cierre local. Sin cambios de permisos ni datos. Pasaron 14 recorridos de acceso, 292 pruebas del panel, 41 de herramientas, tipos y lint. La tienda en 0a1723c superó 336 recorridos y la lectura aislada de 173 URL.

Próxima acción. Verificar las compilaciones con ofertas privadas fuera de Git y comprobar cada portal antes de publicar.

## 27 diciembre 2026 · Mantener activa la tienda cuando fallan las sugerencias o la cabecera

Trabajo en curso. El buscador descarta sugerencias dañadas y evita la espera indefinida. La recuperación general de la tienda permite volver al listado en español. Pasaron las pruebas de demora, desconexión, respuesta parcial, teclado y restauración del listado. Se corregió la visibilidad del botón de reintento de acceso y el manejo del foco sin acceder a referencias durante el renderizado.

Próxima acción. Validar esta entrega conjunta desde una copia limpia con las ofertas privadas. La tienda pública sigue en 18ebf03. Las previas 6d9e24b y e706a73 se usaron para detectar los ajustes que faltaban y no se publicaron. El panel avanza aparte con las rutas de ayuda y recuperación.

## 27 diciembre 2026 · Dejar el envío del acceso en manos del comprador al recuperar internet

Trabajo en curso. Las vistas de acceso, registro y recuperación ya no dejan credenciales, códigos ni reenvíos en espera de la red. Controles de código, alternativas de Google y confirmación manual ensayados con cuentas ficticias. Se ajustaron los rótulos del selector de colores y el reparto de tallas a 320 px. El ensayo aislado de 6d9e24b pasó 320 recorridos y examinó 173 páginas sin errores en local. No se publicó esa previa intermedia.

Próxima acción. Reconstruir ambas copias desde este punto, comprobar el proveedor de acceso con respuestas locales, repetir el mapa, las pruebas integrales y la transición de la tienda desde 18ebf03 antes de publicar. No se han cambiado datos, permisos, planes ni políticas.

## 27 diciembre 2026 · Alinear el nombre leído y el texto de las opciones agotadas

En producción. El panel desde 9ef73a6 pasó la verificación pública de 42 respuestas, 74 vistas sin credenciales y 16 retornos a destinos permitidos. Se conservó la versión anterior de los recursos que cambiaron.

Trabajo en curso. El primer ajuste de botones compactos unía la letra al estado agotado para lectores de pantalla. Tras separar los textos y corregir el nombre accesible, pasan 24 revisiones automáticas en 320 y 1280 px con Chromium y WebKit y ocho recorridos dirigidos. Sigue la verificación integral de la tienda en una copia limpia, con los precios privados y la transición desde la versión anterior.

## 27 diciembre 2026 · Simplificar tallas y modelos y completar datos visibles de producto para buscadores

Trabajo en curso. Las fichas y la compra rápida pasan 36 recorridos dirigidos y 54 casos de selección y datos para buscadores. Se conservan los comandos del carrito, opciones y enlaces originales. Se mantiene la revisión privada de precios fuera de Git.

En producción. La tienda publicada desde 18ebf03 conserva la posición de los precios con la tasa, también en las tarjetas con descuento. Se completaron 40 comprobaciones de respuesta, 46 pantallas, 26 mediciones sin desplazamiento y 4 recorridos de la PWA. El panel desde 9ef73a6 superó 570 recorridos, 8 controles de oferta y 4 cambios de versión en local. La comprobación pública del panel y la validación integral en una copia limpia de la tienda son el siguiente paso.

## 27 diciembre 2026 · Comprobar por separado las dos protecciones del acceso al panel

Trabajo en curso. La prueba antigua esperaba poder rellenar un acceso incompleto. Ahora exige los controles desactivados y conserva, en una segunda comprobación local, el envío nativo por POST sin credenciales en la dirección. Pasaron cuatro comprobaciones dirigidas en dos navegadores con el panel local. Las primeras cuatro simulaciones de actualización recuperan los dos archivos que faltaban en el panel.

Próxima acción. Repetir la verificación completa del panel sin publicar la copia de la prueba antigua. Continúa la mejora de las opciones en ficha y compra rápida.

## 27 diciembre 2026 · Conservar los recursos de las pestañas abiertas y recuperar cargas interrumpidas

Trabajo en curso. En dos compilaciones sucesivas se confirmó que una pestaña a medio cargar podía perder sus estilos o su interacción. La tienda y el panel conservan una generación de archivos estáticos comprobables, con recuperación manual y sin reenvío. Pruebas dirigidas en verde en dos motores. La versión pública de la tienda es 18ebf03, y el panel sigue en a95c7a2.

Próxima acción. Comparar dos versiones del panel con la exportación final y repetir las pruebas completas. Aplicar las mismas verificaciones a la tienda tras revisar las 35 fichas con más de una opción y las vistas previas incompletas.

## 27 diciembre 2026 · Integrar opiniones, denuncias y bloqueos en la app por cuenta

Trabajo en curso. Se unifican las opciones de opinión y respuesta en una sola ventana de la app. Pasaron tipos, análisis, 18 recorridos dirigidos y comprobaciones visuales de 24 estados. La web 18ebf03 está publicada y se revisa el cambio entre versiones. El panel sigue en a95c7a2.

Próxima acción. Verificar la app con las ofertas privadas en una copia aislada. Revisar los enlaces, las imágenes de vista previa y la agrupación de variantes de las 173 páginas incluidas en el mapa.

## 26 diciembre 2026 · Estabilizar el precio de oferta cuando cabe en dos líneas

Trabajo en curso. La prueba real detuvo la publicación de 1047aa5 por 16 píxeles de desplazamiento en tres anchos pequeños. Se conserva el espacio del importe visible sin repetir la lectura del precio. Pasaron 321 pruebas de tienda, tipos y análisis.

Próxima acción. Repetir la integración privada y las medidas de catálogo antes de publicar la tienda. Continúan los controles de opiniones en la app.

## 26 diciembre 2026 · Mantener la posición de compra al cargar la referencia y recuperar fotos tras un corte

Trabajo en curso. La ficha de tablet, la referencia y las imágenes pasaron pruebas con demoras y cortes en Chromium y WebKit. La fase incluye los controles de opinión del cambio anterior. Las pruebas se realizaron sin pedidos, denuncias ni cambios de datos reales.

Próxima acción. Preparar y comprobar S17 en dos copias independientes con las ofertas privadas. Llevar las opciones de opinión a la app.

## 26 diciembre 2026 · Integrar denuncias y bloqueos reversibles en las opiniones y preferencias

Trabajo en curso. S16 ea89b24 publicada en mayami.app, versión 8f3f6587-20c1-4815-9dc2-17a523749317. 292 recorridos, 40 respuestas, 46 comprobaciones visuales y 4 cortes con recuperación en el dominio. La protección de opiniones web y el contrato compartido quedan verificados en local (352 API, 318 tienda, 50 recorridos enfocados). Se usaron datos simulados.

Próxima acción. Adaptar estos controles a la aplicación y estabilizar fotos y precios al recuperar conexión. Validar antes de publicar la web con las ofertas privadas integradas fuera de Git.

## 26 diciembre 2026 · Facilitar el regreso al catálogo tras un corte de conexión

Trabajo en curso. S15 quedó publicada y comprobada en mayami.app (b7457f8, b907a4da-fac8-4d81-a5fd-b6363c50886b, 290 recorridos, 40 respuestas y 46 comprobaciones visuales). S16 añade los accesos de la tienda instalada, aviso de conexión y recuperación restringida de documentos sin almacenar ni repetir acciones. Pasaron las pruebas locales y los recorridos de desconexión en ambos motores.

Próxima acción. Validar S16 con las ofertas privadas fuera de Git. Revisar los controles de comunidad del comprador en la web y la aplicación. Se comprobó que la política pública está habilitada. Mantener datos reales y configuración sin cambios.

## 26 diciembre 2026 · Mantener el catálogo visible y los controles al alcance en el inicio

Trabajo en curso. 328751a publicado y revisado (40 respuestas y 46 pantallas en la repetición). 270 recorridos de la app de prueba completados. El inicio conserva los enlaces y productos que siguen disponibles si falla otra fuente. Se ampliaron el campo al escribir y los accesos móviles, se ajustó el encuadre y se corrigió el filtro rápido. Pasaron 314 pruebas de tienda, tipos, lint, 26 recorridos dirigidos, 12 fallos simulados y 40 revisiones de accesibilidad en dos motores.

Próxima acción. Comprobar esta entrega con el ajuste de ofertas fuera de Git. Revisar la navegación sin conexión y la continuidad de las consultas y opiniones.

## 26 diciembre 2026 · Distinguir una carga lenta de una opción agotada en la app

Trabajo en curso. Corregidos los avisos prematuros de indisponibilidad en cuadrículas y recomendaciones. 10 recorridos dirigidos de espera, selección de favoritos y error de red, así como tipos y lint de la app. En la tienda, 32 comprobaciones de accesibilidad de la recuperación de carrito y 40 de respuesta en la copia preparada.

Próxima acción. Completar las pruebas con ofertas de 328751a, comprobar la tienda publicada y revisar inicio y filtros con el catálogo real. App sin distribución.

## 26 diciembre 2026 · Recuperar el carrito desde la tienda y la app sin duplicar productos

Trabajo en curso. Panel a95c7a2 publicado y verificado (562 recorridos locales, 8 controles de ofertas, 42 comprobaciones públicas, 74 de presentación y 16 enlaces con filtros). Recuperación voluntaria del carrito, separación entre cuentas y lectura por grupos de entrega. Preferencias se suma a las páginas privadas y se conserva la identidad de la tienda sin repetir propiedades. Verificaciones dirigidas con datos locales en ambos motores (26 tienda, 24 app), 341 pruebas API, 303 de tienda sin el ajuste privado, tipos y lint. Sin alterar datos ni permisos.

Próxima acción. Revisar las copias de entrega con ofertas, validar el sitio completo y seguir con el inicio y la navegación de catálogo.

## 26 diciembre 2026 · Comprobar la respuesta de un cambio de carrito interrumpido

Trabajo en curso. Lógica compartida de recuperación aún sin activar. Solo lee solicitudes de la misma cuenta y comprueba tanto la respuesta histórica como el carrito actual antes de liberar una solicitud. Pasaron las 334 pruebas de la API y su revisión de tipos. Sin migraciones.

Próxima acción. Verificar la interfaz y los recorridos de recuperación con casos locales de respuesta perdida en web y app.

## 26 diciembre 2026 · Conservar la tarea al volver a entrar al panel

Trabajo en curso. Publicadas y verificadas e8f9189 en tienda (38 comprobaciones de respuesta y 46 visuales) y 4d05481 en panel (42 y 74). Los enlaces de regreso del panel conservan solo filtros válidos para cada pantalla. Pasaron 62 recorridos dirigidos, 292 pruebas del panel y 41 de herramientas, tipos y lint.

Próxima acción. Validar la exportación del panel con las ofertas en la copia aislada y revisar la recuperación del carrito si se pierde la conexión.

## 26 diciembre 2026 · Conservar el carrito y los favoritos hasta confirmar el acceso

Trabajo en curso. La tienda y la app verifican recibos al iniciar sesión y permiten recuperar listas pendientes sin duplicar artículos. Aviso compacto, detalle de cantidades y confirmación por artículo. Se cubrieron respuestas de otra operación y confirmaciones recuperadas. Pasaron 291 pruebas de API, 313 en la batería de acceso, 302 de tienda, verificaciones de tipos y lint y 30 recorridos de traspaso en dos navegadores con datos ficticios. El panel 892a815 está activo. Se prepararon y verificaron por separado las versiones de búsqueda y resúmenes.

Próxima acción. Terminar la comprobación pública de búsqueda y panel, mejorar los retornos después del acceso y revisar carritos que quedaron pendientes tras una desconexión individual. Comprobar de nuevo todos los recorridos y las exportaciones nativas.

## 26 diciembre 2026 · Abrir las tareas pendientes desde los resúmenes de administración y vendedor

Trabajo en curso. Los resúmenes muestran pendientes, accesos con filtros, periodo, hora de consulta, recarga y resultados parciales. Se ajustaron importes, fechas y la exportación de fragmentos al compilar en Windows. La matriz recoge las rutas y los estados revisados. En Windows pasaron 546 recorridos aislados en dos navegadores, 267 pruebas del panel, 41 de herramientas, tipado, lint y 80 comprobaciones de accesibilidad. Sin operaciones reales.

Próxima acción. Verificar la versión de publicación de cada portal en carpetas independientes, contrastar las rutas públicas y revisar la recuperación de carritos al cambiar de sesión.

## 26 diciembre 2026 · Consultar saldos por tienda y recuperar accesos sin mezclar vendedores

Trabajo en curso. Directorio paginado en liquidaciones, resumen a petición, historial por vendedor y consultas cancelables. Con 34 vendedores se pasó de 34 solicitudes de saldo simultáneas a 12 lecturas iniciales con un máximo de cuatro simultáneas. Accesos de más de mil tiendas en lotes pequeños, estado de lista vacía con reintento y rechazo de listas parciales. No hay cambios en datos, reglas de cálculo, permisos ni servicios.

Verificación local con datos ficticios. 258 pruebas del panel, 38 de herramientas, tipos, lint, compilación y 48 vistas de accesibilidad. Pasaron los 480 recorridos previos y 36 de saldos y accesos en Chromium y WebKit. En la primera ejecución sobre el paquete definitivo falló un ejemplo de una tienda que intentaba renombrar también la segunda. Se corrigió ese ejemplo y se repitieron los 36 de la suite afectada, con 12 comprobaciones adicionales de acceso vacío y parcial. Producción sigue en 1a3daad2 (panel) y a7ef8429 (tienda).

Próxima acción. Comprobar este bloque junto con usuarios y directorio en la copia privada de publicación. Revisar las colas de trabajo y enlaces de ambos resúmenes.

## 26 diciembre 2026 · Conservar el catálogo visible y simplificar filtros y recorrido táctil

La búsqueda permite ordenar y abrir variantes aun con JavaScript desactivado. Se simplificó la barra de filtros móvil y el formulario sobre el teclado. Pasaron 258 recorridos aislados en dos motores, 302 pruebas internas y los controles de accesibilidad, tipos y lint. La compra rápida de 3c69a62 está publicada. La revisión f2c3fa0 de administración debe superar la verificación de publicación aislada antes de sustituir 1a3daad2. Se prepara una copia de integración privada en Windows por falta de espacio en la Mac. Próxima acción en administración, dividir las consultas de saldos y de acceso por tienda sin cambiar la lógica financiera ni los permisos.

## 26 diciembre 2026 · Encontrar tiendas, verificar integrantes y recuperar altas parciales

La administración muestra comisiones base y estado, permite buscar nombres y enlaces y diferencia a tiendas con el mismo nombre. El alta comprueba el dueño y permite recuperar el segundo paso. En Windows, 480 recorridos locales, 251 pruebas de panel, 38 de herramientas, compilación, tipos y lint en verde. A continuación verificar el conjunto en la copia aislada con ofertas y publicar solo el panel si supera las pruebas. La revisión de filtros de tienda continúa por separado.

## 26 diciembre 2026 · Revisar la identidad y el alcance antes de gestionar accesos y solicitudes

Usuarios y solicitudes de eliminación con búsqueda, paginación y verificación de estado en el panel. 251 pruebas de panel, 38 de herramientas, tipos, lint, 42 recorridos de cuentas y 8 de costos locales en verde. Los permisos y el cierre se simularon sin operaciones reales. Continuar con directorio de tiendas, alta y equipo antes de publicar en conjunto.

## 26 diciembre 2026 · Elegir variante y agregar desde el catálogo sin perder la búsqueda

Conserva la selección y el historial. Se volvió a consultar la oferta antes de habilitar la compra rápida y se compartió el alta con la ficha. Compilación, tipos, lint, 301 pruebas y 222 recorridos en Chromium y WebKit en verde. Siguiente paso, contrastar con el parche privado de ofertas y verificar publicación exclusiva de tienda. En paralelo continúan las comprobaciones de usuarios y tiendas del panel.

## 26 diciembre 2026 · Respetar las unidades ya guardadas y validar el recibo al agregar al carrito

La app y la biblioteca de invitados conservan el subtotal y muestran el límite al repetir la misma selección. La API comprueba el recibo del servidor. Tipos, 219 pruebas de core, 239 de API, 261 de app y 70 recorridos de compra de Expo web en verde. El panel de costos se comprobó y publicó por separado. Queda completar la vista rápida de la tienda y revisar cuentas y tiendas con usuarios ficticios. Sin operaciones ni cambios de permisos reales.

## 26 diciembre 2026 · Dar contexto a los lectores de pantalla en cuenta, pedidos y catálogo

Ajustes de alternativas y nombres en la app. 234 recorridos aislados, tipos y lint correctos. Las 68 vistas exportadas conservan avisos por coincidencia entre contenido y nombre accesible detallados en el plan. Se preservaron las vistas de oferta privada. Sin cambios de backend, publicación nativa o instalación. Panel 1c1eb29 en validación aislada, tienda ab9439db activa.

## 26 diciembre 2026 · Comparar costos por variante y mantener a la vista el campo activo

Tienda ab9439db al 100 % el 26 de diciembre a las 20:17 de Venezuela. Favoritos, carrito y preferencias 200 con noindex. Panel a preparar con estimaciones por variante, revisión de importes, foco, contraste y nombres de acciones. Pasaron 380 recorridos Chromium y WebKit, 251 pruebas del panel, 38 utilidades, tipos, lint y compilación. 144 estados de accesibilidad y 16 del editor. Sin cambiar la tasa, el modo de precio ni el inventario de ninguna tienda. Verificar en copia aislada con ofertas y publicar solo panel si sigue 4d699c08.

## 26 diciembre 2026 · Precisar el aviso de eliminación y comprobar las fotos en Windows

La confirmación móvil distingue solicitud pendiente y borrado de datos. El control del catálogo usa la ruta nativa en Windows y macOS. Pasan las 12 comprobaciones de privacidad y catálogo, incluidos 53 archivos y 92 asociaciones. En Windows, 4 pruebas adicionales de enlaces simbólicos requieren un permiso del sistema que no se modifica. Verificarlas en Mac. Sin cambios al catálogo, las operaciones ni la aplicación publicada.

## 26 diciembre 2026 · Aclarar la compra web y sincronizar cantidades, plan y accesos

Tienda lista para verificar en la copia aislada de publicación, con Favoritos y carrito, nombres accesibles, opciones y contraste de botones. 196 recorridos Chromium y WebKit, 301 pruebas de tienda, 228 de API, 217 del núcleo, tipos, lint, compilación y análisis de 120 estados. Se conserva el flujo de compra y la referencia sigue fuera del cobro. El panel se revisa aparte.

## 26 diciembre 2026 · Unificar cantidades e importes confirmados y simplificar el carrito móvil

Carrito de la app, estados de plan y recuperación ante desconexión o inventario reducido. 18 recorridos y 250 pruebas de integración con datos ficticios. Exposición de la misma estimación antes del envío en ficha y carrito. Pendiente la publicación web agrupada y la verificación de exportaciones nativas sin distribuir.

## 26 diciembre 2026 · Mejorar la lista de favoritos web y recuperar cambios sin duplicarlos

Se preserva la selección ante lecturas incompletas, hay búsqueda por tienda, categoría o nombre y opción de deshacer. La comprobación local pasó en los dos motores (14 recorridos), junto a 301 pruebas de tienda, 205 de API, lint, tipos y compilación. Preferencias ya publicada. Agrupar esta entrega con la revisión del carrito antes de volver a publicar exclusivamente la tienda.

## 26 diciembre 2026 · Buscar, recuperar y comprobar favoritos en la app

Lectura paginada por cuenta con selección visible hasta confirmar el cambio, deshacer y acceso para visitantes. Se verificaron 24 recorridos y 227 comprobaciones de integración. Sin cambios de datos en producción. Sigue la misma mejora en la tienda web.

## 26 diciembre 2026 · Conservar los filtros de la tienda y adaptar el catálogo móvil

Se comparte la validación de importes, se comprueba la tienda antes de obtener el catálogo y se compactan cabecera, pestañas y precio. Pasaron 28 recorridos, 216 verificaciones de integración, 216 del núcleo y 300 de tienda web. Se mantienen los límites de distribución. Siguen favoritos y carrito.

## 26 diciembre 2026 · Buscar en todo el catálogo del vendedor y proteger los cambios de perfil

Se comparte la comparación del perfil con el panel. Vista previa, deshacer imágenes y confirmación del guardado en la app. Comprobación local con 24 recorridos móviles, 78 del panel, 208 de integración y 267 controles del panel. Sin cambios de permisos, datos reales ni publicación nativa. Siguiente bloque, continuidad en enlaces de tienda, filtros, favoritos y carrito.

## 26 diciembre 2026 · Proteger los ajustes y la foto de cada cuenta en la app

Estado por sesión, comprobación de versiones y recuperación si se pierde la respuesta. 160 recorridos locales de Expo web, 208 de integración y 230 iconos verificados. Se mantiene el archivo privado si la app no logra confirmar cuál quedó activo. Sin publicación nativa. Siguiente bloque, catálogo y perfil del vendedor móvil.

## 26 diciembre 2026 · Incorporar preferencias e historial a la cuenta web

Página privada en /cuenta/preferencias con ajustes de avisos, ofertas y recomendaciones, historial confirmado y sin sobreescritura de otras opciones. Producción bce38023 desde 06071ae. En Windows pasaron 166 recorridos de tienda, 300 pruebas de tienda y 194 de API. Sigue probar la copia con ofertas y terminar los ajustes de Expo y su caché privada.

## 26 diciembre 2026 · Unificar el acceso de la app y verificar por código sin exponer el correo

Acceso y recuperación local con formulario centrado, alternativa por correo y reenvíos bajo control del comprador. Pasaron 132 recorridos de Expo web, 198 pruebas de integración, 4 casos de interfaz de Google simulada y 230 comprobaciones de iconos. Sin publicación de apps. La verificación de 06071ae en Mac continúa para la tienda. Siguiente paso, aislar las preferencias del comprador por sesión y ofrecer su gestión en la web.

## 26 diciembre 2026 · Abrir la variante compartida y elegir tienda ante nombres repetidos

Lectura de enlaces compactos en Expo y resolución de vendedores en web y app, sin cargar la portada oculta al entrar por ficha. 146 recorridos web y 116 de Expo web, 300 pruebas de tienda, 216 de core y 187 de API. Sin publicación nativa. Panel publicado en 4d699c08 con 372 recorridos de panel y 8 pruebas de ofertas en la copia aislada. Tienda en 53421cbd, próxima validación de colecciones y enlaces en la copia con ofertas. Sigue acceso, privacidad y preferencias en la app.

## 26 diciembre 2026 · Respetar programación, productos y orden de las colecciones en web y app

La consulta anónima encontró colecciones pero no asociaciones de productos. Se verificaron los casos con catálogo ficticio y sin cambiar contenidos publicados. 136 recorridos de tienda, 98 de Expo web, 184 pruebas de API, 300 de tienda, tipos, compilación y estilo. El panel se verifica en la copia privada desde 2dcf60c. Siguiente bloque de tienda y app, enlaces canónicos y nombres ambiguos.

## 26 diciembre 2026 · Programar colecciones en hora de Venezuela y revisar los cambios de orden

Panel completo en Windows con 372 recorridos en dos motores, 229 pruebas internas y 38 de herramientas. La ordenación usa operaciones separadas y el editor identifica los cambios confirmados en caso de interrupción. Se prepara la publicación del panel desde 19341770 tras revisión en aislamiento. Tienda al 100 % en 53421cbd con opiniones y cancelaciones. Se continúa con las colecciones en ambas tiendas y la revisión de pantallas móviles.

## 26 diciembre 2026 · Explicar las cifras por sección y revisar el orden de Para ti antes de guardarlo

Corregida la suma de atribuciones entre secciones y la edición de pesos sin control de versión. 16 recorridos de recomendaciones, 222 pruebas del panel y 38 de herramientas. La tienda en preparación parte de 5c95cbd. Continúan las colecciones del panel y su relación con las pantallas de inicio.

## 26 diciembre 2026 · Revisar antes de cancelar y recuperar el estado de una compra sin reenviarla

Incluye la misma comprobación de pedido y titular para web y app. Pasan 118 recorridos de tienda y 82 de Expo web en ambos motores, 300 pruebas de tienda, 179 del cliente y 213 del núcleo. Sin pedidos, cancelaciones ni pagos reales. La siguiente revisión privada de la tienda reúne esto con opiniones desde entregas (aa0e9a9). El panel activo sigue en 19341770. Continúan recomendaciones y contenido editorial en Windows.

## 26 diciembre 2026 · Importar con variantes legibles, revisión de derechos y costo explícito

Panel publicado hasta 4528390 al 100 % (19341770). Se conserva el parche privado. Este cambio añade historial paginado, revisión de origen, tienda, categoría y precio, borradores y recuperación si el costo falla después de crear la ficha. Pasan 219 pruebas del panel, 38 de herramientas y 32 recorridos del importador en ambos motores. Sin importaciones, cambios de precio ni llamadas a proveedores reales. Próximo bloque de tienda y app, protección de cancelación de pedidos.

## 26 diciembre 2026 · Consultar la auditoría sin cargar detalles privados en la lista

Auditoría paginada, fechas y detalle individual. Se corrige el ancho del enlace de importación y se comprueba la posición de cada campo en su tarjeta. Pasaron 215 pruebas de administración, 38 de herramientas, tipos, estilo, exportación y 18 recorridos de auditoría y de pantalla. La publicación del panel mantiene su copia fija en 4528390. El bloque siguiente continúa con el importador y contenido.

## 26 diciembre 2026 · Revisar tarifas y configuración comercial antes de aplicar cambios

Parámetros por grupo, datos de cobro, precisión de vigencia, tarifas de vendedor y administración con revisión, comprobación y detección de cambios parciales. En Windows pasaron 282 recorridos locales en Chromium y WebKit, 211 pruebas de administración y 38 de herramientas, tipos, estilo y exportación estática. No se usaron cuentas, pagos ni escrituras reales. La séptima entrega del panel incluirá también catálogo e inventario, tras comparar las ofertas privadas en la Mac. Quedan la revisión de Auditoría, Recomendaciones, Contenido e Importaciones y los siguientes bloques de tienda y app.

## 26 diciembre 2026 · Ver el catálogo completo y localizar variantes sin perder cambios

Catálogo paginado y retorno al editor para cada cuenta y tienda. Inventario por SKU, protección de borradores y verificación del producto al escribir. Pasaron 244 recorridos aislados del panel con Chromium y WebKit, 198 pruebas de administración, 38 del panel local, tipos, estilo y exportación estática. Se mantienen en producción las versiones previas mientras se prepara la entrega conjunta de catálogo, configuración y tarifas. Sin datos ni ajustes comerciales reales.

## 26 diciembre 2026 · Calificar compras entregadas y proteger el texto de la opinión

Opiniones de comprador desde la entrega y la ficha con control de autoría, aceptación vigente, compras anteriores y confirmación de respuesta perdida. Pasaron 104 recorridos de tienda y 68 de app web en Chromium y WebKit, 300 pruebas de tienda, 167 de API, 213 del núcleo, tipos, lint y las exportaciones de prueba iOS/Android. La tienda publicada incluye reclamos hasta 0e3d9c7 y el panel hasta 6af45c2. Opiniones pendientes de la siguiente publicación de tienda con ofertas privadas. Siguiente paso en el panel, catálogo, inventario y configuración.

## 26 diciembre 2026 · Unificar los reclamos y los avisos del comprador en la app

La app muestra el pedido, entrega y destinatario, separa problemas de bloqueos, mantiene el borrador si falla el envío y protege el regreso. La bandeja filtra pendientes y abre avisos con solo el número interno del reclamo en la cuenta correcta. Pasaron 56 recorridos aislados de Expo web, lint y tipos. Se exportaron los paquetes de prueba para Android e iOS sin instalación ni publicación. Siguiente paso, calificar artículos desde pedidos y fichas con las normas vigentes.

## 26 diciembre 2026 · Atender problemas de una entrega desde la compra y los avisos

La tienda abre el historial desde la entrega o un aviso de la cuenta, distingue destinatarios y contrasta el resultado de envíos inciertos. Las funciones compartidas comprueban el comprador, estado, vigencia, consentimiento y mensajes. Pasaron 84 recorridos en Chromium y WebKit, 300 pruebas de tienda, 159 de API, tipos, lint y compilación. Se estabilizó el momento de medición del panel y sus ocho recorridos generales pasaron. Solo pruebas locales, sin pedidos ni mensajes reales. Siguiente paso, unificar la experiencia de posventa de la app.

## 26 diciembre 2026 · Distinguir opiniones y respuestas y verificar el contenido antes de moderar

El resumen de la tienda deja visible la primera acción a 320 px. Se muestran el producto y el alcance del motivo y se protege el texto al salir. Las acciones contrastan la versión visible de la reseña, su respuesta y su denuncia. Se conserva la audiencia de los mensajes de reclamo. En Windows pasaron 216 recorridos de panel en Chromium y WebKit, 198 pruebas de panel y 38 de herramientas, tipos, lint y exportación. Solo cuentas y datos ficticios. Siguiente paso, acceso del comprador a la conversación desde Mis pedidos y los avisos.

## 26 diciembre 2026 · Separar respuesta y cierre de reclamos y revisar el historial antes de actuar

Panel de administración y tienda. Búsqueda paginada, apertura móvil, respuesta, destinatarios según los controles actuales, protección de borrador y comprobación previa de conversación y evidencia. Se eliminó el ciclo de consultas al montar los controles de mensajes. En Windows pasaron 28 recorridos de reclamos en Chromium y WebKit, 193 pruebas de panel y 38 de herramientas, tipos, lint y exportación. El servidor actual no admite versión de cierre y no se alteró. La actualización anterior de pedidos y entregas se verificó publicada. Sigue opiniones y denuncias con datos ficticios.

## 26 diciembre 2026 · Corregir la dirección sin salir de la compra y conservar los datos

Tienda y app permiten ajustar el destino al comprar, con ciudad libre, teléfono local, selección tras guardar y comprobación de versión. Se conservan los campos si falla la red. No se enviaron compras ni se tocaron direcciones reales. En Windows pasaron 66 recorridos de tienda y 36 de la app en navegador, 299 pruebas de tienda, 213 de core y 151 de API. Tipos, lint y exportaciones locales de Android e iOS correctos. Sin publicación nativa. Siguiente paso, atención en reclamos y opiniones en ambos paneles.

## 26 diciembre 2026 · Esperar la confirmación y la recarga tras el despacho simulado

El recorrido aislado distingue las dos lecturas de revisión de la actualización posterior al despacho. Espera a que esta última responda antes de cerrar el navegador. Se repitió con éxito 10 veces en Chromium y WebKit. Sin cambios en el código que se publica ni operaciones reales. En curso la verificación de la publicación del panel y la revisión de direcciones.

## 26 diciembre 2026 · Acceder por tema a la ayuda de compra y a las políticas de MAYAMI

Lectura con índice y enlaces directos en términos, devoluciones, privacidad y cierre de cuenta. Soporte conserva el producto de origen y evita duplicar enlaces al pedido. Datos y plazos de políticas sin cambios. Pasaron 299 pruebas de tienda y 54 recorridos aislados de Chromium y WebKit, compilación, tipos y lint. Aún sin publicar esta entrega de tienda. Sigue revisar las direcciones de los compradores.

## 26 diciembre 2026 · Elegir lotes, revisar entregas agrupadas y abrir el panel sin saltos

El panel filtra y pagina lotes y entregas antes de seleccionar, requiere destino y revisa cambios de pago, etapa y pertenencia. Se reduce una navegación al iniciar sesión. Pruebas locales de panel en Windows con 170 recorridos en Chromium y WebKit, 187 casos de administración, 38 de herramientas, tipos, lint y compilación. Tienda publicada en 8f08b2a. Pendiente validar y publicar el panel con las ofertas preservadas. Sin operaciones ni datos reales.

## 26 diciembre 2026 · Revisar las entregas antes de despachar desde el panel y la app

La página de pedidos del vendedor permite buscar y revisar entregas. Se comprueban pago, estado, artículos, guía y sesión antes de guardar. Pruebas con datos ficticios en Windows, con 150 casos de navegador de panel, 179 de administración, 38 de herramientas, 209 de core y 28 de Expo web. Panel 2f8facd y tienda 8f08b2a en producción. Pendiente publicar el panel de pedidos después de revisar los lotes. Sin pedidos, envíos ni cambios financieros reales.

## 26 diciembre 2026 · Conectar pedidos con sus abonos y revisar las devoluciones antes de registrarlas

Pedido y cuotas con saldo neto, paginación, vínculo al pago exacto, importes confirmados, devolución separada de la reposición de inventario y control de cambios concurrentes. Pasaron 179 pruebas del panel, 38 de herramientas y 116 más 18 casos de navegador en la simulación local, tipos, lint y compilación. Sin pagos, cambios de inventario ni devoluciones reales. La publicación previa de Tasas y Liquidaciones está confirmada al 100 %. Siguen entregas, lotes y tarifas.

## 26 diciembre 2026 · Distinguir el pago real y el saldo de cada cuota tras una devolución

La tienda y la app comparten las reglas de presentación del saldo del pedido y la cuota. Se muestran los importes reportado y recibido si difieren. Pruebas locales con pagos simulados y acceso por enlace antiguo. Pasaron 204 casos del núcleo, 298 de la tienda, 48 recorridos de tienda y 22 de la app exportada a web, tipos y lint. No se modificaron cálculos en servidor ni cuentas o pedidos reales. Sigue el detalle administrativo.

## 26 diciembre 2026 · Separar la retirada de tasas y revisar el impacto antes de recalcular

Tasas con fuentes ordenables, política y vigencia validadas, acción separada para retirar, comprobación de sesión, fuentes y par de monedas antes de enviar. Se eliminó una lectura duplicada de la vista previa de brecha. Pasaron en Windows 92 casos de navegador en Chromium y WebKit, 163 pruebas del panel, 147 de API y 38 de herramientas, compilación, tipos y lint. El paquete del panel incorpora también 19d11e2. Sigue la revisión de pedidos, cuotas y devoluciones. Sin cambiar precios, tasas ni datos reales.

## 26 diciembre 2026 · Distinguir saldos y asegurar la revisión de liquidaciones y ventas

Publicado el panel de 2041daf al 100 %, protección y acceso comprobados. En local pasaron 78 recorridos Chromium y WebKit, 143 pruebas de panel, 38 de herramientas, tipos, lint y compilación. Se distinguen saldo, reserva e importe programable por tienda. La anulación exige confirmación y se descartan referencias al cerrar. Historial y búsqueda de vendedor con alcance explícito. Se continúa con tasas y comprobación de operaciones sensibles sin modificar cuentas ni datos reales.

## 26 diciembre 2026 · Separar decisiones de pago y validar el abono antes de confirmar

Publicada y verificada la tienda de 04584d2. En el panel, la revisión del pago contrasta la sesión y la última versión, separa el motivo al cliente de la nota de abono y evita repetir una decisión incierta. El historial ahora es paginado y los botones se conservan legibles. Pruebas locales con 56 recorridos en dos motores, 124 de panel, 38 de herramientas, 135 de API y 298 de tienda. Tipos, compilación del panel y revisión de estilo correctos. Sin cambios de servidor ni escrituras reales. Falta integrar esta revisión del panel con ofertas y comprobar la publicación. Sigue la revisión de saldos, liquidaciones y ventas.

## 26 diciembre 2026 · Adapta la ficha a portátiles y móviles y facilita elegir otra opción

Se ajustaron cabecera, foto, entrega, disponibilidad, cambio de variante y visibilidad de la compra. Compilación y lint correctos, 298 unitarias y 44 recorridos web en Chromium y WebKit con datos locales. Publicación de panel 0f2cd47 verificada. Continúa la revisión de pagos del panel con registros ficticios.

## 26 diciembre 2026 · Mejora la búsqueda por precio y consolida los enlaces de tiendas y fichas

Tienda web. Rangos con coma o punto y corrección accesible. Salidas de categorías vacías según cobertura, enlaces 308 antes de servir la vista de carga, avisos a fichas estables y datos públicos de vendedores y devoluciones. Pruebas locales de compilación y lint, 298 unitarias, 34 recorridos de Chromium y WebKit. El control de versión de tiendas del panel se confirmó activo en Marketplace por lectura del esquema. Siguiente paso: adaptar la ficha y comprobar la compra en pantallas de poca altura.

## 26 diciembre 2026 · Categorías: vista previa, controles de edición y símbolos comunes

Se comprobó la edición privada de fichas sobre e0395ee en la copia aislada de la Mac. En Windows, 42 recorridos de panel, 26 de tienda, 18 de Expo web, 99 pruebas del panel, 38 de sus herramientas y 295 de tienda. Próxima acción, verificar y publicar el panel con la integración preservada y contrastar enlaces del catálogo con la indexación.

## 26 diciembre 2026 · Perfil de tienda: comparar cambios simultáneos y simplificar fotos y navegación

Comprobado en los dos motores el cambio de identidad y de tienda, el uso por teclado, la protección del borrador y un conflicto entre editores de perfil con respuestas locales. Build estático, tipos y lint en verde. La tienda y el panel siguen con las versiones anteriores ya publicadas, sin cambios de datos. Próxima acción, eliminar campos técnicos al organizar las categorías y verificar la integración privada del editor de fichas.

## 26 diciembre 2026 · Panel: mantener a mano el guardado y orientar la edición de fichas

La tienda 7c8e5d5 quedó activa con su integración separada de ofertas. Este cambio del panel conserva borradores al intentar salir, revisa el primer error y separa la edición de las fotos. En Windows pasaron 34 pruebas en navegadores, 91 del panel y 38 de sus herramientas, además de compilación, tipos y lint. Próxima acción, revisar perfil y conflictos de edición antes de comprobar la integración de ofertas por variante en la copia aislada de publicación del panel.

## 26 diciembre 2026 · Facilita reconocer compras y consultar pagos sin repetir envíos

Primera publicación de tienda f3e7c10f, 173 enlaces y acceso de Google visibles. Segundo grupo de compra listo en local, 26 pruebas de navegación de tienda y 18 de Expo, 199 core y 295 web. Historial y ayuda de pago con lecturas aisladas sin órdenes reales. Pendiente validar el conjunto con la capa privada antes de publicar. Continúa la revisión del editor y gestión de operaciones.

## 26 diciembre 2026 · Unifica colores y búsqueda móvil, corrige ayuda y seguimiento y cubre las rutas de Expo

Panel 976b59d publicado en Workers Free como 6012264d, comprobado el acceso y retorno de visitante. Conserva las ofertas privadas fuera del repositorio. En Windows, Expo web con 16 pruebas locales en dos motores, 40 capturas, controles TypeScript y ESLint de app, 197 pruebas de core y 295 de tienda. Sin publicación nativa. La entrega web 5095030 se comprueba en copia aislada. Siguiente paso, historial y pago del comprador, y flujos de gestión restantes.

## 26 diciembre 2026 · Afinar inicio, búsqueda y cuenta y despejar la revisión de compra

Las categorías en pantallas pequeñas usan iconos sin cargar fotos originales. Las tarjetas compactan los colores y se distingue el color agotado. La búsqueda marca modelos y permite recorrer opciones sin desplazar la página. El acceso mantiene la marca centrada y el área de venta del comprador es desplegable. En la compra se corrigió un solapamiento que bloqueaba volver cuando no había métodos de pago. Se comprobó el acceso por correo simulado, entrega, retiro y bloqueo de confirmación sin métodos. Compilación, lint, 295 pruebas web, 195 de reglas compartidas y 22 recorridos de navegador locales en Chromium y WebKit. Pruebas sin pagos ni datos reales. El panel integrado en la Mac conserva las ofertas en privado y su publicación está autorizada una vez verificado. Pendiente validar la tienda con la capa privada. Sigue la comprobación de posventa, editor y aplicación.

## 26 diciembre 2026 · Agilizar el panel, conservar filtros y confirmar cambios de tienda

El resumen y el buscador de secciones llevan a las vistas de trabajo del perfil activo. Los filtros de pedidos se mantienen al volver de un detalle en la misma sesión de consulta. El cambio de estado de tienda muestra el efecto, comprueba el operador y compara el estado previo. En local pasaron 91 pruebas de administración, 38 de herramientas, tipos, lint, exportación y 28 recorridos de navegador, incluidos los dos perfiles a 320 y 1280 px. No se modificaron tiendas reales ni se publicó. Continúa la tienda pública y la integración con las ofertas privadas, que se mantienen fuera de Git.

## 26 diciembre 2026 · Adaptar las tablas y el acceso de ambos paneles y proteger la edición de inventario

Se probaron las 34 rutas de operación de administración y ventas a 320 y 1280 px en Chromium y WebKit, además de los tres destinos de acceso. Las tablas de celdas simples se leen por registro en espacios pequeños, manteniendo las columnas y los controles en escritorio. El acceso mantiene el identificador de tienda al volver a editar un producto. La moderación muestra ausencia de fotos, historial, errores y un retorno de foco estable. El inventario requiere un cero explícito y la cantidad original antes de actualizar una variante.

Pruebas locales. Compilación, lint, 88 pruebas unitarias y 14 recorridos específicos en dos motores. Se verificó el aviso por conflicto sin cambios reales. La [matriz](PLAN_INTEGRAL_2026-12-26.md) incluye las instrucciones para repetir las vistas con datos de prueba. Sigue pendiente comparar la versión privada de ofertas en la Mac antes de sustituir los servicios publicados. Próxima acción, acortar navegación y filtros para las tareas de mayor uso y avanzar en tienda y app.

## 26 diciembre 2026 · Inventariar recorridos y habilitar las pruebas completas del panel en Windows

Oliver retoma las mejoras en tienda, administración, vendedores y app. [Plan y cobertura](PLAN_INTEGRAL_2026-12-26.md). Al inicio, Cloudflare sirve la tienda 041f0704 y el panel e9866bfe. La Mac no está conectada al entorno. Mantener las ofertas activas en ambos servicios. Una lectura pública verificó portada con productos, referencia válida, Monstera y mapa con 173 URL. Se capturaron las vistas públicas de teléfono y el acceso al panel en escritorio.

El panel resolvía mal el alias de módulos en Windows. La exportación heredaba las conversiones de fin de línea del equipo y la prueba de empaquetado asumía Python y enlaces Unix. Se conservaron las comprobaciones de integridad. Pasaron 77 pruebas del panel, 38 de herramientas, 293 de tienda y 195 de reglas compartidas. Próxima acción en curso, acceso al panel y pruebas locales de vistas protegidas sin cuentas reales.

## 15 diciembre 2026 · Cerrar la entrega de acceso y guardar el punto de pausa de la tienda

Publicado al 100 % en mayami.app con Cloudflare Workers Free. El Worker 041f0704-e38a-40f5-9f72-2031734dff08, BUILD_ID c1Jml7vfd0HvPQtDZKCpw, integra 321c8f7 con el parche de ofertas aislado en la Mac. La versión anterior era 1c24d83e. Se conserva el manifiesto de recuperación en la carpeta de entrega MAYAMI-bloque-321c8f7.

Pasaron 96 comprobaciones de Chromium y WebKit, 14 pares HTML/RSC y el noindex de 11 rutas privadas. El acceso muestra Google, correo, recuperación y registro. La vuelta a Preguntas y Opiniones conserva la variante y el foco. Cinco lecturas de producción devolvieron 200 y la muestra inicial de Cloudflare dio seis solicitudes correctas sin errores ni excesos. Otra lectura desde Windows confirmó Mis pedidos con noindex y nofollow. El último recorrido completo de SEO previo al cierre cubrió 173 URL, 318 ofertas y 11 categorías enlazadas sin errores ni avisos. El mapa fue procesado por Google. Sin compras, sesiones reales ni pagos de prueba.

Trabajo en pausa por solicitud de Oliver. Se cerraron los procesos de prueba. Al retomar, comprobar el espacio de compilación de la Mac antes de construir y contrastar la capa local de ofertas con el manifiesto. Después de git fetch origin y git status -sb, consultar docs/PENDIENTES.md y las métricas disponibles en Search Console.

## 15 diciembre 2026 · Entrar directamente a la tarea y volver a la sección visible del producto

Confirmado en mayami.app el Worker 1c24d83e, que integra b8bf9be, ofertas locales y dos correcciones comprobadas en la Mac. Monstera muestra Preguntar, el detalle plegable y Rosa eterna en Más de MAYAMI. Al volver del acceso, el título de preguntas quedaba detrás de la cabecera de 64 px. Se verificó en Chromium y WebKit el desplazamiento a la sección, conservando el foco en el título, y la corrección del visor ante la primera medición de tamaño.

Trabajo en curso. La rama incorpora esas correcciones también en Opiniones y estabiliza el estado inicial de los bloques sin actividad. Se reutiliza el mismo panel de Google y correo al abrir directamente una pantalla de comprador, con mensajes y regreso según la tarea, sin la pantalla intermedia de inicio de sesión. Se conserva el flujo validado del carrito y el plan de compra permitido. Registro y acceso centran la marca también en escritorio y aprovechan mejor las pantallas cortas. Las páginas privadas reciben títulos específicos y noindex sin datos del comprador.

Pasaron 293 pruebas, otros 22 controles de sesión sintética, cuenta y SEO, tipos, lint, compilación, catálogo, integridad comercial y 14 páginas estáticas. Se contrastaron los títulos y meta robots de las nueve rutas privadas estáticas de compra. Próxima acción. Integrar sobre las ofertas privadas, repetir la matriz de navegación y publicar si pasa. No se usaron credenciales de compradores ni se enviaron solicitudes de registro, pedidos o pagos.

## 15 diciembre 2026 · Reunir el precio, la tienda y las consultas y priorizar productos afines

Se comprobó la versión 9300e0f con el Worker 7a7511e7 al 100 % en Cloudflare Free, siete lecturas públicas HTTP 200 y 14 peticiones correctas en la primera muestra. Salomé deja ver el tono 03 y la galería de la tablet cambia de foto sin mover la página al tocar el indicador. Más abre Moda y accesorios incluso a 320 px. El recorrido completo de SEO sobre la versión anterior verificó las 173 URL, 11 categorías enlazadas y 318 ofertas en 152 fichas sin fallos ni avisos.

Trabajo en curso. La ficha acerca los precios al nombre en escritorio y conserva el precio fijo en el móvil. Reúne logo, nombre, sello y Preguntar. Resume las características, mantiene la información original accesible mediante secciones desplegables y reduce las tarjetas sin actividad. Prioriza coincidencias de la misma categoría sobre la popularidad, valida metadatos, omite productos no comprables y enlaza a la tienda o la categoría. No agrega consultas ni cambia el carrito. El texto breve recupera frases enteras de la descripción cuando es posible.

Próxima acción. Integrar el bloque con la copia privada de ofertas en la Mac y validar los recorridos antes de publicar. En Windows pasaron 289 pruebas de tienda, otras 11 de herramientas, tipos, lint, compilación, catálogo, integridad y 14 páginas estáticas. Se inspeccionó la vista de componentes en 320, 390 y 1366 px, también con tienda larga.

## 15 diciembre 2026 · Mostrar categorías completas y aprovechar el ancho en móviles pequeños

Se verificó 2170ac6 en mayami.app con Worker 3b028b84 al 100 %. Las nueve lecturas públicas respondieron HTTP 200. Las pruebas locales de integración de ese bloque cubrieron Chromium y WebKit, 48 comprobaciones de navegador y las 14 rutas estáticas. Se probó también que USB-C ofrece 24 productos en la primera página y una siguiente, WH-CH720N devuelve los Sony, los dos importes del perfume coinciden y la ayuda regresa a la variante.

Tras detectar letras cortadas en la fila de navegación, en móvil se muestran categorías completas con un desplegable nativo para los accesos adicionales. Una búsqueda larga ya no se repite en la cabecera de resultados del teléfono. Las tarjetas de ancho completo aprovechan el espacio lateral también en el listado de 320 px. Revisado con datos de ejemplo en navegador a 320, 360 y 390 px. Pasaron 286 pruebas, tipos, lint, compilación, integridad comercial y 14 rutas estáticas en Windows. Pendiente integrar junto a d7958ad en la Mac y revisar la publicación.

## 15 diciembre 2026 · Dejar la foto completa y reunir los controles de la galería

Los botones de compartir y guardar cubrían el número del tono en la foto de Salomé. Ahora comparten una franja bajo la foto con Ampliar y los indicadores, que pasan a contador y flechas en galerías largas hasta tablet. En escritorio se conservan las miniaturas. Se mantiene la ampliación tocando la foto, el movimiento reducido y el foco al cerrar. Cuando una opción carece de foto, se aprovecha el espacio para el nombre y las opciones de compra.

La vista local de componentes se revisó con cero, una, tres y ocho imágenes entre 320 y 1366 px. En 320 × 568 el estado vacío recupera 108 px y se ve el título completo del ejemplo. Pasaron 285 pruebas de tienda, tipos, lint, compilación, catálogo, integridad y 14 páginas estáticas. Queda probar interacciones del bloque con ofertas en Chromium y WebKit y confirmar Salomé en producción.

## 15 diciembre 2026 · Mantener el precio anterior de la misma opción al abrir un producto

Se comprobó la versión 1b691e7 en producción, Worker d942c171. La referencia vigente de Bs volvió a las 00:30 de Caracas, verificada también en el carrito. El precio previo de Mandarín Sky se perdía en la ficha porque solo lo tiene la publicación. Tarjeta, ficha y barra de compra ahora comparan únicamente la variante seleccionada, con el precio de la publicación como respaldo solo para una opción única cuyo importe coincida. Sin cambiar el precio final, descuento ni cobros. El retorno de acceso tiene una flecha coherente con la dirección y conserva las búsquedas.

El auditor público de SEO comprueba además las rutas de categoría, la foto para compartir, las descripciones repetidas y los enlaces internos por HTML desde Inicio o Catálogo. Pasaron 285 pruebas de tienda, seis del auditor y cinco de privacidad, tipos, lint, compilación, controles de publicación y las 14 páginas estáticas en Windows. Pendiente validar la integración con las ofertas locales de la Mac, publicar el bloque completo desde 43ec8df y recorrer las URL públicas.

## 15 diciembre 2026 · Encontrar USB-C, abrir categorías y distinguir ofertas desde la búsqueda

Las búsquedas y sugerencias aceptan códigos con guiones, barras y guiones bajos sin alterar el texto original, la URL ni los filtros. Se comprobó la pérdida de resultados para USB-C y WH-CH720N en producción. El menú permite diferenciar tienda y modalidad. Una coincidencia única ofrece editar y abrir su categoría. El precio anterior conserva moneda y monto juntos.

El catálogo tiene enlaces HTML a las familias con productos, retorno de la subcategoría, rutas de navegación visibles y en JSON-LD, títulos y descripciones por categoría y fotos al compartir. Moda y accesorios es un nombre de navegación de la categoría accesorios, sin cambios en los datos ni URL. En Windows pasaron 283 pruebas, tipos, lint, compilación, integridad del catálogo y las 14 páginas estáticas. La auditoría pública anterior completó 173 de 173 URL sin errores ni advertencias, 152 fichas con 318 ofertas. Falta comprobar estos cambios junto con 43ec8df y las ofertas privadas antes de publicar.

## 15 diciembre 2026 · Abrir soporte desde el producto y aclarar el plazo de preparación

Las dos páginas de ayuda muestran al principio las acciones de correo, copiar dirección y consultar pedidos, con enlaces presentes en el HTML estático. La ficha puede incluir en el borrador de correo el enlace público a su variante. Se aceptan solo rutas compactas de producto, carrito y lista de pedidos, sin datos de cuenta ni envío automático. Se preservan los textos y las fechas de políticas. La prueba de privacidad ya comprueba la revisión de Google publicada en 51eb70c. Las estimaciones de preparación en la web se distinguen del traslado. Sin modificar aplicaciones nativas ni plazos comerciales.

En Windows pasaron 278 pruebas, cinco de privacidad y eliminación, tres del auditor público, tipos, lint, compilación, catálogo, integridad y HTML estático de las 14 rutas. Pendiente integrar en la Mac con ofertas y validar antes de publicar.

## 15 diciembre 2026 · Recuperar búsquedas, abrir favoritos y llegar al resumen sin rodeos

En producción se comprobó el bloque 2b605a9 con la versión 35149eb0. La referencia cambió a no disponible tras la medianoche de Caracas con la versión anterior y la fuente pública indicó stale_or_missing. Se conserva el bloqueo de conversiones sin tasa vigente.

El nuevo bloque permite editar la consulta original con un toque si no hubo coincidencias, conserva el formulario para búsquedas acotadas y evita filtros y pestañas sin contenido en tiendas pequeñas. Una tarjeta única usa el ancho disponible en móvil. Favoritos distingue este dispositivo y cuenta, y el carrito ofrece acceso al resumen en móviles y explica una referencia ausente solo si el servicio lo confirmó. Sin cambios de pagos. Pasaron 275 pruebas, tipos, lint, compilación, validación comercial y de publicación y 14 páginas estáticas en Windows. Pendiente integrar con el parche privado y comprobar en el Worker de la Mac antes de publicar.

## 15 diciembre 2026 · Descripciones de producto y rutas de compra cuando falta disponibilidad

Las fichas y tiendas usan información propia del catálogo en los resultados de búsqueda, sin subtítulos que repiten la marca o terminan en palabras incompletas. Se distingue una publicación no disponible, se muestran valoraciones agregadas solo si son reales y la ficha ofrece abrir otra publicación confirmada del mismo producto, tienda y condición sin alterar la selección. Si fallan recomendaciones opcionales se conserva la ficha. Se reconocen títulos antiguos de color y series de tonos. Pruebas en Windows con 272 casos, tipos, lint, build, catálogo comercial y 14 vistas. La Mac confirmó en local las pruebas de c1b9df9 en navegadores y simulador. El bloque consolidado sigue a la espera de validación integrada y publicación.

## 14 diciembre 2026 · Inicio, filtros, compra y regreso desde el registro

La portada identifica el modelo y el kit reales y distribuye seis accesos en dos filas de tres. Se ocultan categorías sin publicaciones con una consulta pública acotada, sin ocultar una selección anterior o perder opciones si la lectura es parcial. Se conserva el acceso al listado en móvil y la barra de compra concentra el precio. Una opción o una unidad fijas dejan de simular controles. El carrito usa enlaces compactos y ofrece una equivalencia en bolívares solo como referencia si la tasa está vigente. Registro e ingreso comparten la vuelta al carrito o a la ficha. Pasaron 268 pruebas, tipos, lint, compilación, catálogo y 14 vistas. Pendientes revisión final de navegadores y publicación. En producción 307505b Google ya procesó las 173 URL. La comprobación pública registró 173 respuestas correctas y 152 fichas con 318 ofertas, con un título repetido entre las dos publicaciones de DJI.

## 14 diciembre 2026 · Fotos ampliables, colores y búsqueda sin perder la página

La versión 307505b con la capa gratuita optimizada está en mayami.app, Worker 636732cd. Inicio, Audio, UGREEN, Carrito, Cuenta, tasa, sugerencias y el mapa de 173 direcciones pasaron la comprobación espaciada. Se preservó el trabajo comercial independiente de la Mac fuera de Git. El siguiente bloque permite ampliar y recorrer fotos con control de zoom, gestos y teclado, conserva la foto al cerrar y evita remontarla al deslizar. Respeta la variante sin fotografía y evita confundir acabados sin muestra con blanco. Reintentar una búsqueda mantiene la página y los filtros. Verificación en Windows con 264 pruebas, tipos, lint, compilación, controles de catálogo y de publicación, 14 vistas estáticas y 3 pruebas del verificador del mapa. Aún falta probar la nueva galería en navegadores y publicarla tras los controles en Mac.

## 14 diciembre 2026 · Corrige lecturas de Workers y simplifica el acceso a categorías y filtros

La fecha de compatibilidad del Worker necesita redirect manual con control de respuesta para no seguir redirecciones ni provocar el rechazo inmediato de fetch. Sugerencias con acceso a una categoría pública coincidente a partir de la misma lectura. Audio deja de contar su encabezado como filtro y Disponible se quita junto al título sin una segunda fila. Revisión repetible con node tools/storefront/check-public-seo.mjs tras publicar, con --all para recorrer el mapa completo de forma serial y detenerse ante saturación. Windows pasó 261 pruebas, tipos, lint, build, release, comercial, 14 páginas estáticas y tres pruebas del verificador público. Pendiente verificar la candidata final en el runtime de Workers con el parche de ofertas y observar uso real antes de enviar el mapa.

## 14 diciembre 2026 · Reduce el procesamiento de pantallas estáticas y lecturas públicas en Workers Free

Preparación de Cloudflare con 14 rutas de HTML y RSC verificadas byte a byte contra el manifiesto de Next. Solo la estructura previa al inicio de sesión, sin almacenar sesiones, carritos ni precios. Entrada propia de Worker sobre OpenNext, consultas públicas de mapa XML, sugerencias y referencia vigente con respuestas compartidas, sin enviar cabeceras o cookies de visitante. Inicio ordena con un cálculo por ID, reutiliza el cliente anónimo dentro de cada render y evita repetir datos de categorías en el componente cliente. Usar pnpm --filter @kora/storefront build:cloudflare con las dos variables NEXT_PUBLIC ya autorizadas, verificar publicReads y el Worker local. Windows pasó 259 pruebas, tipos, lint, build, release, comercial y comparación de 14 rutas. El verificador adicional de enlaces simbólicos requiere la Mac en este entorno. Falta validar el paquete con las ofertas, medir y verificar estabilidad antes de enviar sitemap a Google.

## 14 diciembre 2026 · Compacta la compra y confirma la selección antes de repetir una acción

La ficha coloca variantes antes de entrega, conserva la cantidad cuando se pulsa la misma opción y ofrece Ver carrito tras una incorporación confirmada con esa cantidad y variante. La barra compacta da acceso directo al selector y conserva el máximo junto a la disponibilidad. Logo acotado, transiciones de filtro y respuesta en enlaces lentos sin precarga. Windows pasó 253 pruebas, tipos, lint, build, release y catálogo, además de 32 pruebas tras reforzar la aserción de selección. Estos cambios de ficha aún no están publicados. El primer despliegue de 3d7e9ca conservó las ofertas pero presentó respuestas intermitentes 503 con error 1102 y se revirtió al Worker anterior 127e140a. Tras revertir, Inicio, Cuenta, Carrito, Audio y Monstera respondieron 200. No enviar el sitemap hasta confirmar que vuelve a estar publicado y estable. Próxima acción, optimizar y medir el consumo real dentro de Free antes de retomar la entrega.

## 14 diciembre 2026 · Agiliza la búsqueda móvil y unifica enlaces de producto y categorías públicas

Inicio usa las categorías pobladas de la lectura pública y reutiliza tarjetas y opciones revisadas solo dentro de la misma solicitud. El buscador móvil recibe foco al tocar Buscar. Búsqueda, filtros y orden mantienen la página montada y omiten parámetros vacíos. Las categorías vacías permiten buscar en todo el catálogo. Banners y sugerencias usan el vínculo compacto y la ficha antigua solo se redirige si la tienda se identifica sin ambigüedad y se conserva la selección. La nueva lectura de dos coincidencias públicas en packages/api no altera la resolución del cliente móvil. Windows pasó 250 pruebas, tipos, lint, build y controles de release y catálogo comercial. Pendiente integrar en copia aislada de la versión con ofertas, comprobar recorridos reales y publicar tras los controles de Cloudflare Free.

## 14 diciembre 2026 · Publica el mapa del catálogo y unifica las señales de búsqueda

Sitemap XML dinámico anunciado por robots.txt, destinos canónicos, categorías paginadas, datos estructurados de productos, variantes, tienda y navegación. Sin indexar texto de búsqueda ni filtros. 243 pruebas Windows, tipos, lint, build y verificaciones de release y catálogo. Próxima acción: integrar con ofertas sobre copia aislada en Mac y validar el HTML público y el sitemap tras desplegar.

## 13 diciembre 2026 · Carrito y tasa en producción

Worker 127e140a-8966-44a4-b8c9-13e0454c1a66 al 100 %, BUILD_ID 9C-vtLL5cGI0zrpROcYlt. Reversión 54460517. 447 pruebas. WebKit y Chrome sin aviso al avanzar, importes USD y Bs., carrito de invitado y retorno comprobados. Sin OAuth ni pago real. Sincronizado el parche de navegación. Ofertas separadas en Mac ~/Downloads/MAYAMI-release-carrito-tasa/ofertas-actualizadas-sobre-c869fc7.patch.

## 13 diciembre 2026 · Acceso desde carrito

El enlace de salida indica Volver al carrito cuando el destino es el carrito. Ayuda móvil conserva el control nativo con indicador de apertura. Pasan pruebas y compilación Windows.

## 13 diciembre 2026 · Carrito móvil y tasa de referencia

Resumen compacto y consulta anónima sin caché en /api/reference-rate. 236 pruebas, tipos, lint, build y controles de catálogo correctos en Windows.

## 13 diciembre 2026 · Ficha de producto

Agrupa tienda y consultas, precio y disponibilidad, despacho y entrega desplegable, límite y cantidad. Controles de Windows correctos. Publicado al 100 % en 54460517-44f2-4523-a8b3-d80d85be2af5 (o1lfp4oQVe4onRyAebH1i). Reversión 7fcf91b4. En Mac, ~/Downloads/MAYAMI-release-ficha-monstera/ofertas-ficha-sobre-3d80724.patch conserva los precios tachados por variante sobre 3d80724. Verificados Chrome y WebKit de 320 a 1440 px, cantidad, entrega, carrito invitado, Monstera y UGREEN.

## 13 diciembre 2026 · Producción verificada

Worker 7fcf91b4-743b-4383-bfab-f6f63c8a0363, 100 %, BUILD_ID 5ioMfi1agJb1wvbYc9S-v. Reversión 001d3798-7745-4afa-9d57-b1f854971673. Fuente d518c90 más parche de historial sincronizado en este commit y parche de ofertas separado en Mac (17 archivos). Evidencia en ~/Downloads/MAYAMI-release-hydration-20261213/MANIFIESTO.md en Mac. 445 pruebas, Chrome y WebKit, escritura temprana, historial, Google visible, acceso móvil emulado, carrito invitado y precios UGREEN. Sin OAuth ni compra real. Pendiente aviso rate_status en WebKit al forzar Adelante, también en versión anterior.

## 13 diciembre 2026 · Publicación y escritura temprana

Cloudflare 100 % 001d3798-7745-4afa-9d57-b1f854971673 (C61FLybB003ddNIuKdXHI), a10389b con parche Mac de 17 archivos. Reversión ec396654-2737-4d04-acb4-6607011f4722. 443 pruebas. Chrome y WebKit verificaron carrito invitado, Audio, variantes UGREEN a USD 44, marca centrada, Google visible sin completar OAuth y pie oculto móvil. En ambas versiones WebKit puede perder una búsqueda previa a la carga. El cambio siguiente protege la edición al montar y en pageshow inicial y mantiene la restauración del historial. Pendiente verificar en Mac.

## 13 diciembre 2026 · Sugerencias en WebKit

La primera candidata no se publicó por un error intermitente de WebKit en la consulta directa de sugerencias. La vista previa ahora consulta /api/suggestions en el mismo origen, sin credenciales, y cancela la petición al cerrar o cambiar el término. Pasaron 233 pruebas en Windows, tipos, lint, build y verificaciones de release y catálogo. El envío GET rápido también cancela de forma síncrona la consulta antes de abandonar la página. Revalidar en la Mac con los 17 archivos de ofertas.

## 13 diciembre 2026 · Marca en acceso móvil

Logo centrado en el área visible de la imagen, con Ayuda independiente. Verificado en cuenta y registro a 390 px. Sin despliegue.

## 13 diciembre 2026 · Google primero y acceso móvil

- Cuenta y registro priorizan Google cuando el proveedor está habilitado. El correo queda plegado y aparece automáticamente si Google no está disponible. Se conservan los controles de origen y el retorno OAuth.
- Portada de acceso con imagen propia y ayuda. Sin pie de escritorio hasta 800 px ni en modo standalone. Ayuda y políticas permanecen en Cuenta.
- Se confirmó el botón en producción. Validación local con disponibilidad simulada para la presentación y sin proveedor para el formulario. No se completó OAuth. 230 pruebas, tipos, lint, build, verify:release y verify:commercial correctos. Sin despliegue hasta integrar la corrección de variantes de la Mac.

## 13 diciembre 2026 · Acceso, soporte y estados de navegación

- Unificados recuperación y verificación con el acceso de comprador. Sin sesión, el cambio de contraseña ofrece solicitar código. Cabecera móvil compacta en callback y eliminación de cuenta.
- Agrupación de enlaces de ayuda y políticas. Mejoras en favoritos vacíos, página inexistente y vistas de invitado.
- 18 rutas locales de invitado a 320, 390, 654, 1024 y 1440 px sin desbordamiento horizontal del documento. Inspección adicional en producción de inicio, audio, producto y tienda. Las páginas internas de compra autenticada y el envío de códigos requieren validación independiente.
- 226 pruebas, tipos, lint, build, verify:release y verify:commercial correctos. Sin despliegue hasta integrar la corrección de variantes desde la Mac.

## Navegación de cuenta y catálogo

- Mis pedidos queda dentro de la cabecera de notificaciones. Unificados los iconos de navegación en inicio, direcciones, pedidos, checkout y pago. La vista móvil de pedidos agrupa el importe y la acción.
- La simulación de enlaces ahora conserva sus clases y atributos. Se comprobó la navegación en vistas aisladas de pedidos y notificaciones a 320 y 390 px. Regresión para el acceso a pedidos y las flechas de texto en TSX.
- 224 pruebas, tipos, lint, build y controles de release y catálogo correctos. Sin despliegue. Pendientes sesión real y cambio de precios desde la Mac.

## 12 diciembre 2026 · Direcciones y avisos

- El editor compartido con checkout indica campos opcionales y errores por campo, enfoca el primero y respeta los límites de la validación. Destaca la dirección principal.
- La bandeja permite filtrar los avisos cargados sin leer y distingue las consultas pausadas. Vuelta a Mi cuenta en ambas páginas.
- Vistas aisladas con datos de muestra a 320 y 390 px. Pasaron 223 pruebas, tipos, lint, build, verify:release y verify:commercial. Falta validar las escrituras con sesión real. Sin despliegue hasta integrar el cambio de variantes de la Mac.

## 12 diciembre 2026 · Mi cuenta y perfiles de tienda

- Accesos de compra y ayuda antes de las herramientas de vendedor. Lista móvil y dos columnas desde 761 px, con movimiento reducido según preferencias.
- Las condiciones de despacho largas se leen completas en Sobre la tienda. La vuelta al catálogo conserva los filtros. Seguimiento y acceso informan cuando la conexión está en pausa.
- Revisión aislada del panel de comprador con datos ficticios entre 320 y 1024 px. Pasaron 220 pruebas, tipos, lint, build, verify:release y verify:commercial.
- Sin despliegue. Pendientes la prueba con sesión real y la reconciliación de precios por variante desde la Mac.

## 12 diciembre 2026 · Favoritos y consultas interrumpidas

- Favoritos distingue carga, datos incompletos, desconexión y ausencia confirmada. Se conserva la lista disponible y se identifica el almacenamiento local.
- Carrito, checkout y pedidos muestran avisos ante consultas pausadas. Se bloquea la confirmación mientras estén pausadas las consultas de dirección, resumen o métodos. Sin cambios en precios ni operaciones del servidor.
- 216 pruebas, tipos, lint, build, verify:release y verify:commercial correctos. Pendiente probar con sesión real y recuperar el ajuste de variantes desde la Mac antes de desplegar.

## 12 diciembre 2026 · Inicio, ficha y carrito

- Portada con campañas adaptables, categorías visibles, acceso a tiendas tras el primer bloque y carga manual después del segundo. La navegación sigue disponible si falla la consulta de recomendaciones.
- Galería móvil limitada por altura. La confirmación del carrito enfoca Conservar y permite cancelar con Escape.
- Prueba local con catálogo simulado de 320 a 1440 px. A 1180 × 690 la primera tarjeta empieza a 636 px. Se retiraron los datos de prueba antes de validar.
- Pasaron 211 pruebas, tipos, lint, build, verify:release y verify:commercial. Sin despliegue. Sigue pendiente recuperar desde la Mac el cambio de precios por variante del Worker y validar con datos reales.

## 12 diciembre 2026 · Búsqueda global y recuperación

El encabezado ofrece accesos rápidos y hasta cuatro coincidencias del catálogo al escribir. La búsqueda completa permanece disponible si falla la consulta de sugerencias. El catálogo reserva espacio al cargar y la página no encontrada permite buscar. Vista local con respuestas simuladas a 320, 390 y 1280 px. Se probaron teclado, Escape, fallo de consulta y enlace a ficha. Con la conexión original restaurada pasaron 209 pruebas, tipos, lint, build Next y verificaciones de release y catálogo. Falta validar sugerencias frente al catálogo real y la integración con el parche de noviembre antes de publicar.

## 12 diciembre 2026 · Microinteracciones web

Se pudo ver parte de la referencia de Divan Raj citada en INTERACCION_COMPRA_2026-11-04.md. En la tienda web se ajustaron las transiciones de filtros y búsqueda móvil, el indicador de orden y el foco del diálogo. Pruebas locales con catálogo simulado, Escape, recuperación del foco y simulación CSS de movimiento reducido. Pasaron 206 pruebas, typecheck y lint. Sin publicar.

## 12 diciembre 2026 · Carrito vacío y búsquedas sin coincidencias

El carrito vacío enlaza al catálogo y a favoritos. Los invitados pueden iniciar sesión con retorno al carrito. La búsqueda distingue el orden de los filtros, permite ampliar la categoría y corregir rangos inválidos. Revisión local a 320, 390, 654 y 1280 px con búsqueda simulada, sin transacciones. Pasaron 206 pruebas, typecheck y lint después de restaurar la conexión original. Publicación aplazada hasta recuperar las ofertas del Mac.

## 12 diciembre 2026 · Lectura de tarjetas web

Se muestran hasta tres líneas de título, con precios alineados en cada fila. Probado con nombres cortos y largos en una vista local temporal. A 390 px se lee el modelo AM8 completo. Retirada la vista de prueba, pasaron 202 pruebas, typecheck y lint. Pendiente de integración con la base de publicación de noviembre.

## 12 diciembre 2026 · Navegación móvil en fichas

La ficha compacta la cabecera móvil, abre el buscador bajo demanda y permite regresar al listado. La aplicación conserva en memoria la última ruta de exploración y solo usa el historial si la entrada anterior coincide. Prueba local con datos simulados a 320, 390 y 654 px, búsqueda con Escape, regreso con filtros y página, y restauración del desplazamiento en el navegador integrado. Pasaron 202 pruebas, lint y typecheck con el servidor real restaurado. Sin despliegue. Wrangler sin sesión en este equipo.

## 12 diciembre 2026 · Cabecera del catálogo web

Cambio en fuente sin desplegar. La categoría se quita desde la flecha del título y la disponibilidad se filtra desde la cabecera. En móvil se alinearon filtros y orden. El reintento conserva la ruta de tienda. Pasaron 201 pruebas de storefront, typecheck y lint con Node 24. Vista local del componente con datos de prueba a 320, 390, 654 y 1220 px. Falta integrar con el parche de ofertas por variante de la publicación del 30 de noviembre y verificar el conjunto antes del despliegue.

## 30 noviembre 2026 · Disponibles primero en Inicio

Inicio prioriza los productos comprables con disponibilidad inmediata antes de paginar toda la portada. Conserva la semilla y las ventanas originales de popularidad como orden de referencia para ambos grupos. Encargos, preventas y otros estados conservan su acceso.

Publicado en Cloudflare Free como Worker `ec396654-2737-4d04-acb4-6607011f4722` al 100 %. Fuente del ajuste `5228699`. El artefacto aislado conserva la base activa de ofertas por variante de `ae366a8f-b286-4712-8331-b907351109dd`. Se repuso el patch revisado cuya SHA-256 es `c406df5458b0992d684371f25d8a83e445dabc7f2ecde5fb01988d891629b286` y se verificaron sus 17 blobs. Ese Worker previo queda disponible para reversión.

En producción, con Chrome 1440 px y WebKit 390 px como visitantes, se recorrieron 110 tarjetas: las primeras 12 fueron disponibles y la segunda tanda mostró la disponible número 13 antes de todos los encargos. La revisión independiente corroboró la prioridad con el catálogo y confirmó los tres precios por variante del cargador UGREEN. En un catálogo local aislado de 69 productos, ambos navegadores mostraron todos los encargos cuando hubo cero disponibles. También se probó el caso mixto con stock después de la ventana 60. Pasaron typecheck, lint, 200 pruebas de storefront sobre la base de release y las verificaciones de compilación. Evidencia en `~/Downloads/MAYAMI-inicio-disponibles-20261130`.

## 18 noviembre 2026 · Información de la ficha publicada

La ficha web agrupa título y tienda, presenta el precio con su equivalencia y coloca el calendario de cuotas junto al precio cuando hay una oferta. El despacho tiene su propio bloque de estimación. El enlace y el sello de la tienda, el acordeón, la galería y las acciones de compra conservan sus funciones.

La comparación WebKit a 390 px usa la Logitech C920 y el cargador UGREEN Nexode Air de 65 W. La captura de la C920 corresponde al momento en que figuraba bajo MAYAMI. Se comprobó la PWA instalada en iPhone 18 Pro simulado a 402 px y se repitieron comprobaciones de WebKit a 320/390 px y Chrome a 1440 px. En una vista local con oferta simulada se comprobó el calendario y el recálculo para una y dos unidades. Pasaron 197 pruebas del storefront, typecheck y lint. Capturas en `~/Downloads/MAYAMI-ficha-informacion-20261118`.

Oliver autorizó publicar la fuente `bc321ab`. Cloudflare Free sirve la versión `10f0b3f9-5252-45f7-9b71-2223f251b365` al 100 %. La versión anterior para reversión es `9e8d5664-6be9-40d9-8e5d-78e5d71913fb`.

En producción, Chrome y WebKit móvil comprobaron la tablet YQ10S MAX y el cargador UGREEN Nexode Air de 65 W. Se verificaron el enlace a MAYAMI, el sello, los precios, el bloque con el plazo de despacho, la selección de foto y la apertura y el cierre del acordeón. Chrome de escritorio comprobó también las anclas de Calificaciones y Preguntas. La ficha FIFINE AM8 mostró 5–10 días por encargo frente a los 0–1 días de la tablet y el cargador. En la PWA oficial instalada en un iPhone simulado se abrieron la ficha UGREEN y su galería. Evidencia en `~/Downloads/MAYAMI-ficha-informacion-20261118/publicada`.

## 18 noviembre 2026 · Cabeceras de carrito y tienda publicadas

El storefront muestra «Carrito (N)» en una sola línea. El conteo de invitado y comprador suma unidades y la primera línea de producto empieza unos 49 px antes en Chrome y WebKit móvil. En la portada de tienda, el engranaje comparte la fila del nombre y mantiene el destino y permisos de «Administrar tienda». El área táctil ocupa 44 × 44 px CSS. Seguir y Compartir conservan sus acciones.

Se comprobaron Chrome móvil a 412 px, WebKit móvil a 390 px y el nombre largo a 320 px en ambos. Ocho recorridos de roles y carrito pasaron en Chrome y WebKit, junto con 197 pruebas del storefront, typecheck y lint. La PWA instalada en un iPhone 18 Pro simulado comprobó el carrito de invitado y el engranaje con una cuenta autorizada local. Capturas en `~/Downloads/MAYAMI-cabeceras-20261118`.

Oliver autorizó desplegar la candidata. Cloudflare Free sirve la versión `9e8d5664-6be9-40d9-8e5d-78e5d71913fb` al 100 % desde la fuente `a906469`. La versión anterior para reversión es `e83c2367-17d2-4ca0-a7ae-3ee0f0df3586`.

En la PWA oficial instalada en iPhone 18 Pro simulado, el carrito mostró «Carrito (1)» con una tablet del catálogo y volvió al estado vacío al quitarla. Como visitante en la tienda pública se comprobó el sello y el acceso a Seguir tienda, con el engranaje oculto. En Chrome con la sesión real de Oliver, el engranaje reabrió el editor de MAYAMI y se verificó el retorno a la tienda pública. En Chrome y WebKit móvil pasó el cambio de una a dos unidades y el regreso a una. También se comprobó el enlace canónico al compartir como visitante. Evidencia de producción en `~/Downloads/MAYAMI-cabeceras-20261118/publicada`.

## 18 noviembre 2026 · Tienda y panel bajo MAYAMI

La tienda oficial está publicada en https://mayami.app/tienda/mayami. Se identificó la tienda por su UUID estable. Marketplace conserva el slug interno `kora`, el historial, propietarios y membresías. Las rutas `/tienda/kora` y `/tienda/cora` y las búsquedas anteriores por esa tienda devuelven 308 y conservan filtros, orden y pestaña. Se verificaron el destino canónico, metadatos, compartir y dos tiendas independientes. La migración `20261118213559` reserva los alias de MAYAMI frente a futuras colisiones.

El panel de vendedores y administración de plataforma se sirve en https://panel.mayami.app desde la misma fuente que el panel de Expo. La exportación conserva moderación y edición ya disponibles en Expo. El dominio de Expo sigue operativo para enlaces y sesiones anteriores. El nuevo origen solicita su propio inicio de sesión y conserva la ruta y tienda al autenticar. No hacen falta cambios de callback ni cookies de dominio compartido. Los permisos se resuelven en Marketplace con las membresías, RLS y funciones existentes. El perfil de la tienda enlaza a su página pública.

En producción se verificaron la cuenta de Oliver en el storefront (propietario y superadmin), la navegación a la tienda, el estado de seguimiento, los dos enlaces de administración y la protección del editor para invitados. En Chrome y WebKit se verificaron las rutas públicas y el recorrido de invitado hasta el acceso al checkout. En el stack local se comprobaron comprador, dueño, administrador, acceso entre tiendas, expiración de sesión y cambio de cuenta, además de checkout y seguimiento. Pasaron typecheck y lint del monorepo, 195 pruebas de core, 197 del storefront, 77 del panel, 11 de moderación/edición conservadas, 6 recorridos de roles del storefront, 11 pruebas de checkout/seguimiento en PostgreSQL y 12 de API extremo a extremo.

Oliver confirmó su ingreso al editor de MAYAMI. En su sesión de producción en Chrome se observaron «Resumen de hoy» en la administración global y «Perfil de la tienda» en el editor de la tienda oficial. Se abrió el destino de «Ver tienda pública» en otra pestaña y se comprobó que muestra MAYAMI en https://mayami.app/tienda/mayami.

| Publicación | Fuente | Identificador |
|---|---|---|
| Storefront, Cloudflare Free | `37f1831` | `e83c2367-17d2-4ca0-a7ae-3ee0f0df3586` |
| Panel, Cloudflare Free | `4e74b4f` | `3f6aaf0b-a97e-42a2-b104-fe887b1e58d4` |
| Android, canal preview | `159b176`, sobre el runtime instalado | Grupo `d2eb892b-9dfd-4783-8c68-083e325fbaef`, actualización `01a1f0a3-3e14-7488-a4ba-6932a0790c9b` |

La PWA instalada de producción en un iPhone 18 Pro simulado (iOS 27) abrió la tienda desde el vendedor de la ficha, mostró el enlace canónico al compartir y llevó al invitado a Cuenta al pulsar Seguir. Safari mostró un fallo transitorio de portada recuperado con «Volver a intentar». Durante la ventana de observación de 17:41 a 17:53 de Caracas, Cloudflare registró 407 ejecuciones correctas, seis desconexiones de cliente y cero errores del Worker. No se identificó la causa de esa respuesta puntual.

La APK firmada instalada en el emulador Android 16 confirmó en Diagnóstico el identificador de actualización publicado, el runtime previsto y el canal preview. La APK abrió los tres slugs en el perfil oficial, compartió el vínculo nuevo y solicitó sesión al invitado que abrió directamente el editor. Su fuente exacta está fijada en el checkpoint local `refs/checkpoints/android-preview-store-admin-20261118`.

En Expo Go sobre iOS simulado, una cuenta propietaria de prueba abrió el editor del perfil correcto desde su tienda y el invitado tuvo que autenticarse. No se publicó un binario iOS.

Para reversión del storefront se conserva la versión `36bdc578-422e-4d0f-a04e-4b343a376ba9`. El respaldo del panel está en https://kora-panel.expo.app y el grupo Android preview anterior es `75c0f3b7-9e41-4246-b458-a73654c1f580`. Las instrucciones del panel se encuentran en [Entorno](ENTORNO.md).

## 18 noviembre 2026 · Cabecera de tienda publicada

Publicada en mayami.app con el Worker Free `36bdc578-422e-4d0f-a04e-4b343a376ba9`, fuente `644c39b`. La portada de borde a borde queda unida a la navegación superior, con el logo a la izquierda, título y lema agrupados y check junto al final del nombre. Las vistas Productos y Sobre la tienda conservan sus enlaces y filtros.

Se verificó en producción con WebKit móvil y Chrome de escritorio a 320, 390 y 1440 px en claro y oscuro. Medidas de ancho completo y hueco superior de 0 px. Pasaron el sello por teclado, compartir y copiar, el retorno de Seguir tienda para invitados y las pestañas con filtros. El seguimiento autenticado se había comprobado con dos cuentas aisladas en local. Pasaron 196 pruebas web y la compilación para Cloudflare. Capturas públicas en `~/Downloads/MAYAMI-cabecera-tienda-20261118/publicada`. Entrega cerrada.

## 18 noviembre 2026 · Siete ajustes de la web y PWA

Publicado en mayami.app con Worker Free `c80ecaba-85e3-4fad-ae56-5f33318941f8`, fuente `64e0d5a`. Resumen del carrito con acción y ayudas separadas, galería táctil 1:1 con paginación según fotos reales, sello más pequeño y próximo al nombre, categorías compactas, encabezados de categoría en una fila y franjas intercaladas de borde a borde con ancho de lectura. El enfoque vuelve a intentar una foto fallida al seleccionarla de nuevo. El icono de instalación tiene respaldo en `/apple-touch-icon.png` y el inicio usa MAYAMI como título.

Una reproducción del HTML histórico en el simulador iPhone 18 Pro con iOS 27 produjo el monograma y el título largo. Instalar desde la publicación HTTPS final propuso MAYAMI, mostró el logo oficial y abrió como aplicación. Se confirmaron los recursos y metadatos publicados. Falta contrastar una instalación nueva en iPhone físico.

Pasaron 196 pruebas web, 190 de core, tipos, lint y compilación del Worker. Producción verificada con ocho pruebas responsive, ocho combinaciones de galería en pantallas bajas y cuatro configuraciones de carrito, categorías, sellos y franjas. La validación de carrito fue de invitado hasta el acceso con retorno a checkout. Capturas y comparación en `~/Downloads/MAYAMI-siete-ajustes-20261118/Revision.html`. Ajustes web cerrados.

## 18 noviembre 2026 · Campaña de tablet e identidad de tienda

Publicado en mayami.app con el Worker Free `348cb1a9-55fa-4464-ae7b-bee6a1002348`, fuente `f29874a`. El primer banner abre la ficha YQ10S MAX y anuncia accesorios comprobados en la ficha. Las categorías muestran fotos amplias con títulos alineados. Los perfiles tienen portada, logo, lema, despacho, acciones de seguir y compartir y pestañas de Productos y Sobre la tienda. La identidad reutilizable muestra el sello oficial dorado junto a MAYAMI y explica su significado. Las tiendas independientes conservan sus nombres. Los niveles verificado y asociado siguen reservados para cuando haya datos de administración que los respalden.

La migración `20261118144000_store_follows` está registrada en Marketplace. Se comprobaron cuatro políticas, acceso del comprador limitado a su cuenta, rechazo de lectura anónima y los disparadores de escritura y limpieza de cierre. Chrome y WebKit verificaron seguir, recargar, ver otra cuenta y dejar de seguir con dos cuentas de prueba en un clon aislado. Producción no recibió cuentas o filas de prueba.

Pasaron 195 pruebas web, 190 de core, dos pruebas SQL de seguimiento, tipos y lint de la tienda y compilación de Cloudflare. Se verificaron ocho casos responsive y seis combinaciones de anchura y tema en producción, incluidos compartir, apertura del sello y navegación de tienda. Safari del simulador iPhone 18 Pro revisó inicio y perfil antes de publicar. Capturas en `~/Downloads/MAYAMI-tienda-y-portada-20261118`. Entrega web cerrada; verificación física de iPhone queda pendiente.

## 18 noviembre 2026 · PWA, catálogo y perfiles de tiendas

Publicado en mayami.app con el Worker Free `fcc0abca-dc90-40e6-a6a3-1dafd5560c4f`, fuente `bc3e189`. Los enlaces de Compartir identifican el producto de forma inequívoca y conservan la variante cuando hay más de una. La ficha anterior sigue disponible. Metadatos de título, descripción e imagen de cada variante verificados con los agentes de usuario de WhatsApp y Twitter. Galería 1:1 con imagen completa, portada de la tablet YQ10S MAX con destino verificado y cabecera opaca durante el desplazamiento en Safari y PWA de iOS 27 simulada.

La cuadrícula reserva dos líneas para el título. Se ajustaron la separación de las secciones y la etiqueta del destacado. Los precios de catálogo muestran Bs. con la tasa vigente de `rate_status` y USD debajo. Si la tasa falta, se muestra USD. La cotización del pago conserva sus reglas. El perfil lee la foto de portada, el logo y las políticas de la tienda pública. MAYAMI muestra el sello oficial dorado por `kind=platform`, con explicación al tocarlo. Las tiendas independientes mantienen sus nombres y sus niveles vigentes. No se añadieron campos de verificación ni funciones de seguimiento.

Pasaron 195 pruebas de la tienda y 190 de core, tipos y lint de tienda y compilación para Cloudflare. Ocho pruebas de navegador pasaron contra producción. Se verificaron enlaces legados y cortos, retornos de cuenta, previews para rastreadores, portada de tablet en cuatro tamaños, perfiles de tres tiendas, filtros y precios. Safari y PWA instalados se comprobaron también en el simulador iPhone 18 Pro con iOS 27. Comparaciones en `~/Downloads/MAYAMI-PWA-20261118/Revision-PWA-y-tiendas.html`. Entrega cerrada. Queda fuera de esta prueba el iPhone físico y el envío real en WhatsApp.

## 17 noviembre 2026 · Galería primero en la ficha móvil

Publicado en mayami.app, Worker Free `c5660bfd-972a-4a07-bb4a-020e3d479f1d`, fuente `e90ae15`. En móvil la galería aparece primero y el título único queda debajo, sin ruta «Catálogo / categoría». En 320 × 700 la foto conserva su proporción y el título de UGREEN queda a 23 px de la barra de compra. Pasaron 194 pruebas de la tienda, lint y las dos pruebas de composición en el sitio oficial. Chrome y WebKit verificaron la galería, Compartir y los accesos a Calificaciones y Preguntas. La revisión de escritorio confirmó las dos columnas y la ruta visible. Capturas en `~/Downloads/MAYAMI-ficha-movil-20261117/publicado`. Corrección cerrada.

## 17 noviembre 2026 · Pulido visual de la tienda web

Publicado y comprobado en mayami.app, Worker Free `2a3bf66a-9faa-4427-8c2c-be8595f7295c`, fuente `a5c3d6f`. La cabecera de navegación móvil pasa de 120 a 64 px. En la ficha de NEEWER de 390 px el título pasa de y=668 a y=229 y la foto queda centrada en escritorio. En la búsqueda vacía se edita la consulta antes de salir al catálogo. En móvil y tableta, filtros y orden miden 44 px y sus centros coinciden. La recuperación y el registro conservan la cabecera compacta. En seis cargas públicas, el correo mantuvo su posición cuando se habilitó Google. Los accesos de visitante a pedidos, direcciones y checkout identifican la cuenta y preservan la ruta de retorno.

Tipos y lint globales, 194 pruebas de la tienda y 190 compartidas aprobados. Siete pruebas de navegador pasaron sobre la versión pública final. También se comprobaron anclas, compartir, miniaturas y selección de color en dos productos, con revisión independiente de capturas en claro y oscuro. El informe con ocho comparaciones está en `~/Downloads/MAYAMI-pulido-web-20261117/Revision-visual.html`. Trabajo en curso de esta entrega: cerrado. Próxima acción de validación adicional: contrastar el recorrido con Safari en un iPhone físico. También se comprobó en WebKit con un perfil táctil de iPhone 13: abrir y cerrar filtros, ver la ficha y compartir, y abrir el registro con el botón real de Google disponible.

## 17 noviembre 2026 · Publicación de ficha y cierre de preguntas/calificaciones

La mejora UI/UX ya está publicada en mayami.app y www.mayami.app: Worker `5385cbd7-94fc-4f08-b777-18e8b1a07a9a`, fuente original `b9e3051`, árbol `99026f4490a6a9ab00aa6824e4b127e002883099`. La rama remota se sincronizó mediante el conector GitHub en `f636646`; árbol idéntico y commits originales conservados en `refs/checkpoints/ui-ux-original-20261117`, sin reescritura remota. La verificación pública aprobó 23 recorridos/comprobaciones y cuatro vistas NEEWER, claro y oscuro.

Cierre: Compartir/Favoritos alineados, calificaciones verificadas y preguntas con respuesta/moderación en la ficha publicados en Worker `94d92e43-2031-46fb-988c-24d930622362` (fuente `cedeaea`). La migración `20261117185142` está aplicada en Marketplace. Cuatro vistas públicas 390/1440, claro/oscuro: botones 44 × 44 px con centros idénticos, secciones y retorno de acceso correctos, sin errores de aplicación. No se cargaron fixtures remotos ni se activaron servicios de pago. Trabajo en curso: ninguno de esta publicación. El siguiente encargo puede abordar los pendientes de APK/panel y la paridad del clon local de pruebas; no son funciones pendientes de esta ficha. [Detalle y pruebas](FICHA_SOCIAL_WEB_2026-11-17.md).

## 17 noviembre 2026 · Sistema UI/UX integrado y verificado localmente

La entrega de mejora global está integrada en `/Users/brandeastudio/marketplace`. Ficha web con panel continuo y una barra inferior móvil, contratos comunes de precio, disponibilidad, condición, variante y cantidad, carrito con lectura vigente y recuperación, ayuda de compra y agrupación legal. Los consumidores de web, app y panel aplican la representación común. La fuente web publicada se concilió con las cuotas y autenticación más recientes de la rama.

Verificación aprobada de tipos y lint globales, 190 pruebas core, 110 API, 180 web, 67 panel, 30 de cuotas y retorno, compilación web y export Expo web. Los recorridos incluyen 15 regresiones públicas, 21 casos de app, filtros con y sin JavaScript, compradores privados locales y estados de pago existentes. Capturas y cobertura detallada en [Adopción UI/UX](ADOPCION_UI_UX_2026-11-17.md).

Trabajo local de implementación cerrado. Próxima acción concreta, revisar la candidata en `http://127.0.0.1:3287/p/ugreen-hitune-s3` y su evidencia en Descargas. La validación en APK física, lector de pantalla y zoom del navegador queda pendiente. La publicación y sincronización remota corresponden a un encargo posterior. El estado del sitio oficial está registrado a continuación.

## 17 noviembre 2026 · Catálogo web publicado

La tienda oficial ya muestra los resultados junto al panel de filtros. El recuento y el orden comparten una fila, las subcategorías están agrupadas por departamento y el móvil conserva filtros y ordenación sin JavaScript. Worker `fc116898-bf5f-4581-b0c0-ca5e16005254` al 100 %. Marketplace aplicó la migración `20261117031000`. La búsqueda pública devolvió los 41 productos en dos páginas sin duplicados, en ambos órdenes. Los 41 precios coincidieron con la variante visible.

## 17 noviembre 2026 · Ingreso y registro de compradores

Rediseño publicado en mayami.app y en la APK existente. El dominio sirve las dos pantallas y ambas abren el acceso oficial de Google. La APK firmada descargó la actualización del canal preview y mostró el diseño nuevo en Android 16 emulado. La verificación de Google en el Samsung físico sigue pendiente. [Versiones y pruebas](ACCESO_GOOGLE_PUBLICADO_2026-11-17.md).

## 17 noviembre 2026 · Acceso con Google publicado

Google está activo en Marketplace y su marca pública muestra Mayami. En la web oficial se completaron el alta con consentimiento, la persistencia al recargar y un segundo ingreso que volvió al checkout. El servidor confirmó un único usuario, identidad Google y perfil en los dos ingresos. Queda comprobar la APK en Android físico. [Versiones y resultados](ACCESO_GOOGLE_PUBLICADO_2026-11-17.md).

## UGC bloque2 local terminado; transición hospedada pendiente · 9 noviembre 2026

Fuente aislada `737839c939d8fc5a69be5027c868ae6c2da88876`, árbol `ba0cc9ef2d85e65b01d6943e3189702cee21e5a1`, sobre207c489. Implementados controles móviles de denuncia/bloqueo/reversión y consentimiento; panel con lectura staff paginada, cola y moderación separada; aislamiento por actor y saneo quirúrgico de caché/avisos. Nueva migraciónB2 SHA `754894b55a22d2cf93b1a093740f4ebfe6b8a576748eba3200a68f3a08ffb2e2`; B1 permanece intacta. No se integró código al HEAD compartido.

Pruebas finales:29grupos PG/REST,7móvil,14panel,16cliente/caché/actor,9auth y6delta SQL PASS; tipos API/móvil/panel/DB y lint pertinentes PASS. Son pruebas locales con puertos controlados donde se indica: no certifican DOM, capturas, Android físico, Auth hospedado ni aceptación de Google. Privilegios generales4/5 por diferencia preexistente favorites_merge_intent, documentada sin relajar allowlist. Procesos detenidos; vc3 intacto por hash.

Trabajo en curso: ninguno de implementación de bloque2. Próxima acción delimitada: preflight hospedado de lectura y revisión específica de preparación+snapshot; después clientes compatibles y revisión visual/nativa; activación requiere su propia verificación/aprobación. Las dos fases están materializadas y probadas sólo con fixtures locales. No aplicar toda la rama, ni activar con clientes antiguos sin consentimiento. Sin SQL hospedado, gate, build/OTA/panel/web/Play, cargos ni credenciales externas nuevas. Paquete420233bytes SHA `859bd8c8…51ccc0` enDescargas. [Fuente, entrega, pruebas, delta y límites](UGC_BLOQUE2_LOCAL_2026-11-09.md).

## UGC bloque1 implementado sólo local, desactivado · 9nov2026

Fuente aislada `207c489e198f2c78035526c3c95be5cd8f8c4ea7` sobre39ff, árbol1cf89fc9; no integra HEAD principal. Persistencia privada, consentimiento, diezRPC acotadas, denuncias idempotentes, bloqueo user/tienda reversible, moderación separada de respuesta y avisos/REST seguros preparados. Migración SHA `c94d0794…d8c97`; gatefalse preserva panel anterior. Activación sólo plantilla local, nunca aplicada hospedada.

19gruposPG/REST +4concurrencia/ACL +3contratos PASS; tipos API/móvil/admin/DB ylintmóvil PASS, advisors local results[]. Privilegioslegacy4/5: falta preexistente favorites_merge_intent enallowlist, documentada sin relajarla; UGC exacto sí pasa. Revisión focal independiente conforme. NoAuthSDK/dispositivo/caché vieja/Play. Procesos locales cerrados yvc3conservado porhash.

Trabajo en curso: ninguno de bloque1. Siguiente bloque: accionesUI yaceptación enapp/panel, lecturaoperativa/cola/moderación compatibles, caché poractor ypurga/reconciliación UGC antesactivar. No aplicar SQL/permisos hospedados sinaprobación específica, nopublicarHEADcombinado nirecompilar. Paquete completoconpatch/bundle/evidencias enDescargas. [Resultado,hashes,pruebasylímites](UGC_BLOQUE1_LOCAL_2026-11-09.md).

## UGC para Play: diagnóstico y propuesta, corrección pendiente · 9 noviembre 2026

Fuente aislada39ffbee/árbol46ec intacta. Falta denunciar reseña/respuesta/autor, bloquear/desbloquear con persistencia y aceptación UGC previa. Sí hay compra verificada y moderación admin. REST permite otra lectura pública; avisos guardan extractos; moderación actual no separa respuesta de reseña legítima. Atribución histórica sólo a tienda, sin inventar empleado.

Se cerró diagnóstico y propuesta mínima antes de ampliar, como ordena esta tanda si el alcance crece: backend/ACL/lecturas/avisos, app+aceptación/editor/cola mínimos del panel y pruebas/despliegue posterior. **No hay corrección implementada ni migración preparada/aplicada**. Tres caracterizaciones TSX offline reproducen dos huecos y recuperación existente; cinco tests de enlaces legales pasan. No acreditan autorización/aislamiento/undo SQL aún inexistentes. Revisión independiente conforme con esos límites.

Trabajo en curso: ninguno de esta tanda. Próxima acción concreta: delimitar primer bloque local de persistencia/contratos/ACL, identidad pública de respuesta y cluster nuevo fixture-only; conservar guarda de despliegue remoto. No clonar DB de procedencia mixta ni publicar HEAD combinado. Vc3 previo conserva hash eb824373…70f23, no contiene estos futuros controles y sigue sin subida desde este frente. Sin SQL remoto, navegador, build/OTA/web/Play o cargos; cuota31%restante, sin reserva20% ni resets. [Diagnóstico, evidencia y plan exacto](UGC_PLAY_DIAGNOSTICO_2026-11-09.md).

## AAB de prueba 39ff entregado y validado · 9 de noviembre de 2026

Único build `e25d3cdf-4652-462c-9cc1-16723c1739e0` FINISHED desde la fuente aislada limpia `39ffbee1e9bfbaaaba771da35bfa1479bf6044ce`, sin reconstruir ni mezclar HEAD compartido. Entrega: `/Users/brandeastudio/Downloads/Mayami-AAB-Prueba-2026-11-09/MAYAMI-0.1.0-vc3.aab`, 86.911.369 bytes, SHA256 `eb8243732509e141fb3e4211be539a702afd063bbb21dcde49872362a3570f23`. Paquete `app.mayami.marketplace`, versión 0.1.0 / vc3, target36/min24, runtime b6cc conservado.

Bundletool validate, CRC, firma de los 1546 payloads y 52 ELF64 LOAD/RELRO de 16 KB aprobados con las herramientas existentes. Empaquetado PAGE_ALIGNMENT_16K. Recibos ligan las cinco salidas al hash del AAB y exigen exit0; no se creó APK derivado. Free/coste observado0, Android3/15 y claves de upload/preview intactas. Una invocación con --freeze-credentials, sin nuevas credenciales ni exportación.

Trabajo en curso: ninguno de esta tanda; entrega revisada de forma independiente, sin bloqueantes. Próxima acción externa: validar en dispositivo real y completar correo/OTP hospedado y cuenta de revisión con la coordinación; no relanzar el build ni publicar HEAD combinado. Este AAB es de prueba, no candidato público final. Sin Play/OTA/web, Google/cuotas remotas ni usuarios. Cuota final32% restante; parada20%, sin resets/créditos. [Registro y evidencia](AAB_PRUEBA_AUTH_2026-11-09.md).

## Android: frontera de enlaces corregida en fuente aislada · 9 de noviembre de 2026

Fuente39ffbee1 sobre la exacta del AABbb3de958:4fuentes+1regresión, OTP-only para admisiónURL. Ningún enlace, callbackvacío, replay o cambioURL inicia/confirma sesión; B se conserva. SDKauto-detect apagado también enExpoWeb. Password, registro con/sin confirmación, OTPsignup/recovery y guardado explícito de contraseña conservados en9casos finales conSDK/Provider/forms reales y puertos controlados; tipos/lintPASS. No se activaGoogle/cuotas ni cambia identidad/config/firma/legal.

Tanda terminada localmente, sin nuevo binario ni publicación. El AAB anterior no contiene el arreglo y no se trata como final. La nueva fuente NO es aún candidato final: falta acreditarOTPvisible hospedado y validar en dispositivo; después decidir/autorizar el nuevoAAB desde esta fuente fijada, sin publicar HEAD combinado. Enlaces antiguos/cross-device requieren login o código nuevo; leer código en otro dispositivo y escribirlo en app se conserva. Cuota inicial36%, durante verificación35%; parada20%sin resets. [Fuente, patch, pruebas y condición de correo](ANDROID_AUTH_ENLACES_2026-11-09.md).

## Seguridad focal: tanda cerrada, arreglo local sin publicar · 8 de noviembre de 2026

Checkpoint de código2a54917 verificado. Login-CSRF corregido en4fuentes y una regresión:9casos nuevos+21focales existentes PASS, tipos API/storefront/admin y lint aprobados. Sin build ni despliegue; producción no recibe aún esta corrección. Enlaces implícitos antiguos requerirán enlace/código nuevo.

Ownership: dos casos nuevos NO ejecutados. La guarda detuvo la copia antes de crear DB/fixtures porque7cuentas no tienen procedenciafixture acreditada. Storage/REST/JWT no iniciados; PG propio quedó apagado. Escaneo limitado:0secretos confirmados,1388objetos históricos faltantes y sin scannerCI; no se declara repo libre de secretos. Trabajo activo: ninguno. No repetir pruebas ni reabrir infraestructura en esta tanda. Otra decisión deberá delimitar publicación aislada del arreglo, fuente limpia para los2ensayos y scanner/historial/CI. Última cuota36%restante, parada20%sin resets. [Cierre y límites](SEGURIDAD_FOCAL_2026-11-08.md).

## Tecnología web publicada: foto vigente sin cuadro · 8 de noviembre de 2026

Publicación única completada desde la fuente aislada 064f4729 / árbol cef8efa7 sobre db41707, exactamente seis archivos. Se reconcilió sólo guard exacto, test y procedencia a da3eea0c…; máscara reutilizada y JPEG original conservado. No se modificaron categorías ni catálogo, Audio, textos, dimensiones, Google, cuotas o Android.

Tres focales, tipos/lint, un build Cloudflare y gates aprobados. Artefacto y 2294 entradas verificados antes/después. Versión f6c9dfde al 100%, deployment 43e54f0e, BUILD_ID público oRxefyBw9hH3OMgOr-mio. Cuatro vistas públicas 390/440 px claro/oscuro: máscara aplicada, cuadro eliminado, src/hrefs/geometría/CSS conservados y cero errores inesperados. Revisión visual independiente favorable; Audio coincide por píxel a390 y tiene delta máximo1/255 sólo en su foto a440, sin afirmar igualdad exacta completa. Runtime/bindings conservados, sin cargos nuevos.

Trabajo en curso: ninguno en esta tanda. Próxima acción: no iniciar otro bloque; Google/cuotas/Play conservan sus pendientes separados. No se probó Android físico ni se publicó APK/AAB/OTA. Última lectura de cuota: 60% usado /40% restante; umbral de parada20%, sin resets. [Publicación, hashes y evidencia](TECNOLOGIA_WEB_ACTUAL_PUBLICACION_2026-11-08.md).

## Google integrado en fuente aislada; publicado sigue apagado · 8 de noviembre de 2026

Fuente 884611780a1a3207aca9c3f3d8703b0324f65718 sobre da803460: runtime/SDK, AuthProvider móvil/proveedor web, controles y callbacks conectados. Identidad Android/config, legales y 17 archivos de cuotas conservados. 97 focales, tipos API/móvil/web y lint aprobados; cinco grupos React/SDK/HTTP local, 29 requests loopback, proveedor móvil real y guest merge por actor. Revisión visual independiente favorable en claro/oscuro. No OAuth real, Keystore o Android físico.

Trabajo en curso: ninguno de integración local. La coordinación verificó Google Disabled/IDs vacío y redirects HTTPS a las 12:12; no repetir acceso ni pedir reconexión. Próxima acción delimitada: identificar cliente OAuth Web existente, resolver política de identidad y patrón nativo kora/nonce, revisar el delta remoto y pedir autorización específica de configuración/prueba real. Gate normal false, sin activar/publicar, cuotas remotas, pedidos de prueba, Firebase, APK/AAB/OTA o cargos. Patch/bundle recuperables; no desplegar HEAD compartido ni todo el storefront viejo. [Implementación, evidencia y decisiones](GOOGLE_INTEGRADO_LOCAL_2026-11-08.md).

## Cuotas: preflight hospedado revisado; activación aún pendiente · 8 de noviembre de 2026

La coordinación resolvió el acceso y ejecutó exactamente una vez PRECHECK_READONLY.sql a las 12:03 de Venezuela, en Marketplace/mimnotafmfasvwrclxan, main Production. Recibo SHA256 a9d7f838…49739 verificado; root revisó 171/171 metadatos y dos especialistas contrastaron permisos/cierre sin nuevas consultas. Versión de cuotas y helper ausentes, cuerpos/atributos/ACL y términos exactos. Ambas migraciones de cierre figuran una vez; require_user y los 17 ámbitos inspeccionados conservan sus guardas. Los timeouts previos ya no bloquean este frente.

Trabajo en curso: ninguno de preflight o integración local. Activación sin ejecutar por alcance. Próxima acción delimitada: materializar/revisar el batch transaccional para aplicar una vez la migración exacta SHA5f929adb…d653, con guardas atómicas, preservación de ACL/cierre/plan/historial, registro estándar y confirmación READ ONLY independiente después del COMMIT. No repetir el preflight completo, pedir reconexión ni aplicar ahora.

Limitación: las dos definition capturadas no conservan bytes de los MD5 del servidor; no usarlas como DDL o rollback. La excepción amplía mínimo y flujos de carritos íntegros válidos reservables/por encargo, incluso seller_shipping, sin nuevo permiso API. La fuente da803460 y sus 30 focales/tipos/lint siguen válidos; no hubo nuevas pruebas de producto, build, OTA, publicación, pago o cargo. [Resultado, evidencia y acción exacta](PREFLIGHT_CUOTAS_HOSPEDADO_2026-11-08.md).

## Cuotas integradas en production local; preflight remoto pendiente · 8 de noviembre de 2026

Fuente aislada da803460 sobre bb3de958, árbol 8d6307c1: 17 archivos exactos de 1e8938ad, 9 de identidad/legal intactos y 3 archivos nuevos de pruebas. Tres pagos totales, primero hoy; importes, intervalos, recargos, historial y controles del servidor conservados. Pasaron 30 checks focales, tipos móvil/web y lint; revisión independiente favorable. Evidencia previa de 299 casos reutilizada y 20 hashes verificados, sin repetir matriz ni sumarlos como casos nuevos. Tres casos nuevos también pasan en la rama compartida.

Trabajo en curso: ninguno local de este bloque. El preflight de Marketplace no se ejecutó: Chrome agotó el tiempo también tras reconexión; la coordinación cerró los intentos de navegador. No se infiere un nuevo rechazo de permisos. Consulta de lectura exacta, expectativas y guardas preparadas; estado remoto desconocido. Próxima acción: verificar cuenta/proyecto oficial y ejecutar PRECHECK_READONLY.sql una vez cuando vuelva el controlador; comparar de forma independiente antes de cualquier activación posterior. No reintentar credenciales, alterar guardas ni aplicar SQL en este bloque.

Sin publicación, build, OTA, dispositivo o nuevo render. El AAB entregado permanece igual. No publicar todo el storefront desde esta base Android anterior a los últimos legales web, ni sobrescribir cierre de cuenta desde cuotas antiguas. Callbacks de correo, Google y otros frentes siguen separados; la secuencia de cuotas de esta entrada sustituye el próximo bloque propuesto en entradas anteriores. [Fuente, pruebas, recuperación y riesgos](CUOTAS_PRODUCTION_INTEGRADAS_2026-11-08.md).

## AAB de validación entregado y camino OTA local separado · 8 de noviembre de 2026

Primer AAB 44d FINISHED desde bb3de958, copia en Descargas: app.mayami.marketplace, 0.1.0 / vc2, target 36, 86.912.363 bytes, SHA256 cff66915…0d197d. Clave exclusiva b0d025… en EAS; preview intacto. Firma de 1546 payloads, CRC, estructura y 52 ELF64 con condiciones estáticas de 16 KB aprobados. Alertas RELRO iniciales eran falsos positivos del lector; corrección y revisión independiente, sin tocar AAB. Dispositivo de 16 KB y ZIP de APK derivado no ejecutados. Free/coste 0, Android 2/15. Una clave y un build, sin Play/OTA.

Runtime real b6ccf6e187d74e4c38c968346618a194df34d4df, canal production. Mapping actual production→production y última OTA Android APK5/eb5ed117; ninguna compatible b6cc publicada. Sí puede recibir JS/assets compatibles, no cambios nativos sin otro AAB. Añadido tools/eas/prepare-production-update.mjs: validación offline de fuente/config/fingerprint propios, rechaza mezcla preview/prod y runtime forzado. Siete tests nuevos y ejecución real PASS; legacy 5/6 con fallo preexistente de fixture no vacío, sin cambiar controles. No export OTA ni publicación nueva.

Trabajo de esta tanda terminado; no es app final. Auditoría corta: Google apagado, logo/callbacks de correo y cuotas aún locales fuera del AAB; Firebase production sin configurar ni push probado. Próximo bloque: integrar callbacks de correo por separado de Google, con pruebas focales, sin otra clave/AAB por cada cambio. No esperar a la identidad Google para ese trabajo. Después cuotas desde fuente limpia y acciones remotas delimitadas, no en esta tanda. [AAB y evidencia](PRIMER_AAB_MAYAMI_2026-11-08.md) · [Código OTA y pendientes reales](OTA_PRODUCCION_LOCAL_2026-11-08.md).

## Primer AAB en curso · clave exclusiva confirmada · 8 de noviembre de 2026

Una única ejecución oficial desde bb3de958 creó la clave de carga exclusiva de app.mayami.marketplace, ID a869aa32 y SHA256 b0d0254f…4af2a85. Metadata posterior confirma preview intacto y Free sin cambios. Build 44d230e2-fd34-4772-bf72-55c79f4ea69e, URL oficial guardada, source/package/profile/store cotejados; IN_PROGRESS a las 10:42:59 de Venezuela. versionCode 2. Ningún reintento, cambio de preview, OTA, submit o publicación.

Trabajo en curso: esperar y consultar sólo ese UUID. Próxima acción: descargar y verificar el AAB final; aún no hay binario aprobado. No generar otra clave, build o APK como atajo. Herramientas locales de manifiesto, firma y ELF preparadas sin instalar dependencias. [Seguimiento y recibos](PRIMER_AAB_MAYAMI_2026-11-08.md).

## Primer AAB autorizado · preflight gratuito aprobado · 8 de noviembre de 2026

Oliver confirmó app.mayami.marketplace, nueva clave de carga exclusiva en Expo EAS y primer AAB, límite $0. Fuente aislada bb3de958 limpia; no se usa HEAD compartido ni se cambia preview. Proyecto @marketplacebrand/marketplace/9f629f10 confirmado; sólo firma preview 86bf…df7f, sin credencial del package nuevo en la lectura. Free, 1/15 builds Android usados y 14 disponibles; coste 0, EAS_BUILD no medido. No hay archivo Firebase configurado en production según metadata; no se crean credenciales adicionales.

Trabajo en curso: creación y primer build todavía no ejecutados en este checkpoint. Próxima acción: una ejecución del flujo oficial no interactivo de build, registrar metadata/ID antes de repetir; esperar y verificar AAB final. No Play, App Signing, submit, OTA, planes de pago o cambios de permisos. Las pruebas focales y la fuente anteriores siguen válidas y no se repiten. [Autorización, preflight y operación](PRIMER_AAB_MAYAMI_2026-11-08.md).

## Android producción · fuente aislada preparada; identidad y firma pendientes · 8 de noviembre de 2026

Fuente bb3de95871419ac35afb213067d02c9e6cd02835 sobre 59e88a07, con los mismos inputs Android que la OTA de preview actual 01a1b758, publicada desde 73fc75ef. Nueve archivos: cinco fuentes móviles y el test legal de da9085c, dos configuraciones de la propuesta y una prueba focal. Prepara AAB para production; app.mayami.marketplace sigue siendo una propuesta local sin reserva confirmada. Conserva scheme kora, retornos de pagos, permisos, seguridad, recursos y proyecto. No integra Google, cuotas, backend o editor ni modifica las fuentes activas de preview.

Pasaron tres pruebas Node de configuración Expo real, cinco Vitest de enlaces, tipos, lint y revisión independiente. La configuración resuelta sólo difiere en identidad, dominio y soporte. El fingerprint local de preview antes y después es ccbac2f55b3a72ea6cf04871d415813c4ff6690e, con 66 fuentes idénticas y sin incluir el archivo Firebase. No acredita el runtime literal del APK instalado. Patch, bundle y recibos conservados; patch y validación incluidos en la documentación compartida.

La consulta oficial de metadata de EAS sólo mostró com.example.kora.preview en el proyecto 9f629f10 y su firma conocida 86bf…df7f. No demuestra ausencia de producción en Play u otras cuentas. La coordinación comprobó después la cuenta personal MAYAMI en Play: identidad en revisión, Android físico obligatorio y teléfono pendiente tras la identidad. «Crear app» está deshabilitado hasta completar las verificaciones; no se muestran package o certificados en esa cuenta. No se repitió la inspección ni se infiere ausencia en otras cuentas. Implementación terminada. Próxima acción: completar esas verificaciones; después confirmar el package y autorizar el uso de una upload key existente exacta o la creación de una exclusiva de producción bajo custodia de EAS, organización marketplacebrand, proyecto marketplace. Después se autoriza el primer AAB por separado. Sin build, firma, OTA, submit o cargos en esta tanda. El correo soporte pertenece a otra investigación. [Fuente, diff y decisión concreta](propuestas/android-production/SOURCE_PREPARADA_2026-11-08.md).

## Privacidad pública · publicación mínima verificada · 8 de noviembre de 2026

Publicado sólo artefacto db41707/9916 con autorización ampliada: tarSHA f838936a…f9c3/manifiesto7a0c46fe…ebca5 revalidados antes/después, sin rebuild/HEAD compartido. Worker3fa586f2-cf50-4ec1-a288-9171ae216591100%, deployment5a856939-a21d-4103-9e4e-ceb56f0b9f10, BUILD_ID gXzoqz9BVz7a2MPxDrfwZ. Runtime/bindings idénticos; sin cargos, credenciales/permisos o servicios nuevos.

TresURL públicas eliminación/privacidad/contacto200SSR; footer→eliminación→privacidad y correo visible comprobados sinlogin en390px, sin errores/overflow ni correo enviado. Revisión independiente favorable. CincoNode/tipos/lint/build/gates y cuatrocapturaslocales previos; seispruebasprivacidad en rama compartidaPASS. Sólo storefront legal/enlaces; diseño/compra/catalogo y móvil/panel/backend/Google/cuotas/editor intactos.

Trabajo en curso: ninguno de publicación. Próxima acción: acreditar recepción/gestión manual real de soporte@mayami.app; DNS actual/regla6nov no prueban entrega/atención hoy. No activar envíos de prueba, retención/Cron o permisos para cerrar esta tanda.90d no automatizados/no máximo garantizado; no JWT literal/Play aceptado. No repetir despliegue o cierre de cuenta. [Resultado y evidencia](PRIVACIDAD_PUBLICA_PUBLICADA_2026-11-08.md).

## Privacidad pública · candidato aislado terminado, publicación pendiente · 8 de noviembre de 2026

GET público confirma /eliminar-cuenta404; privacidad/contacto200 y Worker d8756e3b/BUILD_ID ZFY1G0Dw-qyRFOIV0IH7N sin cambios. Candidato limpio db41707 sobre fuente publicada9916d3e: cinco archivos, páginaSSR/enlaces/copy preciso sin rediseño o cambios de catálogo/compra.90d explícitamente sin purga automática ni máximo garantizado; logs/backups y JWT hospedado no acreditados. Fecha global6nov conservada; privacidad/eliminación/contacto8nov.

Cinco Node, tipos/lint, un build Cloudflare, tres gates, tres GETSSR locales y cuatro vistas claro/oscuro390/1280 con footer PASS. Paquete extraído pasa gates; tarSHA f838936a8838d40cbb8b41c1cd4ffd3adce2450dd24fd7db2c0a9205aadef9c3, BUILD_ID gXzoqz9BVz7a2MPxDrfwZ. Revisión independiente favorable. Código y diff exacto conservados; bundle recupera db417 sobre9916. Compatibilidad de pruebas compartidas conserva el acuse móvil.

Trabajo en curso: ninguno de implementación. Próxima acción: confirmar recepción/gestión externa real de soporte@mayami.app y autorizar publicación del artefacto aislado; **no desplegar HEAD compartido**. DNS actual y regla histórica6nov no prueban entrega al buzón hoy; no se envió correo de prueba. Sin deployment, cambios de servicio/permisos, Cron, Android, Google, cuotas, editor ni nuevo cierre. No declarar Play listo. [Artefacto, diff, pruebas y ruta de publicación](PRIVACIDAD_PUBLICA_CANDIDATO_2026-11-08.md).

## Cuenta de prueba · cierre hospedado verificado · 8 de noviembre de 2026

Oliver confirmó la solicitud desde la APK. UID/alias/alta exactos y única solicitud cotejados por lectura oficial, sin roles, tiendas, pedidos, pagos o vínculos comerciales. Un envío por el panel publicado: solicitud completed/completed y job closed/completed, data_cleaned=true, attempts=1, sin error/lease; terminó a01:56:03 de Venezuela. Auth soft-deleted con credenciales/metadata/sesiones retiradas, una identidad vacía legítima, diez ámbitos diarios vacíos, perfil minimizado y Storage relacionado0.

La revisión independiente confirma los recibos. No se sembraron archivos/datos para probar su borrado, no se verificaron bytes físicos por una lectura independiente ni una purga global de logs/backups. Recibo elegible para caducidad90d; ejecutor automático no activado. Ninguna operación se dirigió a otro UID.

Trabajo en curso: observar la sesión anterior desde la APK en manos de Oliver; respuesta solicitada, todavía sin evidencia de rechazo literal de JWT. No repetir el cierre ni crear/restablecer una cuenta para probarlo. Próxima acción: registrar sólo esa observación si llega. Android quedó pausado en7325bcc con plantillas desconectadas; no build/firma/publicación. Panel, backend, planes y permisos intactos. [Resultado y límites](CIERRE_CUENTA_PRUEBA_2026-11-08.md).

## Android producción · propuesta aislada validada · 8 de noviembre de 2026

Preparadas plantillas Android/AAB desconectadas desde59e88a07: nombre/dominio/soporte Mayami, perfil store/app-bundle, anon de Marketplace y panel oficial. ApplicationId propuesto `app.mayami.marketplace`, sin decisión ni reserva acreditada; el perfil mantiene un placeholder y la configuración bloquea identidad ausente/provisional, preview, iOS y plataforma no explícita. Se conserva `kora` por el retorno de pagos.

Cuatro pruebas de resolución Expo, tipos estrictos, esquema EAS24.12.1 y revisión independiente aprobados. Huella local preview antes/después idéntica `ccbac2f55b3a72ea6cf04871d415813c4ff6690e`, sin Firebase: no se atribuye al APK instalado. Archivos activos apps/mobile/config/packages y requests intactos. Editar eas.json global, incluso sólo production, alteraría la huella; no integrar allí estas plantillas.

Trabajo en curso: ninguno en este bloque. Próxima acción: confirmar applicationId existente o propuesto; después autorizar firma/build y activar las plantillas sólo en una fuente limpia Android dedicada. Falta AAB final y verificar API36+/16KB/ELF/ZIP sobre ese binario; App Links devuelve404 y requiere identidad/certificado reales. No build, firma, Play, OTA, cargos, UI o backend. El panel publicado queda intacto; el estado de cierre de cuenta se documenta por separado. [Archivos, comandos y límites](propuestas/android-production/README.md).

## Panel de cierre publicado · 8 de noviembre de 2026

Publicado sólo el panel limpio `da9085c00f884f487a2ae4d35aed71a220d553a0`, build `candidate.da9085c00f88`, deployment `fzi7bsabfc`. Export previo de 245 archivos revalidado; recepción exacta en URL inmutable y alias oficial, 22 comprobaciones HTTP y revisión independiente del chunk de usuarios con `account-close`. Sesión administradora oficial conservada. Expo Marketplace permanece Free, $0/mes y estimado $0; acceso permanente del CLI aprobado por Oliver sólo para marketplacebrand/Developer.

Estado posterior del8nov: la solicitud de la cuenta de prueba se recibió y su cierre quedó verificado en un intento. No repetir publicación o cierre. La observación de acceso en la APK se sigue en la entrada más reciente y en [el resultado](CIERRE_CUENTA_PRUEBA_2026-11-08.md).

Sin publicación de storefront, APK/OTA/AAB o privacidad pública; sin editor Aroma'top, backend, hook/Cron, roles de Mayami ni planes de pago. La recepción del panel por sí sola no acredita invalidación de sesión previa o aceptación Play; la prueba posterior de cierre se documenta aparte. [Resultado y límites](PANEL_CIERRE_PUBLICADO_2026-11-08.md).

## Segunda migración de retención · instalada y commit confirmado · 7 de noviembre de 2026

20261107221337 de backend881/SHA2b013119…fd916 aplicada una vez con aprobación específica. Guardas5/5 yjobs0; batch8164…efc1 revisado yeditorSHAexacto.17funciones/ACL,3RLS,5reemplazos,2índices ytriggerAuth7 verificados antesCOMMIT yporlecturaindependiente;67controlesprevios, Authmetadata, solicitudes/auditoríavisible e historial conservados. Ambas versiones una vez; jobs/markers/holds/managedAudit0.

Trigger instalado para INSERT futuros elegibles; ejecutor instalado SIN invocar/programar. No worker, cierres, minimización histórica/purgas, eventos/cuentasprueba, hook/planes/publicaciones/cargos. No cierre real/retención periódica90d/Playready acreditados. Trabajo cerrado; siguiente alcance separado, sin repetir migraciones. [Resultado y recibos](ACTIVACION_RETENCION_CUENTA_2026-11-07.md).

## Primera migración de seguridad · aplicada y commit confirmado · 7 de noviembre de 2026

Sólo20261107213544 de backend881, SHA33930eeb…b58e, aplicada una vez con autorización humana. Supautils administrado existente resuelve Storage; sin hook configurado según procedimiento oficial de Supabase administrado, sin afirmar dump del entorno.67policies/67triggers+completion,23DEFINER yrequire_user verificados antesCOMMIT; owners/ACL/policies e historial previo conservados. Lectura independiente confirma versiónuna vez, objetos yMD5finales, jobs0/RLStrue; segunda versión y ejecutor ausentes.

No worker, hook nuevo, segunda migración, Cron, cierres/purgas, fixtures, publicaciones o cargos. Free yfrontendcandidato da9085c conservados. No eliminación completa/retención90d activa ni Playready. Trabajo de esta etapa cerrado; próxima acción: coordinar alcance separado, sin repetir primeraSQL. [Resultado y evidencia](ACTIVACION_SEGURIDAD_CUENTA_2026-11-07.md).

## Privacidad y panel · dos preparaciones locales cerradas · 7 de noviembre de 2026

Textos de privacidad/eliminación alineados con backend881: datos diarios, auditoría de la cuenta cerrada90d desde evento, recibo90d desde cierre verificado, holds concretos y marcador mínimo seudónimo. Logs/backups externos separados con plazo físico individual desconocido. Sin rediseño ni otras páginas. Texto candidato: no publicar antes de activar/verificar backend, guardas/worker y ejecutor.

Panel aislado compilado desde da9085c00f884f487a2ae4d35aed71a220d553a0 con snapshot Git verificado y dependencias offline fijadas.245archivos, marcador candidate.da9085c00f88; paquete7535b9b079c6cdc9e69155ae61501852634b09b569f40a742091011c6c505dcb y manifiesto c4155e02c64ee3ad41686debfb029e7bdae574dbd9dea7d912f303f82a09f184.28Node/5enlaces, tipos/lint panel, build/scan y verificación del paquete pasan. Revisión independiente favorable tras corregir alcance de auditoría e inputs locales. CI/request intactos; ningún despliegue, APK/OTA/AAB o cargo. Backend881 y fuentes paralelas conservados.

Trabajo en curso: ninguno en esta tanda. Próxima acción: coordinar activación posterior de backend y ejecutor desde fuentes aisladas; después textos/frontends. No desplegar HEAD compartido ni repetir builds sin incidencia. [Artefactos, rutas, pruebas y límites](PRIVACIDAD_PANEL_CANDIDATO_2026-11-07.md).

## Preflight remoto de retención · sólo lectura completada · 7 de noviembre de 2026

Cuenta indicada por Oliver y sesión UI legítima de Marketplace/MIM/Free verificadas. Preflight y complemento BEGIN READ ONLY / SELECT / COMMIT: dos MD5 iniciales coinciden, callerpostgres con SELECT/UPDATE/DELETE/TRIGGER auditoría, columnas/dependencias presentes, Authowner normal no superusuario. pg_cron ya instalado; módulo/ejecutor y dos versiones aún no activados,0jobs visibles para sus funciones. No DDL/DML, grants, cambios de Auth/plan/Cron, fixtures, credenciales extraídas, soporte o publicación.

Backups UI excluye los backups de proyecto de Free y ofrece Pro7d; no demuestra ausencia de copias internas. Rangos de logs son filtros, no TTL físico comprobado. Pendientes exactos: texto policies.json8817 y pin de CI panel, hook anterior/conjunto DEFINER a preservar, activación posterior de dos migraciones+worker+frontends limpios+ejecutor observado, y límites externos. Fuente backend881765ff; no desplegar HEAD compartido. [Evidencia y ruta](PREFLIGHT_REMOTO_RETENCION_2026-11-07.md). Sin nuevas pruebas locales ni implementación.

## Retención del cierre · dos resultados locales probados · 7 de noviembre de 2026

Desde34ecd9ae: auditoría AuthSQL conocida minimizada y con caducidad; holds específicos y vencimiento efectivo del recibo a90×24h. Un test real JWT/Storage pasó con501eventos, lotes de500→pendiente→completado, purga de504+1auditorías, hold de recibo, frontera exacta sin hold, marcador independiente, replay y sesión antigua denegada; control intacto. Pasaron11pruebas DB focales y Deno;18tablas protegidas idénticas. Sin UI/matrices ni suites financieras repetidas. P1/P2 de revisión independiente corregidos antes de aplicar SQL local.

Completed admite registros necesarios bajo política/hold finito. Fuera de SQL quedan logs externos/backups y sus plazos concretos; los permisos hospedados no se infieren del rol Auth local, que es superusuario. Cron no instalado ni creado; ejecutor manual con reloj realHTTP200, sin purga automática activa. Próxima acción: preflight de lectura en Marketplace, confirmar retención del proveedor y preparar activación futura del ejecutor desde fuente aislada autorizada. [Fuente, pruebas y límites](RETENCION_CIERRE_CUENTA_2026-11-07.md).

Sin producción, cuentas reales, cargos, Google/correos/cuotas o publicaciones/builds. No desplegar HEAD compartido; trabajo paralelo intacto.

## Cierre seguro de cuenta · mínimo local probado, retención pendiente · 7 de noviembre de 2026

SQL/worker y conexión mínima del panel terminados localmente en fuente aislada. Baseline real RED3→aceptación PASS: JWT antiguo denegado tras fallo/retry; Auth DELETE1, Storage0bytes/filas, diez ámbitos diarios0 y otro actor intacto. SQLfocal ACL/lease/completion/staff/pedido/historia pendiente y concurrencia PASS.11DB admin/privilegios y67admin unitarias, tipos/lint/Deno pasan; panel claro/oscuro390px con workerHTTP local, copy pendiente sin éxito falso y capturas revisadas independientemente.

**No producción/Play ready:** Auth conserva correo en auditoría; falta minimización/plazo real y clasificación comercial. Resultado in_review/retention_pending, sin false completed ni manipular esquemas del proveedor.16tablas financieras idénticas durante el cierre; regresiones separadas28PASS/2fallos de pagos reproducidos igual en baseline sin módulo, una suite no inició por guard de clon. Esos tests modificaron tasas locales; no declarar todas las suites verdes o la base final íntegra por hash. Fuente Google/cuotas intacta; no publicar HEAD combinado. Sin remotos, correo real, OTA, APK/AAB, cuentas nuevas reales o cargos.

Próxima acción concreta: resolver sólo el residuo de auditoría/recibo y clasificación indicada en [CIERRE_CUENTA_SEGURO_2026-11-07.md](CIERRE_CUENTA_SEGURO_2026-11-07.md); no repetir inventarios, infraestructura, builds o Console. Pruebas/recibos bajo .local/account-close-20261107. Mantener pendiente hasta acreditar condiciones; activación futura separada.

## Preparación Play: privacidad y eliminación · entrega local con bloqueo comprobado · 7 de noviembre de 2026

Tanda aislada desde la última fuente publicada 59e88a07. Enlaces HTTPS de privacidad/términos y eliminación accesibles desde Cuenta/Preferencias, también como invitado, y desde registro para los documentos de aceptación. Se añadió /eliminar-cuenta con soporte@mayami.app, verificación de titularidad, alcance y datos que permanecen; privacidad ampliada al uso móvil y copy de solicitud sin prometer borrado total. Los textos son propuestas locales para revisión.

Verificación focal: 5 unitarias de enlaces; tipos y lint de los dos clientes; 12 casos UI en claro/oscuro, 320 px y texto 1,6 simulado en ExpoWeb/web. Un único export ExpoWeb, sin emulador o build APK/AAB. Dos pruebas existentes del flujo de eliminación y un diagnóstico SQL local confirman borrado parcial: identidades/archivos/textos permanecen y RLS con las mismas claims permite repoblar datos después de completed. No se probó un JWT real ni bytes de Storage. El diagnóstico no es aceptación de privacidad.

Oliver delegó retención. Propuesta documentada: sin conservación adicional de datos de uso diario al completar cierre, 90 días para consultas no mercantiles resueltas, 10 años para archivo contable/correspondencia mercantil conforme a su clasificación; sin automatización o borrado aplicado. El siguiente arreglo mínimo debe cubrir finalización verificable, identidad/archivos y autorización previa en RPC, acceso directo y Storage; supera esta tanda y queda pendiente. No se declara listo para aceptación Play.

No producción, publicación, Console, OTA, AAB/APK, firma o cambios de cuentas/configuración. Cuotas y Google/correos se conservan por separado. [Entrega y evidencia](PLAY_PRIVACIDAD_ELIMINACION_2026-11-07.md) · [Datos y retención propuesta](PLAY_DATOS_RETENCION_2026-11-07.md).

## Cuotas preventa y encargo · listas en local, activación pendiente · 7nov2026

Implementadas las ofertas por variante/cantidad, selección y retorno seguro entre ficha, carrito y checkout en app/web. Son tres pagos totales, incluida la inicial. La nueva excepción se limita a carritos compuestos por líneas válidas reservable/on_order; los mixtos conservan sus reglas anteriores. El calendario, los planes y la verificación de abonos permanecen intactos.

Pasan124pruebas core y175móvil/web/SQL (incluye22SQL), tipos/lint completos, Next producción, ExpoWeb y export Android Hermes. Recorridos y revisión independiente favorables en claro/oscuro; la UI móvil se verificó en ExpoWeb, no en APK/emulador/teléfono. Migración aplicada sólo al clon local aislado: nueve tablas de negocio/planes y permisos idénticos antes/después de aplicarla. No hay cambios de producción, OTA ni nuevoAPK.

Fuente ejecutable limpia validada:1e8938ad1beedab31514bc52512d4f78fe7ddfa9, basada en59e88a07. Google/correos WIP siguen preservados aparte en la rama compartida. No publicar HEAD compartido con ese WIP. Bloqueo real: el conector aún rechaza MIM con «sin permiso» después del aviso de login del navegador, y este chat no expone control Browser. Falta una conexión autorizada a Marketplace para contrastar/aplicar/verificar la única migración y luego publicar desde fuente limpia, manteniendo Free y el APK/runtime existente. [Resultados y siguiente acción](CUOTAS_PREVENTA_ENCARGO_2026-11-07.md).

## Google y correo · preparación probada, sin activar ·7nov2026

Oliver confirmó la cuenta Supabase correcta e inició sesión en el navegador integrado. El CLI continúa con identidad errónea; no se volvió a usar para MIM ni se crearon credenciales. Control Browser no expuesto en este chat, identidad/propiedad actuales pendientes. Auditoría de recibos no halló escrituras Mayami fuera de MIM; no equivale a prueba del propietario. Logo original ya sustituye texto en dos HTML; PNG/localguard/procedencia y8renders/revisiónGo preparados, asset aún no hospedado. Googleoff, sin instalartemplates/deploy. [Detalle y límites](ACCESO_GOOGLE_2026-11-07.md).

## Tanda visual publicada · dos correcciones y un límite ·7nov2026

Dos ajustes publicados: superficie de fotos en oscuro y nombre Odontología completo; diseño, imágenes y funciones conservados. Tecnología conserva su original, sin recorte adicional de UI. Worker d8756e3b/100%, BUILD_ID ZFY1G0Dw-qyRFOIV0IH7N; Preview4/4 y público4/4 (20fotos en4contextos),13assetsSHA/WWW301 verificados.147originales/9gates intactos;116core/139unitarias/30Node, tipos/lint y QA local final aprobados. ÚnicaOTA01a1b758-773b-7a0f-82c5-a96d2bc2fb81 recibida por mismaAPK; CI42403068492 SUCCESS,14XML/40PNG. Cobertura visualcaption2/4:1.6legible ambos temas;1.0noencuadrado (0swipes), no se declara aprobado. Normal sí probado local/web. Bloque cerrado con estos límites, sin rerun ni nuevo ciclo. Free, sin mutaciones de negocio/Chrome compartido. [Resultado y evidencia](CATALOGO_AJUSTES_VISUALES_2026-11-07.md).


## Modo invitado publicado y verificado ·7nov2026

Nueva tanda autorizada por Oliver: agregar/quitar/consultar carrito y favoritos sin registro, persistir selección y combinarla de forma segura con cuenta tras identificación, sin duplicados ni cruces entre cuentas. Identificación sólo al proceder con compra; precios/stock/totales siguen en servidor. Reutilizar guest-cart móvil, contratos idempotentes y controles existentes. Sin rediseño, microajustes anteriores, OAuth, cuotas, dominio del panel, credenciales nuevas ni servicios de pago. Pruebas y cuentas sólo locales/aisladas. [Plan y estado](MODO_INVITADO_2026-11-07.md).

Web y Android publicados una vez: Worker8a9d859c/100%, BUILD_ID NqXBAA8hrtUae7IjMrgxw; OTA01a1b729-93e7-7854-8e9a-722261609de2/grupo10bb1190, mismo APK/runtime. Backend20261107171748 activado/verificado, ocho defs/permisos/contadores intactos.116 core/139 móvil-web/12 SQL/5 API/13 UI principales/2 smoke offline, tipos/lint y30 Node/marca pasan; revisión independiente de ambos temas.4Worker y4focos funcionales públicos correctos; strict1/4 por beaconGET bloqueado al final, originales conservados. HTML200/13assetsSHA/www301 verificados. CI42398760657 SUCCESS: UUID exacto recibido por mismaAPK,10XML aprobados/36PNG, claro-oscuro yfuentes1.0/1.3/1.6. Bloque cerrado; no repetir publicación ni pruebas sin incidencia nueva. Free conservado; sin fixtures/compras/pagos remotos. No recepción física observada.

## Preventa y galería por color · cerradas y confirmadas por Oliver ·7nov2026

Oliver confirma que Preventa y fotos por color funcionan. Web644930a4/100%, fuente1425db8, BUILD_ID KsyknrLpMjpR67ufZz3yq; OTA01a1b6de-cb54-7f8a-a80b-778c6b1ec2ce/grupo360d104a/runtimeb691ec y mismo APK.12asociaciones verificadas, datos comerciales preservados.104core/96unitarias/30Node-marca/20UI,4Worker y4SSR locales,4recorridos+4SSR públicos correctos; DNS del beacon opcional conservado aparte. Recibo Android exacto confirmado; comprobación42393131475 terminó5/6: selecciónNegro clara/oscura correcta, fuentes claro1.3/1.6 y oscuro1.3 correctas; oscuro1.6 bloqueado por ANR PixelLauncher, sin más ciclos. No recepción física observada. [Cierre y límites](PREVENTA_GALERIA_COLOR_2026-11-07.md).

Para otra tanda, sin implementar ahora: círculos de color demasiado grandes, texto redundante y ajuste del botón. No mezclar con modo invitado. No repetir publicación ni comprobaciones del bloque cerrado.

## Tres correcciones cerradas · 7nov2026

Por instrucción de Oliver se cierra esta tanda: banner app, banners web y texto del comprador, publicados desde `0df5410`. Worker `8496d8a0-bead-4184-9325-77f40c999195` al100%, BUILD_ID `yd9Rq1GFjFGg70Vk51U6z`; OTA Android `01a1b669-c74b-773b-b68d-e24f246f0ce7`, grupo `ff072540-c0f4-481c-8eeb-3b53ebc773e3`, runtime `b691ec…`. Una publicación por plataforma, mismo APK.101core/85móvil/26UI/24Node/tres marca, diez Worker y seis públicos aprobados; recepción Android exacta y capturas revisadas.

**Límite de CI separado:** ANGLE42386261011 obtuvo5/6; oscuro1.6 quedó bloqueado por Pixel Launcher incluso en el único retry. Su aprobación previa en otro ensayo no sustituye ese resultado. No se afirma recepción en el teléfono de Oliver. Suplemento posterior:42387846456 terminó6/6 según confirmación del coordinador, incluido oscuro160% y UUID exacto; recibo conservado sin reabrir infraestructura. [Cierre y pruebas](AJUSTES_BANNERS_2026-11-07.md).

**Bloque cerrado:** no reabrir estas correcciones ni seguir ajustando infraestructura. La tanda nueva acotada se registra arriba. Workers/Expo Free, sin servicios nuevos con cargos.

## Actualización de app y backend ·7nov2026 · publicada y verificada

Oliver pidió terminar la fase pendiente. Backend compatible20261107130620 activado en Marketplace tras contraste exacto de baseline,221/221DB y revisión independiente; pagos/D3 quedan excluidos y la función de pagos vigente permanece idéntica. Fuente funcional/visual45743f9 preservada en la rama. OTAAndroid publicada por3a3539b y CI42377231450Success: UUID01a1b635-a400-7536-bdcf-713c36832e47, grupo98888125-2dc8-429d-b40e-2cbe8ac2b1dc, runtimeb691ec… existente. ManifestHTTP200 y recibo del UUID exacto en emuladorAndroid15;4recorridos y12capturas claro/oscuro aprobados. Publicación/compatibilidad cerradas; recepción física en Samsung no observada. Detalle: [Actualización7nov](ACTUALIZACION_APP_2026-11-07.md). Sin nuevoAPK, tiendas ni servicios de pago.

## Eliminación de suspendidos · nube · 6nov2026

RPCadmin y confirmación del panel listos, sin tocar mobile/storefront.16DB/privilegios+2UI real local320claro/390oscuro pasan; auditor APROBADO tras NOWAIT para costes/imágenes y guardas de concurrencia. Conserva pedidos/carritos/reseñas y snapshot auditable; no DELETE directo ni borrado de blobs. Función/migración20261106000100 activada con ensayoROLLBACK,29tablas intactas, ACL y rechazo anónimo401/42501 verificados; ningún producto real eliminado. Publicaciónpanel42306389893 se detuvo por9hints sin traducción. Corregidos en errors.ts compartido (sólo claves nuevas, sin UI/tokens del Mac);52core+50admin/tipos/lint+2UI finales pasan. Panel publicado42306772895 (fuente0eb9047/build42306772895.1); comprobación inicial vio alias antiguo, pero receipt-only42307651197 Success confirma deploymentqj86u6q1u9 y https://kora-panel.expo.app con el marcador exacto y22/22rutas/JS/404/cabeceras. **Disponible en /admin/productos → Suspendidos.** No republicar ni reaplicar migración. Nube cerró este bloque; Mac/Terra continúa diseño. Siguiente operación: identificar cuentas responsables de las dos tiendas nuevas y asignarlas sin inventar roles. [Detalle y próximos pasos](ELIMINACION_PRODUCTOS_SUSPENDIDOS_2026-11-06.md).

## Operación paralela de tiendas · nube · 6nov2026

Oliver fija mayami, Aroma'top y MilyeDent como las tres tiendas operativas. Mac/Terra conserva el frente de diseño Android; nube sólo administra tiendas y prepara eliminación segura de suspendidos, sin modificar mobile/storefront ni publicar. Inventario real: Mayami y cuatro tiendas anteriores; las dos nuevas no existían. SQL con guardas, seis auditorías y29huellas pasó ensayo local aislado y remoto con ROLLBACK. Aplicación única completada: siete registros, tres activos y cuatro suspendidos; tabla pública/home_feed muestran sólo las tres elegidas y conservan los mismos tres productos publicados. Dos altas vacías/sinmiembros, falta identificar responsables reales. No repetir SQL. [Operación exacta y próximos pasos](OPERACION_TIENDAS_2026-11-06.md). No restaurar productos ni ejecutar el seed remoto.

## Trabajo en curso: dirección web en Android · 6nov2026

Oliver eligió la primera propuesta móvil, pidió eliminar la fila duplicada superior, conservar el carril visual de categorías bajo portada, mantener «Buscar» y mostrar la M original en cabecera al desplazarse. Mock ajustado `.local/mayami-apk-ideas/referencia-aprobada-ajustada.png`. Se añadieron imágenes genéricas generadas solo como navegación, identificadas como ilustrativas, con prioridad para fotografías reales y sin alterar productos; cuatro tarjetas completas en ancho compatible. Tras descubrir que el inicio corto no activaba la M, se corrigió el umbral: CI 42340453409 aprobó 63 recorridos y 14 pruebas unitarias; Expo Free verificado en 42338548940. Correctiva publicada en preview por 42340887343, fuente `ee0c686`, UUID Android `01a1b463-38b7-7516-bacf-dac2518128c9`, y CI 42341088500 confirmó recepción exacta y navegación en emulador. Recepción en el teléfono de Oliver no está comprobada; no hay publicación en tiendas. Conservar datos y cambios paralelos de tiendas.

Oliver pidió llevar a la APK la opción 2 con cabecera de la 3. Plan `docs/REDISENO_APK_2026-11-06.md`. Primera etapa validada: apertura, categorías, tarjetas, navegación ampliada y fotos del catálogo sin sustituciones de exhibición Android; sin cambios de datos o cálculos. CI 42288014461 pasó 55 recorridos y 12 pruebas de política, tipos/lint y export web en stack local aislado; revisión independiente aprobó 320/412 claro/oscuro y texto ampliado. Expo Free y cuota disponible, consulta 42283919634; runtime calculado 42286410080 coincide con APK Mayami `b691ec2b61ee413fb1d6e7671a1a84446b4cd4f6`. Android export local aprobado.

Actualización Android publicada por CI 42289145866 Success, fuente `3267603`, runtime verificado `b691ec2b...`, grupo `4b5d95cb-7bd5-4f41-8ece-956c178434d0`, UUID Android `01a1b291-6267-77fe-8daf-42d6f099b488`, canal preview. CI 42289637529 Success verificó la firma del APK y recepción del UUID Android exacto en emulador Android 15, además de navegación invitada en claro/oscuro. Revisión visual nativa aprobó Inicio y Buscar con catálogo real reducido; detectó la K heredada en avatar de la tienda Mayami. Corrección validada solo para el ID y ruta antiguos; CI 42293770915 aprobó 57 recorridos y 13 unitarias, revisión visual independiente aprobada. OTA correctiva 42294811024 Success fuente `7b3b9c7`, grupo `a6bb44a9-97bb-4698-99f2-d6b19cc63271`, UUID Android `01a1b2b6-b081-737c-a5d0-323778626f9e`; CI 42295303905 Success verificó recepción del UUID exacto en emulador Android15 y navegación invitada; revisión independiente de M nativa aprobada en claro y oscuro. Oliver considera insuficiente el rediseño y pide nuevas referencias móviles inspiradas en Amazon antes de continuar. Instalación en Samsung no está confirmada. No publicar en tiendas, construir otro APK ni activar servicios con cargos.

## Trabajo en curso: renovación web comercial · 6nov2026

Oliver seleccionó la propuesta 2 con cabecera violeta de la 3. El diseño combinado está en `.codex/generated_images/01a1ad26-4d08-7501-83b9-0dc14fe8567c/exec-d9a49d9a-49d1-466d-af0f-386af47ea41b.png`; los recursos generados son sólo referencia, no fotos ni precios de catálogo.

Primera etapa publicada en mayami.app: cabecera, Inicio, catálogo y ficha sobre SSR, fuente ejecutable `e18d786`, versión Worker `1eea5edb-7ecc-4a97-9a44-595fcdf12dff` al 100%, desplegada 2026-11-06 19:12 UTC. CI 42276448900 pasó 65 recorridos, 24 pruebas Node, tipos/lint, build y guardas; revisión independiente aprobó tablet final en claro/oscuro. Checkout y cuenta conservan experiencia previa salvo cabecera común. CSS público coincide por SHA256 con artefacto. 24 GET públicos HTTP 200, www redirige conservando ruta y consulta. Zelle y Binance interna habilitados con comprobante; seis tablas privadas siguen bloqueadas al anónimo. Sin compra ni modificación de pagos.

**Catálogo en transición:** a las 19:03 UTC, antes de este despliegue, la API pública entregaba 3 productos y home_feed un recomendado, frente a 41 visibles en el respaldo anónimo 06:46 UTC. Oliver aclaró que suspendió los demás para comenzar a subir productos reales. Conservar ese estado; no restaurar ni modificar productos por cuenta propia. Inicio muestra solo DJI en la lectura efectuada; la validación visual con fixtures no demuestra catálogo completo en producción.

CPU tras despliegue: 24 solicitudes de lectura HTTP 200, 21 invocaciones correlacionadas (icono servido como estático), outcome ok y sin excepciones ni logs de error; mediana 46 ms, rango 22–919 ms, 21/21 superaron nominal 10 ms y ninguna presentó 1102. Muestra anterior 21 invocaciones, mediana 15 ms/rango 10–33; no es comparación causal, hay alto ruido y una ruta de ficha distinta. Seguir observando, no equiparar superar 10 ms con fallo, y no afirmar capacidad o necesidad de Paid por esta muestra. Workers Free; no activar servicios con cargos.

Oliver confirmó el 6nov que las tarifas de envío y transportistas existentes son las condiciones reales actuales, pese a su marca interna `is_demo`; no modificar importes, opciones ni marcar como ficticios solo por esa metadata. No se realizó compra ni se cambiaron datos.

Próxima acción: continuar la operación con los productos reales que Oliver vaya incorporando; revisar Inicio con el catálogo actualizado. No restaurar los productos suspendidos. Ver `apps/storefront/design-qa.md`.

## Cobros oficiales configurados · 6nov2026 14:12 UTC

Zelle USD y Binance interna USDT están habilitados con los datos de recepción proporcionados por Oliver. Ambos requieren referencia y comprobante; cada reporte queda en verificación hasta que Mayami comprueba el abono. Binance usa el canal manual nuevo `binance_internal`, con correo, alias, moneda e ID interno completo. Los datos reales viven en la configuración operativa y respaldos privados; las fixtures públicas usan example.com.

Snapshot posterior: 8 métodos, sólo 2 habilitados. Zelle cambia únicamente instrucciones y activación; conserva sus políticas. Binance hereda los parámetros financieros USDT y base divisas. Los otros 6 métodos siguen deshabilitados e intactos. El contenido completo de 36 pedidos, 22 cotizaciones, 6 pagos y 39 obligaciones permanece idéntico. Ensayo con rollback, aplicación única y trigger de auditoría verificados, sin transferencias ni compras remotas.

[CI 42231006870](https://github.com/somosoudy-design/marketplace/actions/runs/42231006870) SUCCESS, fuente `41b5e67`: 57 UI, 24 Node, 3 pruebas de marca, tipos, lint, build y guards. Dos capturas finales a 320 px aprobadas independientemente. Lectura pública real: 2 métodos correctos, 6 tablas privadas con 401/42501 y mayami.app con 200. La revisión de código confirma que API y panel admiten la revisión del nuevo canal manual. Sin APK/OTA ni prueba de pago con fondos reales.

Este bloque está terminado. No repetir la activación ni desplegar el Worker por esta configuración; se conservan fuente ejecutable `116e569` y versión `897b0966`. Workers Free sigue vigente, sin servicios de pago contratados. La siguiente operación corresponde a Mayami: comprobar los abonos reales antes de confirmar cada pago. [Informe y límites](PAGOS_MANUALES_MAYAMI_2026-11-06.md).

## Mayami público en Workers Free · cierre del 6nov2026

Verificado 2026-11-06 07:35 UTC. https://mayami.app está abierto **sin Access exclusivo del propietario**. Fuente ejecutable 116e569, Worker 897b0966-ade6-4799-ad8e-4b250d384ad2/100%; Workers Free $0 confirmado en UI. No Paid ni servicio con cargos. Los commits documentales posteriores no requieren redeploy.

CI42178600179 Success:55 UI,24 Node,3 marca, tipos/lint/build/guards. Auditoría anónima:SSR con/sin JS,7 páginas 200,3 retirados404,53 fotos y15 CSS/JS por hash, TLS/www/HTTP301, seguridad/robots/noindex privado. Capturas públicas claro/oscuro y guardias revisadas independientemente. Sin compras/fixtures/pagos remotos.

CPU: original28 outcome=ok/18 sobre10 ms, no1102. Lote final24 HTTP 200 y21 invocaciones persistidas;19 pares completos25→14 ms (primera optimización25→17), no causalidad exclusiva. Hubo Inicio 772 ms/HTTP200 fuera del lote; el panel activo mostraba159,07 ms en su agregado.272 invocaciones/0 errores globales y70/0 final,0 Exceeded CPU/memoria/excepción. Mantener Free; no prometer14 ms uniforme ni capacidad futura garantizada. RSC 27→0, iconoStaticAssets, clienteBuscar compartido, lectura por petición y minify. [Informe y límites](WORKERS_FREE_MAYAMI_2026-11-06.md).

Catálogo aplicado UNA VEZ:41 publicados,3 suspendidos;40 aprobados con53 imágenes comerciales, DJI intacto. Mayami/contacto/políticas actualizados manteniendo slug; precios/stock/104 imágenes/63 variantes e historia preservados. is_demo conservado por APK/procedencia; tiene efectos en popularidad/avisos que requieren migración separada, no es sólo metadata. No reaplicarSQL aunque el editor muestre Running tras resultados vacíos; estado confirmado por lecturas externas y snapshots.

Contacto: soporte@mayami.app→Gmail verificado, Routing ready/synced. SMTP Resend Free sin tarjeta, auth.mayami.app Verified, remitenteMayami; una recuperación llegó a INBOX sin cambiar contraseña ni consumir token. Site URL y2 callbacks HTTPS exactos activados, sin alterar confirmación preexistente. No se declara cambio de contraseña/registro remoto completo ni envío humano como soporte desdeGmail.

**Cobro resuelto a las14:12 UTC:** Zelle y Binance interna manual están habilitados según el bloque superior y el informe de pagos. La deshabilitación anterior de los cinco métodos ficticios se conserva como antecedente; no volver a dejar cero métodos ni activar canales sin datos autorizados.

Navegación cliente pública también verificada por clics reales: ficha/variante/inicio/búsqueda/cuenta, recursos propios200 y0ChunkLoadError. Se registraron cancelacionesRSC y falloDNS de beacon opcional en este Mac; no bloqueó el recorrido.

Próxima acción: operación oficial con los dos canales manuales configurados; comprobar cada abono antes de confirmar. No repetir publicación, activación ni mediciones cerradas sin cambios. APK/OTA/iOS y otros proyectos intactos.

## APK Android mayami · binario y emulador aprobados · 5 de noviembre

Oliver autorizó expresamente este APK para sustituir K en arranque/iconos. Build **`df55b9b8-1ed5-42e6-b42f-8a09b9bce50f`**, fuente `fc8368f598df3b90fb42b3863a221be47371a40c`, CI42075794184 Success. Nombre mayami, M original Work, escala112/96 en la app y catálogo privado también en bundle embebido. Se conservan paquete/scheme/proyecto/Firebase/firma y la configuración iOS.

**CI42092018315 Success** sobre fuente de verificación `4868d7f`: firma/paquete/label/versionCode5/ABIs/runtime/canal del APK real, arranque frío claro y oscuro, launcher, Inicio→Buscar→Atrás, Diagnóstico remoto como invitado y reinstalación del mismo APK conservando apariencia/uid/primera instalación. Android15/API35 en emulador; no Samsung físico ni migración desde APK5. Runtime **`b691ec2b61ee413fb1d6e7671a1a84446b4cd4f6`**, canal preview. APK y evidencia retenidos en Actions; PNG/MP4 originales en `ci/capturas/ultima/native-42092018315-1`. 72PNG+2MP4 originales comprobados, incluidas las11capturas de Maestro. M observada en ambos arranques y launcher, nombre mayami correcto; Inicio de ambos temas capturado durante carga, sin presentarlo como contenido totalmente cargado. El primer fallo de recogida quedó corregido y revisado. **Auditor APROBADO en segunda ronda para identidad nativa/navegación focal**, con límites en el informe.

Se corrigió el verificador basándose en el APK real: apksigner37 usa `V2 Signer`, Expo57 resuelve `file:fingerprint` desde assets/fingerprint y AAPT2 emite metadata JSON con comillas interiores sin escapar.16pruebas de verificador/referencia de firma pasan. Ninguno de estos cambios reconstruyó el APK ni relajó la coincidencia exacta. El keystore EAS coincide y es anterior al APK5; su binario histórico caducó, por lo que no se afirma comparación binaria ni migración de sesión. [Informe e instalación](APK_MAYAMI_2026-11-05.md).

**Próxima acción:** instalar el APK mayami encima desde el enlace del informe, sin desinstalar; corresponde al propietario en su Samsung. Continuar mayami.app desde su Mac según el primer bloque. No repetir build ni publicar OTA para APK5 desde la fuente nativa nueva; no forzar fingerprint. Una futura OTA necesitará este runtime y validación propia.

## Escala mayami corregida y publicada · K nativa pendiente · 5 de noviembre

Oliver rechazó el logo144 por excesivo y señaló la K del arranque. Implementación `5e096ce`/`0c63322`:
112px normal,96px sticky; web112 móvil/144 escritorio; panel112 navegación/144 acceso. Arte original
intacto, controles44px. El avatar sin nombre usa persona en vez de K. El mínimo del kit no debe imponerse
a todos los contextos; excepción óptica documentada según feedback del propietario.
[Informe y10PNG comparables](ESCALA_MAYAMI_2026-11-05.md).

**Validación:** auditor APROBADO para la interfaz tras10 escenarios propios;2 regresiones de cabecera web,
1 flujo de foto con persistencia/error/cancelación/avatar vacío,4 comprobaciones de originales, tipos/lint,
builds Next y exports web/Android Hermes aprobados. Fuente160% en navegador,320/412/1440 y ambos temas.
El buscador fijo gana48px de ancho; los productos no suben. No afirmar recepción ni fontScale Android físico.

**Publicado** [CI42072938991](https://github.com/somosoudy-design/marketplace/actions/runs/42072938991),
fuente `2b2c1a4`, ID `01a1acb7-7d5d-7e21-8bd2-fa20a9da8c6b`, grupo
`894906dc-cdb0-43b1-ac14-1377036f685f`, Android preview. Guard exacto APK5 aprobado.
Observación42073374420 confirma última compatible, fuente limpia y sin rollback; creada5nov17:17:48UTC.
13 pruebas del helper aprobadas. No republicar esta fuente. Web/panel sólo validados localmente.

**Estado histórico de esta OTA:** todavía conservaba K en splash/iconos compilados del APK5. La propuesta de `docs/propuestas/marca-nativa-mayami` quedó posteriormente autorizada y aplicada; ver el bloque superior. No pedir de nuevo el permiso, recuperar el ZIP ni repetir el ajuste de escala.

## Logotipo original Work · integrado y publicado · 5 de noviembre

**Resuelto el acceso al archivo.** Revisión9 aplicada por Oliver; descargado de Drive
**MAYAMI_Kit_Vectorial_v3.zip**, 18.578.029 bytes, 65 entradas, CRC íntegro. SHA256
`22574beeae113122dfb669149b86e4729dcf87122674a3d54523bc09aae307d1`. ZIP/guía en
`.local/logo-original-20261105`; maestros exactos en `assets/brand/mayami/v3`, con procedencia y hashes.
No se usó Library ni se ejecutó el generador. No volver a solicitar archivo o diagnosticar acceso.

**Implementación** `705da3d` y corrección `8727aa1`: SVG original en Inicio y cabecera al desplazar;
variantes blanco/violeta en web/panel; favicon original sólo en Next. Logo mínimo144px, proporción1476:280,
respeto62u, acciones44px. Auditor exigió corregir el gap de checkout320 que forzaba otra fila;
segunda revisión **APROBADO**. Root único escritor, tres especialistas de lectura/pruebas.
[Informe, decisiones y16PNG originales](LOGOTIPO_MAYAMI_V3.md).

**Pruebas:**14 escenarios visuales independientes y2 regresiones portátiles;4 integridad/recursos y3
identidad, tipos/lint, builds Next y exports Expo web/Android Hermes aprobados. Texto160% en navegador,
claro/oscuro,320/412/1440. Fingerprint relativo igual en63 fuentes y guard exacto APK5 aprobado en CI.
13 pruebas del helper de observación pasan. Sin recepción Android física/emulador comprobada.

**Publicado** por [CI42066926888](https://github.com/somosoudy-design/marketplace/actions/runs/42066926888),
fuente `478246b`: Android preview, ID `01a1ac97-6b93-78c5-b24c-e9a64731b476`, grupo
`06e50097-a777-4714-bddb-44337f28ae48`, runtime APK5 `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`.
Observación sólo lectura [CI42067593386](https://github.com/somosoudy-design/marketplace/actions/runs/42067593386)
confirma última compatible, fuente limpia y sin rollback, creada **5nov16:42:47UTC**.
No republicar la misma fuente ni afirmar recepción Samsung sin evidencia.

**Próxima acción exacta:** contraste del ID anterior en Diagnóstico del Samsung cuando Oliver lo revise.
Para continuar desarrollo: retomar el fallo real del hosting del panel con
`gh run view 41205620181 --attempt 2 --log-failed` usando los permisos actuales; corregir antes de otro
despliegue. La web compradora necesita hosting Next protegido y verificación HTTPS/rutas antes de activar
mayami.app. No usar una OTA para declarar esos sitios publicados. Icono/splash/nombre de instalación y
configuración nativa conservados; sin APK nuevo, iOS, backend remoto, finanzas ni datos comerciales alterados.

## mayami · coherencia revisada y Android publicado · 5 de noviembre

Implementación `6ef6503`, correcciones `14d5680`/`21e6889`/`b8170cc`: nombre compartido app/web/panel, enlaces operativos separados de mayami.app, texto neutral sin K/punto coral antiguos; contraste hover y peligro oscuro, iconos semánticos, editor de contenido sin overflow y acciones de 44 px. [Informe, revisión independiente y 16 capturas comparables](MARCA_MAYAMI_2026-11-05.md).

Auditor real: 17 escenarios iniciales y tres de segunda ronda; CAMBIOS OBLIGATORIOS→APROBADO tras corregir truncamiento/flechas del editor. 102 unitarias, cuatro regresiones portátiles, seis de favoritos; tipos/lint (móvil final sin caché), builds locales y export final web/Android Hermes aprobados. Fingerprint relativo idéntico, 63 fuentes, sin Firebase local; CI debe confirmar runtime APK 5 exacto. Sin recepción Android física/emulador comprobada.

El bloqueo del logo Work descrito al cerrar este incremento quedó resuelto el 5nov tras aplicar revisión9 del entorno. Integración posterior y próxima acción en el bloque superior; no volver a solicitar el archivo ni repetir el diagnóstico de acceso. Esta OTA anterior sólo contenía el nombre en texto.

Publicado por CI41991694643, fuente643dd2f: actualización `01a1aabe-bbe5-71a4-9898-23a967d41a8f`, grupo `e7437246-60e9-4f44-a80a-59d404e2a570`, Android preview. Guard exacto APK5 aprobado. Observación sólo lectura CI41992163529 confirma última compatible, fuente limpia y sin rollback, creada el5nov a08:06:29UTC. No republicar esta fuente; recepción física todavía no comprobada. El paso de recuperar/integrar Work quedó completado en el incremento superior. No repetir esta OTA ni la auditoría anterior. Hosting de panel/storefront se gestiona por separado.

## Interacción y compra compacta · 4 de noviembre

Implementados favoritos con pulso, guard/reintento real y aislamiento por comprador; carrito continuo con importe/cantidad integrados; cuadro único de productos en revisión con entregas/editables conservadas; barra de confirmación compacta, transición de fase y skeleton sin salto. Coherencia app/storefront, conteos de referencias/unidades corregidos. Fuentes `55e6aaa` y `3f05e84`; root único escritor, especialistas UX, ecommerce y auditor independiente. [Informe, decisiones, comparativas y límites](INTERACCION_COMPRA_2026-11-04.md).

**Validación:** 44 casos distintos de app exportada y 42 web aprobados; diez verificaciones independientes incluidas, no adicionales. 66 unitarias, tipos/lint, build web y export Android Hermes pasan. 36 PNG comparables más capturas complementarias originales; claro/oscuro, 320/412/1440 y texto 1,6×. Auditor APROBADO para puntos 1/2/3/5. Carrito320 muestra tres referencias completas; revisión primer producto Y290→Y248 y barra210→113px, o342→179px con texto ampliado. No Android físico/emulador.

**Límites:** video de X bloqueado por red, no se vio; se aplicaron los cinco criterios escritos y Product Design audit sobre la app real. Cupón CUP-01 pendiente de contrato/reglas del backend; no hay un campo ficticio ni se alteran importes. Pruebas históricas ahora usan copias propias de productos; tasas demo locales renovadas una vez con helper del seed, sin snapshots/políticas ni datos remotos.

**Android publicado:** [CI41889930469](https://github.com/somosoudy-design/marketplace/actions/runs/41889930469), solicitud `4df6e21`; ID `01a1a7e1-45e8-7ef4-b236-499cb75abb3b`, grupo `53a055c8-cb2e-45e9-8fc0-15ff98101a67`. Canal preview, runtime exacto APK5 aprobado, sin APK nuevo. [Observación41890346761](https://github.com/somosoudy-design/marketplace/actions/runs/41890346761) confirma última compatible, fuente limpia y sin rollback; creada18:45:21UTC. No recepción física comprobada.

**Próximo exacto:** comprobar en el Samsung de Oliver que Diagnóstico muestra `01a1a7e1-45e8-7ef4-b236-499cb75abb3b`, revisar favorito, carrito y confirmación; no republicar la misma fuente. Después, concretar CUP-01 antes de diseñar un canje real: financiador/elegibilidad/límites/vigencia/cuotas. Otro incremento acotado es la etiqueta de pestaña activa con fuente nativa grande y la adaptación desktop del carrito. El truncamiento con fuente1,6 era preexistente, sin bloqueo de navegación. Baseline8090, after8091, storefront3200 y backend54321 locales. Panel/hosting conservan su bloqueo anterior; no confundirlo con esta OTA publicada.

## Calidad integral revisada · 31 de octubre

Oliver solicita estructura, seguridad, compra web/app, notificaciones y administración. Root único integrador y seis especialistas de lectura/propuestas/pruebas. Checkpoint dependencias `287ff66` (Next/eslint16.4.1,undici7.30.1). Integrados checkout web con hoja continua, acción móvil accesible, ETA/edición por fase/calendario; pago con importe previo, copia y comprobante; inbox web y paginación/lectura visible móvil, scope comprador direcciones/pedidos y ciclo push. Panel recupera tiendas/error, PDF seguro, modales320, busy de revisión, formularios sensiblesPOST. Tasas separadas por par y snapshots futuros excluidos de presentación, sin fórmulas/SQL/remoto.

**Validación cerrada sobre `49a5ac1`:**39/39 UI web en build de producción,11/11 panel,4/4 app exportada;116 unitarias (52core+47panel+17helpers),25SQLBCV/permisos y8adaptadores en clon local exclusivo. Tipos/lint, builds web/panel y export móvilweb/Hermes aprobados. Auditor independiente:9 casos propios y15PNG inspeccionados, APROBADO; UX: ambos temas,320/412/1440 y texto200%. Se corrigieron feedback invisible al copiar, duplicación concurrente de avisos y acciones del panel durante revisión pendiente. [Informe y27capturas originales](CALIDAD_INTEGRAL_2026-10-31.md).

**Cierre de estructura:** confirmación compartida movida sin cambio de comportamiento a `packages/api/src/checkout-confirmation.ts`, eliminando importación web→carpeta móvil;17helpers y tipos pasan. Sharp0.35.5 sólo en herramientas; audit39→25 (2críticos/8altos/11moderados/4bajos), riesgos clasificados, sin regenerar activos. No forzar decode-uri-component ESM sobre query-stringCommonJS; siguiente bloque de seguridad acotado.

**Fuente final `45dca29`:** build web, export web/Android Hermes,39 UI web y4 de app exportada repetidos y aprobados después del traslado; Sharp instalado conserva los seis resultados esperados.32 pruebas de herramientas de publicación/observación aprobadas.

**Android publicado:** [EAS41205629069](https://github.com/somosoudy-design/marketplace/actions/runs/41205629069), solicitud `72b0b9f`, ID `01a19226-40aa-7ce4-bd4c-0bdd0931385f`, grupo `6494951a-d30b-4d74-8edb-eea02adc7721`,31oct13:29UTC. Guard APK5 aprobado. [Observación41205938369](https://github.com/somosoudy-design/marketplace/actions/runs/41205938369) confirma última compatible, fuente limpia y sin rollback. No recepción física/emulador. Incluye avisos/privacidad/contrato compartido; el rediseño del checkout es del storefront web, no una nueva composición móvil.

**Panel bloqueado:** solicitud `f48af27` fija fuente `45dca29`. [CI41205620181](https://github.com/somosoudy-design/marketplace/actions/runs/41205620181) pasó verificación y export; falló en Publicar en EAS Hosting en intentos1 y2. Comprobación del alias omitida; no afirmar panel actualizado. API de GitHub sólo informa exit1 y los logs completos están bloqueados por red. Borrador del entorno añade únicamente `results-receiver.actions.githubusercontent.com`, conservando lista previa y secretos; falta guardar/aplicar en configuración. No cambiar políticas de red mediante terminal ni reenviar tráfico por un proxy alternativo.

**Próxima acción exacta:** tras aplicar ese permiso, leer el fallo real con `gh run view 41205620181 --attempt 2 --log-failed`; diagnosticar y corregir antes de otro despliegue. No repetir OTA ya publicada ni suites generales. Después: seguridad de enlaces y notificaciones/logout sin red. Hosting del storefront, recepción push física, calendario BCV2027, licencias/SKU y preparación comercial permanecen pendientes. Ninguna migración, tasa/dato remoto/pago real, APK o iOS modificado. [Evidencia de publicación](capturas/calidad-integral-2026-10-31/publicacion.json).

## Web comprador · compra completa operativa, 30 de octubre

Oliver pidió continuar hasta cerrar el recorrido. Fuente final `c579bc4`, API compatible corregida en `9a03b9f`; checkpoints `934e32a`/`bf420b2`. Inicio/Buscar/ficha, cuenta/favoritos/carrito y ahora direcciones, checkout4fases, pago/cotización/comprobante, pedidos/seguimiento/cancelación permitida, registro y recuperación porOTP funcionan dentro de la web. No deriva la compra a la app. [Informe, comandos y límites](WEB_COMPRA_COMPLETA.md).

**Cierre final:**27/27 UI sobre buildproducción,52core+11helper, tipos/lint monorepo, build y exclusión release aprobados;4escenarios adicionales de captura de fases,26PNG originales conSHA archivados. Auditor independiente2rondas CAMBIOS OBLIGATORIOS→APROBADO,3/3 propios y7PNG inspeccionados. Confirmación perdida recupera mismo pedido incluso recargando; comprobante válido+respuesta perdida deja1pago enverificación, confirmado0 porSQLlocal. OTP ycontraseña nueva reales enbuzónlocal. Expiración/saldo parcial incluyenDTOsintéticos de lectura, no se alteró ledger. [Evidencia](capturas/web-compra-2026-10-30/manifest.json).

**Seguridad y alcance:** API nueva `addressesForBuyer` y detalle conbuyerId filtran incluso admin; `addresses()` conserva firma anterior para no romper callbacks móviles (detectado/corregido en checkglobal). Sesión/caché/intención porcomprador. RLS yreglas financieras intactas; todo lo mutador probado exclusivamente enstacklocal, sin cambios remotos/SQL/Android/panel/iOS/APK/OTA. Fixtures de pedido propias para no agotar/reponerSKUcompartido. Recursos de exhibición sólo devprivado; release los excluye ystart exige verificación.

**Próxima acción concreta:** alojamiento Next de evaluación conHTTPS/control de acceso y revisión de Oliver en navegador real. No hay URL pública ni proveedor de despliegue configurado; no inventar enlace ni utilizar workflow del panel. Configuración de dominio/correo/retorno de proveedores y contenido/legales requieren preparación de lanzamiento. Opiniones/reclamos/paridad avanzada son ampliaciones posteriores: no afirmar paridad total. No volver a implementar checkout/auth o rediagnosticar Supabase. Devlocal3200 puede usar Marketplace+anon/opt-in para revisión; antes de tests mutadores volver a backendlocal54321.

## Web comprador · primera entrega terminada, 30 de octubre

Oliver autorizó comenzar la web integrada. `apps/storefront` Next16.4.1, puerto3200, separada de panel/Expo; comparte API/core/tokens/backend. InicioC web, Buscar con URL/filtros/paginación, fichas/variantes, login de misma cuenta, favoritos y carrito por RPC persistidos. Sesión por dispositivo/origen independiente; SSR público anónimo por petición y caché privada aislada por comprador. [Guía y límites](WEB_COMPRADOR.md).

**Validación final:**12/12 UI de build producción (también12/12dev),52unitariascore, tipos/lint monorepo y build aprobados. Estado/error,404, SSRsinJS, teclado/movimiento reducido,320/412/1440 claro/oscuro y persistencia SQL+segundo navegador. Auditor independiente2rondas: CAMBIOS OBLIGATORIOS corregidos → APROBADO para incremento local;14PNG originales ySHA archivados. Catálogo Marketplace observado sólo anónimo/lectura, operaciones mutadoras sólo stack local. No cambios de Supabase, Android/OTA, finanzas o panel.

**Fotos/seguridad:** adaptador reutiliza recursos existentes poridentidad/ruta/variante/is_demo yhash; opt-in sólo desarrollo loopback/backend aprobado. Buildrelease excluye registro/archivos/referencias comprobados; tipos no regeneran assets; `start` exige verificación y rechaza recursos privados sobrantes. Next storefront parcheado16.4.1; tres advisories previos sólo permanecen en panel anterior, bloque separado. No hosting público. Servidor de evaluación local puede usar Marketplace con Nodeproxy y opt-in; antes de suite mutadora volver a `.env.local` del backend local. Recursos de desarrollo no son un artefacto de distribución.

**Actualización posterior:** checkout, Pago/Mis pedidos y registro/recuperación ya se implementaron y validaron según el cierre superior; no reabrir su construcción. Hosting público permanece sin configurar.

## Corrección publicada · confirmación de compra, 29 de octubre

Oliver reportó blanco total y precisó que ocurre al pulsar «Confirmar pedido» en Android. Root y dos especialistas revisaron navegación/Pago y reprodujeron dos veces un fallo local relacionado: el pedido se crea pero la respuesta se pierde; el preview vacío elimina la revisión y el acceso al pedido. Blanco literal Samsung no observado. Corrección integrada: lectura por comprador+intención exactos, snapshot/clave conservados, respuestas validadas, estados explícitos y check sólo lectura/reintento estable. El checkout se aísla por cuenta. [Informe y evidencia](CORRECCION_CONFIRMACION_COMPRA_2026-10-29.md).

Validación final: 42 UI (10 nuevas + 32 de regresión), 11 unitarias del helper/52 core, tipos/lint y web/AndroidHermes aprobados. Snapshot movido a estado React tras rechazo del lint; 42 UI repetidas en `.local/compra-blanco-20261029/state-tests.log` y auditor 4/4 final APROBADO. Cinco capturas finales archivadas. Publicado EAS40999854509 Success, fuente `e34330c`/request `f23ffdc`, runtime APK5; ID `01a18af2-bd5c-7ec1-9e59-9b458a7e11f0`, grupo `4d390f5e-555d-450e-b0a2-88cdec5cede7`. Observación EAS41000103125 Success: última compatible, fuente limpia y sin rollback. Próxima acción: comprobar Código y resultado al confirmar en Samsung, sin volver a crear una compra si ya figura en Mis pedidos. La recepción física sigue sin observarse. No backend remoto, finanzas, APK o iOS.

## Entrega publicada · referencias de catálogo y compra, 28 de octubre

Oliver pidió copiar tres composiciones para Inicio/catálogo, métodos de pago y revisión de compra. Root integra; especialistas de Inicio y compra analizan y la auditora independiente revisa. Hero con foto izquierda y acción derecha, categorías con iconos y tarjetas integradas; métodos con selector a la derecha e importe base visible; revisión con imagen/importe por línea y resumen violeta adaptable. La auditora rechazó cuatro problemas de legibilidad/altura; corregidos y aprobados en web/backend local. Capturas, decisiones y límites en [informe](REDISENO_REFERENCIAS_2026-10-28.md).

**Pruebas:** 4 UI de checkout/pago + 2 de Inicio en export final, 52 unitarias core, tipos/lint monorepo, web y Android/Hermes aprobados. Batería previa 53/54; el único fallo fue tasa de prueba local vencida. El caso de compra se repitió y aprobó en el export final con dato demo local. Publicado EAS40697681395 Success, fuente `6bff554`/request `003fa12`, guard APK5; ID `01a182ba-0cf5-7d7b-97a0-5cd6475af0b4`, grupo `fcf85e39-1888-4ae0-8132-d08734635f38`. Observación EAS40698064910 confirmó última compatible, fuente limpia y sin rollback. Próxima acción: comparar con Diagnóstico en Samsung y atender observaciones concretas sin afirmar recepción física. Sin APK, iOS, backend remoto ni reglas financieras.

## Prioridad actual · catálogo y tarjeta de recientes, 28 de octubre

Oliver pidió corregir la composición rota y dar prioridad a las fotos. Tarjeta compacta y seis imágenes oficiales de referencia ya publicadas en Android preview por EAS40636637928, ID `01a180ee-7cf3-7989-9fbe-56dd90bfbf97`; observación independiente 40636914658 confirma que era la última compatible, sin rollback. La recepción en Samsung sigue sin comprobarse.

**Segundo incremento publicado:** nueve imágenes originales SHEGLAM para cuatro muestras: base (tres tonos), labial mate (tres), brillo (dos) y paleta cálida. Total de esta intervención: diez productos y quince imágenes. Una especialista comprobó en sólo lectura seis SHEGLAM, sus rutas y once variantes en el Marketplace real; SKU exacto y licencias del fabricante permanecen sin acreditar. El recurso sólo se activa para muestras del preview privado y se identifica como referencial en ficha. 26 UI distintas, tipos/lint, Hermes y auditoría independiente de 18 capturas web aprobados. [Informe](CATALOGO_OFICIAL_PREVIEW_2026-10-28.md).

**Publicación fotográfica anterior:** EAS40646525648 Success y guard APK5 aprobado, ID `01a1814a-4bcb-707e-a813-4169bf2732d0`, grupo `d4f0bb19-1d8d-4b12-98a4-b4dac570a42b`; código `a87c3ac`, solicitud `48f8dc0`. Lectura independiente EAS40646836620 Success confirma última compatible, fuente limpia y sin rollback. No afirmar recepción Samsung. Quedan sin resolver tres muestras: hub UGREEN 10 en 1 plata, cargador de auto UGREEN negro y polvo compacto translúcido SHEGLAM; evitar fotos incompatibles y verificar derechos de terceros y SKU antes de cualquier distribución pública. Sin cambios remotos, financieros, iOS o APK.

## Antecedente · integración visual del catálogo, 28 de octubre

Oliver autorizó expresamente usar las imágenes necesarias y pidió continuar el pulido general. Rama sincronizada; root integra y publica, especialistas trabajan sólo en propuestas ignoradas. Dos agentes revisaron material UGREEN/SHEGLAM y la auditora lo contrastó: cuatro imágenes oficiales UGREEN coinciden con atributos generales pero no tienen modelo exacto ni derechos de redistribución acreditados; siete fichas SHEGLAM no contienen SKU/tono y una fotografía de polvo suelto contradice la ficha de polvo compacto. No se han integrado fotos nuevas. Autorización del propietario y licencia del titular son hechos distintos, sin atribuir derechos no comprobados.

**Incremento local validado:** `ProductImage` diferencia carga y error, muestra una indicación discreta si falta/falla la imagen, explica el estado en la ficha y reintenta tras reconexión. Conserva fotos normales, sustituciones, variantes, créditos, ruta y gesto. Auditora independiente aprobó la solución en el alcance web tras corregir contraste; 21 UI, tipos/lint monorepo y export Android Hermes aprobados. [Informe y capturas](PULIDO_CATALOGO_2026-10-28.md). **Segundo incremento integrado y revisado:** tarjetas recientes con fotografía mayor, nombre más legible, precio en fila propia y favorito independiente; primera propuesta rechazada por colisión con precio largo. Se corrigió además Enter y el foco de enlaces en web. Auditoría independiente aprobada sobre el export final; 27 UI, una unitaria, tipos/lint y Hermes. Evidencia y límites en el informe. Publicado por EAS40633532412, código `477a319`/request `9202713`, ID `01a180d0-0eab-77b7-a60f-0deecff5e81c`. Observación de sólo lectura 40633808451 confirma que es la última compatible, limpia y sin rollback; recepción en Samsung aún no comprobada.

**Estado anterior:** en ese checkpoint la OTA vigente era EAS40633532412, ID `01a180d0-0eab-77b7-a60f-0deecff5e81c`; lectura independiente 40633808451 Success: última compatible, limpia y sin rollback. Antes, [EAS40631857067](https://github.com/somosoudy-design/marketplace/actions/runs/40631857067) **Success**, fuente `e3e118e`, request `65d828d`, Android preview, guard APK5 `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`. ID Android **`01a180bf-931c-7024-913b-156815835dd4`**, grupo `fdae521f-b34e-44c5-bda8-f944bd9d1572`. No está verificada su recepción en Samsung/emulador. Para confirmar la recepción en Samsung comparar Cuenta → Diagnóstico → Código con `01a180d0-0eab-77b7-a60f-0deecff5e81c`. [Experimento no aprobado de fuente ampliada](experimentos/fuente-ampliada-2026-10-28/LEEME.md): un reintento retuvo producto 14 en un cambio sintético 320→720, pero faltan precios/nombres extensos, temas, ciclos y Android. Continuar desde esas pruebas sin integrar automáticamente el parche. El anaquel no mide aún tarjetas reveladas después de deslizar horizontalmente. El APK5 histórico sigue sin descarga recuperable: no intentar de nuevo ni generar APK. Cero cambios de finanzas, iOS, backend remoto o fotos oficiales en esta entrega.

**Estado anterior del 28 de octubre:** móvil publicado entonces en Android `preview`: [EAS40633532412](https://github.com/somosoudy-design/marketplace/actions/runs/40633532412), código funcional `477a319`, runtime exacto de APK5. ID Android **`01a180d0-0eab-77b7-a60f-0deecff5e81c`**, grupo `213707fb-07ce-46a1-a95a-f24b35f5c5ae`, indicado en la anotación de EAS. La recepción en Samsung o emulador no está comprobada. Panel publicado y recibido en https://kora-panel.expo.app: fuente `2cb5801`, comprobación de deployment y alias [40436798559](https://github.com/somosoudy-design/marketplace/actions/runs/40436798559) aprobada en CI. Faltan fotografías verificadas de13 productos/18 variantes; ninguna nueva en este bloque.

## Trabajo en curso · pulido visual del 27 de octubre

Oliver pidió mejorar jerarquía, distribución, tamaños, coherencia y microinteracciones en el ecosistema. Dirección Electric Violet y presentación comercial sin avisos Demo se conservan. La rama está sincronizada; cuatro especialistas trabajan en lectura/propuestas/revisión, root es el único integrador y publicador.

**Checkpoint editor de vendedor:** etiquetas visuales asociadas a variante, precio, inventario y SKU cuando el espacio es estrecho; consulta por ancho real de la tarjeta, no sólo pantalla. SKU usa ancho completo cuando hace falta. Fotos conservan dos miniaturas a320; sus acciones tienen objetivos de44 px sin solaparse y foco visible. Control de añadir imagen también tiene objetivo44 y foco. Un test integrado local de persistencia/segundo guardado pasó, con etiquetas/controles a320 y375 y raíz de fuente12. QA visual inspeccionó la primera integración; revisar el ajuste final de objetivos antes de publicar. Este checkpoint aún no despliega el panel.

**Checkpoint visual validado localmente:** panel con etiquetas de variante, importes que caben, menú con foco, tablas desplazables y campo/Guardar simultáneamente visibles en inventario. La auditora rechazó dos iteraciones de inventario; la final pasó 8 escenarios independientes y 4 pruebas de regresión a320. Fuente panel `2cb5801`, solicitud Hosting separada `dd30a51`; resultado pendiente. Móvil con marca separada sólo cuando coincide con el prefijo real, pie de carrito compacto, indicadores de galería contrastados y movimiento reducido; 15 UI distintas, 2 unitarias de marca y export Android Hermes aprobados. Capturas originales/hash y detalle en [PULIDO_VISUAL_2026-10-27.md](PULIDO_VISUAL_2026-10-27.md). Son pruebas web/locales, no recepción Android ni fotografías nuevas.

**Siguiente paso:** verificar en el Samsung el ID de Diagnóstico arriba sin atribuir recepción automática. Hosting y OTA están publicados y sus CI aprobados. Auditora independiente aprobó carrito/ficha y panel en web, Buscar sólo a texto normal. El emulador sigue bloqueado por la desaparición del APK5 histórico en EAS: no intentar la URL de nuevo ni generar APK; no afirmar recepción nativa. Fotos13productos/18variantes siguen pendientes de material exacto autorizado, no se han renovado en esta sesión. En texto web simulado al160% persiste truncamiento de modelos, disponibilidad y navegación a320. Se preparó y **rechazó** una propuesta aislada: oculta el «6» en «6 en 1» y pierde la posición al cambiar columnas. [Experimento, evidencia y próxima acción exacta](experimentos/fuente-ampliada-2026-10-27/LEEME.md); no aplicar el parche archivado ni atribuir simulación a Android.

## Trabajo en curso · equipo coordinado del26 de octubre

Oliver autoriza catálogo, experiencia móvil y paneles de administración/ventas con publicación incremental validada. Root es el único escritor e integrador. Seis especialistas reales trabajan mediante lectura, parches ignorados y revisión independiente.

**Directriz vigente del propietario:** presentación comercial normal y coherente, sin etiquetas Demo, avisos del entorno ni explicaciones técnicas repetidas en el recorrido de compra. Metadata `is_demo`, permisos, moderación y controles comerciales se conservan. Diagnóstico guarda el contexto técnico; fuentes y licencias de imágenes quedan disponibles bajo demanda. No autoriza inventar ventas, cambiar reglas financieras o presentar generaciones como fotografías auténticas.

**Panel cerrado y recibido:** código `1480274`, build `40410656172.1`, deployment `5zogil9zbb`. Admin muestra carga/error/reintento reales y evita desbordamiento. Vendedor reconcilia IDs, reintenta escrituras parciales conocidas sin duplicarlas y separa borradores por tienda. Ocho UI sobre export estático,28 unitarias admin y auditor APROBADO. La escritura sigue siendo secuencial, sin garantía de atomicidad o recuperación tras una respuesta perdida/recarga.

La publicación EAS40410656172 terminó, pero su primer check falló mientras el alias no entregaba el marcador. Una lectura posterior confirmó el mismo release, sin republicar ni reasignar. EAS convierte XFO a CSP: se corrigió un falso negativo del verificador manteniendo CSP efectiva `frame-ancestors 'none'` obligatoria, otros headers y rechazo de duplicados conflictivos.24 tests aprobados. La comprobación40414613732 acredita22/22 rutas, JavaScript,404real, seguridad y mismo SHA/build en deployment+alias. [Evidencia](capturas/equipo-2026-10-26/panel/recepcion-hosting.json). **No repetir este diagnóstico ni publicación.**

**Móvil publicado, recepción nativa pendiente:** carrito distingue productos/unidades/entregas, precio unitario e importe; errores de cantidad/eliminación pertenecen a la operación y variante correctas. Reputación admite reflujo. Presentación comercial privada y galería conservan fotos nuevas de Storage; página activa/créditos siguen el desplazamiento y no se atribuye un fallback incorrectamente.15 UI(7 de carrito/reputación+6 de galería/comercial+2 de tiendas),25 unitarias, tipos/lint monorepo y export AndroidHermes aprobados. Auditor visual APROBADO:38PNG nuevos y40normales anteriores, con hashes.126originales archivados en [evidencia móvil](capturas/equipo-2026-10-26/movil/LEEME.md).

EAS40413225725 publicó Androidpreview y comprobó runtime APK5 `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`. No hay nuevoAPK, iOS, cambios nativos, pagos, BCV, SQL o datos remotos. Las comparaciones de voz usan DTO locales idénticos; sus UUID no corresponden al registro fotográfico remoto, de modo que ilustraciones Storage antiguas pueden conservar texto incrustado. Esas capturas no acreditan renovar fotos ni recepción Android.

**Recepción Android bloqueada y cerrada como tal:** revisión50/[40416237632](https://github.com/somosoudy-design/marketplace/actions/runs/40416237632), fuente `435b404`, no pudo descargar el APK5 histórico. EAS validó UUID completo `d1d10c28-1d9e-4123-8487-602dc10b9710`, runtime/paquete/commit/versionCode exactos y caducidad del enlace el 24oct04:08:34UTC. Una sola consulta fresca de `applicationArchiveUrl` y descarga devolvió404. Cero instalaciones, flujos o capturas Android: no afirmar recepción. No afecta la validez de la app instalada ni exige reinstalar. [Evidencia y límites](capturas/equipo-2026-10-26/android-recepcion/LEEME.md).

La lectura OTA40416237747 observó ID/grupo/source/runtime exactos, última compatiblepreview y rollbackfalse. EASmarca dirtytrue: la salida JSON se creaba en el repo antes de calcular gitstatus, suficiente para ese indicador. Root lo reprodujo y corrigió para futuras publicaciones en `b434cb9`(RUNNER_TEMP, guardlimpio y notices deID); no se declara limpio el estado histórico ni se republica JSidéntico. Helper de observación mantiene ese rechazo, sin esconder el dato.

**Próxima acción exacta:** no repetir diagnósticos Supabase/Hosting,15 UI/126capturas o descarga caducada. Conservar autorización de publicación incremental. Primero, obtener material fotográfico exacto/autorizado según paquete13/18 o incorporar incidencias concretas del Samsung sobre esta OTA. Para recepción emulador hace falta una copia autorizada del mismo APK5 de otro almacén, sin compilar otro. Después de recuperarla, ejecutar únicamente19/20 claro/oscuro yOS1/1,6, comparar elIDnuevo en Diagnóstico y revisar capturas reales. Si se publica código nuevo en otra sesión, actualizar fuente esperada del helper de observación; está fijada a8233df7. Todo el código móvil HEAD coincide con la fuente publicada; no hay funcionalidades móviles sin publicar.

**Catálogo:** registro38/38 intacto.30 referencias renovadas no son30fotografías auténticas:25 generaciones y5 derivados CC. Dos agentes descartaron imágenes de baja calidad, modelos parecidos o permisos sin confirmar. Cero fotos nuevas integradas en esta ronda. Trece productos/18 variantes necesitan material exacto autorizado; [paquete de recepción](catalogo-exhibicion/recepcion-2026-10-26/LEEME.md). No otra infraestructura ni investigación genérica. La galería ya permite las futuras fotos propias del vendedor sin ocultarlas por carecer de mapping. [Informe semanal](ENTREGA_SEMANAL_2026-10-26.md).

## Bloque cerrado — checkout progresivo publicado y recibido

Oliver solicita una decisión por fase después del carrito. Implementado sobre `/checkout`: **Dirección → Entregas (una por vez) → Plan → Revisión y confirmación**. Dirección primero por dependencia real del envío/costo/calendario; al final se revisa y puede cambiarse. Un responsable escribe; UX, comercio y auditor revisan independientemente. No se reconstruye el recorrido ni se cambian reglas financieras.

Código funcional1737f16 y corrección de Pago0ca7699 íntegramente publicados: fase activa única, progreso, foco/scroll, Atrás por decisiones y selección conservada. Dirección efectiva reconcilia envíos; tarifa/plan retirados vuelven a su fase con explicación. Confirmación sólo al final, snapshot de dirección/envíos/plan y una intención estable ante doble activación/reintento. Guard web temprano en `lib/checkout-navigation.ts`, sólo con checkout enfocado. Pago vuelve a consultar el pedido al montar y bloquea cotizar hasta dato vigente y conexión; la prueba detectó/corrigió una copia persistida anterior al pago pendiente, sin modificar métodos, cálculos o SQL.

**Verificación cerrada:**40casos UI distintos aprobados (31 iniciales + compra completa recuperada +8 de Pago), tipos/lint monorepo y export web/Android Hermes.44PNG originales/hash44/44: antes/después con idénticos productos/envíos/importe, claro/oscuro320/412 y fuenteCSS1,6. Auditor visual y comercio aprueban; no repetir esta validación sin cambios materiales.

**Publicación y recepción reales:** [EAS40057075911](https://github.com/somosoudy-design/marketplace/actions/runs/40057075911), fuente0ca7699, guard exacto APK5/publicar/resultado Success. [Android40057284410](https://github.com/somosoudy-design/marketplace/actions/runs/40057284410), fuente dacf455/revisión47, flujos17/18 en Android15, claro/oscuro y OS1/1,6: **4/4 sin reintentos**. Los cuatro diagnósticos muestran la OTA arriba, canalpreview/runtime `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`, Marketplace114/129/137/104ms y visitante.16JPG derivados de CI copiados byte a byte/hash16/16, cuatro de instalación excluidos, desde `ci/capturas@40bcebb20c1010fba4e459f0597ddb2054288a62`. Auditor nativo independiente APROBADO. No compras, cuentas, cotizaciones o pagos remotos; no APK nuevo, iOS o configuración nativa.

**Límite y próxima acción exacta:** la compra autenticada se probó en web con backend local; Android acredita recepción/acceso visitante, no compra autenticada física ni TalkBack. En el Samsung de Oliver, comprobar Diagnóstico/Código arriba y recorrer carrito con dos tiendas → dirección → cada entrega → plan → revisión; cambiar dirección desde revisión y volver sin perder selección. Puede detenerse antes de confirmar para no crear un pedido remoto. Si informa una incidencia, reproducir ese estado en `tests/app-e2e/tests/checkout-progressive.spec.ts` o `purchase.spec.ts`; no repetir auditoría global/publicación cerrada. Las13fotos de marca siguen pendientes de material autorizado; esta misión no las sustituye ni las declara resueltas.

Informe y evidencia: [CHECKOUT_PROGRESIVO_2026-10-24.md](CHECKOUT_PROGRESIVO_2026-10-24.md), [comparación web](capturas/checkout-progresivo-2026-10-24/LEEME.md), [manifiesto nativo](capturas/checkout-progresivo-2026-10-24/native/evidencia.json).

## Bloque anterior cerrado — catálogo; 13 muestras pendientes de material

**Publicado y recibido:** EAS40051620927 Success/fuente7f4c556, guard exacto APK5. Android40051872738 Success/sourcecb647bf/revisión46, flujos15/16 claro/oscuro normal/OS1,6,4/4 sin reintentos. Cuatro diagnósticos confirman la nueva OTA indicada arriba, preview/runtime `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`, Marketplace212/244/169/158ms y visitante. Cuarenta JPG derivados de CI copiados sin más edición/hash40/40 desde `ci/capturas@611a5db855e6c333a4a3af8eeac58e7051fb52d6`; cuatro de instalación excluidos. No atribuir recepción al Samsung físico sin su evidencia. [Manifiesto nativo](capturas/estudio-cc-2026-10-24/native/evidencia.json).

Oliver prioriza imágenes; StoreChip/carrito se posponen. Este bloque renueva cinco referencias con seis derivados de estudio CC: UGREEN lector, UGREEN25845, SamsungEP-T4510 kit/solo, Anker y StarTech. Se conservan los25productos/32imágenes anteriores. UUID, datos, is_demo y condiciones comerciales intactos; vista exclusiva de pruebas y crédito de edición generativa/autor/licencia. Código funcional `69dcac5` incluido íntegramente en7f4c556. Tipos/lint/web/Hermes, seis UI finales y ocho unitarias aprobados.60PNG antes/después/variantes,60hashes y0desbordamientos; capturas prematuras descartadas y corregidas. [Informe](catalogo-exhibicion/ESTUDIO_CC_2026-10-24.md).

**Auditor independiente final web: APROBADO publicar.** Revisó28posteriores+4validaciones, cuatro anteriores representativas,60/60hashes y6/6bytes de archivos Android; créditos/aislamiento/variantes correctos, sin P1/P2 nuevas del alcance. No más rondas web.

**Dictamen independiente final nativo: APROBADO.** Inspeccionó40JPG y40pares de hashes, cuatro diagnósticos y ambos temas/escalas. Fotografías, Samsungkit/solo y carrito coherentes; crédito completo legible en OS1,6. La captura Solo clara normal está parcialmente desplazada tras swipe; otras vistas y miniaturas muestran el recurso íntegro. Sin P1/P2 nuevas de este lote, sin afirmar accesibilidad global o recepción física.

**Próxima acción exacta:** resolver identidad/SKU/tonos y material autorizado de las13muestras de [este paquete concreto](catalogo-exhibicion/RECURSOS_PENDIENTES_2026-10-24.md), usando las referencias existentes. No volver a diagnosticar Supabase, descargar lo ya disponible, generar productos de marca por parecido o repetir pruebas/capturas/publicación cerradas. Faltan requisitos del material; la autorización de OTA ya está vigente. Todo el código móvil actual está publicado. StoreChip/carrito siguen en backlog como UX secundario, sin nuevas modificaciones en este bloque.

SeisUGREEN/sieteSHEGLAM siguen sin modelo/tono o permiso acreditados; DJI no demo conserva foto existente. Dos agentes cerraron investigación acotada usando fuentes previas, sin imágenes nuevas descargadas ni backend. No volver a presentar25/44como catálogo completo, ni afirmar que estos cinco más ya están en el teléfono.

### Entregas anteriores cerradas

**No repetir la implementación, las pruebas ni la publicación ya cerradas.** Ficha: EAS `40045652185` **Success**, fuente `19a1329`; recepción Android `40045853547` **Success**, solicitud revisión 45/fuente `0608286`, flujos `13-ficha-seleccion` y `14-ficha-seleccion-texto`, **4/4 sin reintentos**. Los cuatro diagnósticos ejecutan la última OTA indicada arriba, preview, runtime exacto `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`, Marketplace responde 344/229/306/261 ms, sin sesión. No se acredita aún recepción física de esta nueva versión en Samsung.

La ficha integra «Tu selección», un resumen fijo de variante/cantidad/precio por unidad del DTO y Editar que vuelve al selector medido con foco. Vendedor antes de condiciones. Durante guardado se bloquean edición y envíos concurrentes; cambiar selección retira la confirmación anterior. Variantes largas hacen reflujo. Android reserva una sola vez el área de estado con superficie del tema; skeleton y restauración al volver incluidos. No nuevo modal, cálculos, backend, configuración nativa o trabajo iOS.

**Validación local final:** tipos/lint y web/Android Hermes correctos; ocho pruebas UI específicas aprobadas tras el último ajuste. Enter → foco en encabezado → Tab a variante; selector completo por encima de barra; cantidad máxima, precio unitario, guardado lento/doble pulsación, agotado y texto grande web. Veinte PNG con hashes únicos: dieciséis comparables normales (320/412, ambos temas), cuatro de destino/estrés. El fixture largo/precio distinto y fuente web no son datos remotos ni prueba OS. Auditor web y especialista comercial **APROBADO**. Android comprueba Arena/2 unidades, 89 USD por unidad, carrito 178 USD, regreso y contraste de sistema restaurado al volver a Inicio. Treinta y seis JPG derivados de CI copiados sin otra edición, hashes 36/36, origen inmutable `ci/capturas@bba2bc6b3f7aee600f759b475d853f2d5d5763d2`. [Informe](FICHA_SELECCION_2026-10-24.md), [evidencia nativa](capturas/ficha-seleccion-2026-10-24/native/evidencia.json).

**Dictamen nativo independiente: APROBADO** para selección/compra contextual y contraste. Auditor inspeccionó los36JPG y sus hashes/dimensiones; confirmó OTA, destino visual de Editar, Arena/2, precio unitario/carrito, regreso y reloj. Se cierra la P2 de contraste observada. No se declara ausencia global de P2 ni accesibilidad completa: persiste el recorte preexistente descrito abajo.

**Próxima acción exacta:** corregir primero la altura fija18 de la línea auxiliar de `apps/mobile/src/components/catalog/StoreCard.tsx:82`, `StoreChip`: «Aún sin opiniones» se recorta con fuente Android OS1,6, ambos temas; comparar con los estados03/04 conservados y cubrir tienda con/sin opiniones. El componente es idéntico al baseline73f5b99; no lo causó la nueva barra. Después, carrito como revisión compacta de varias líneas/dos unidades, aclarando precio unitario frente a importe de línea con DTO existentes. Capturar primero; no tocar cálculos, checkout, pagos ni sincronización sin reproducción. No repetir publicación ni pruebas de ficha/catálogo. Todo el código móvil actual ya está en la última OTA.

Oliver pide trabajo continuo y avances visibles, sin preguntas rutinarias. La autorización para Android preview/APK 5 sigue vigente después de validación. **No significa permiso de uso de fotografías de terceros.** Android es el dispositivo correcto; iOS está pospuesto.

## Catálogo original — publicado y recibido, no regenerar

**25 productos genéricos / 32 imágenes originales generadas / 2,84 MB**, siete colores adicionales. No fotografías auténticas de fabricantes. Registro existente ampliado por UUID/ruta/variante, sin datos comerciales nuevos. Incluye avisos por pantalla y explicaciones específicas en ficha; mantiene `is_demo`, moderación y protecciones comerciales/sanitarias. Preview Android y backend Marketplace exclusivamente; web sólo loopback; producción/iOS desactivados. DTO sin estado demo se corrobora por consulta pública reutilizada: carga/error/false/ruta o variante cambiada conserva Storage. Resumen de pedidos sin UUID/variante conserva imagen del servidor. Personalización existente conservada.

Primera OTA **`01a16b40-71a9-7bce-9e05-29cf30866e11`**, 24oct 00:12 UTC / 23oct 20:12 Venezuela. EAS `40043643824` Success/`04b384c`; recepción Android `40043939016` Success/`b4d70b9`, **4/4 sin reintentos**, 12-catálogo + 09-OS1,6, ambos temas. Auditor abrió los 24 JPG de flujos y comprobó hashes, diagnóstico y colores; **recepción nativa APROBADA**. Son derivados de CI, no PNG originales. [Informe y cobertura](catalogo-exhibicion/GENERADOS_2026-10-23.md), [evidencia](capturas/catalogo-generado-2026-10-24/native/evidencia.json). La segunda OTA conserva este lote.

Pruebas del catálogo: 26 unitarias, 20 casos UI únicos finales, tipos/lint y web/Android Hermes aprobados; veinticuatro capturas comparables antes/después 320/412 claro/oscuro. Dos capturas prematuras y una representación dental insuficiente fueron rechazadas y corregidas. Los agentes de arte/catálogo revisaron los 32 originales; root fue único escritor. Canvas/Canva no disponible; ImageGen realmente usado. Ficha posterior guiada por Product Design, recurso exacto documentado en su informe.

**Límite pendiente:** inventario comprobado de 44 productos / 43 demo. Las **19 referencias de marca** requieren sustitución profesional con modelo/variante y uso acreditados; no afirmar 44/44. Los originales oficiales locales sin permiso siguen fuera de Git/OTA. No repetir diagnóstico de Supabase ni investigación/descargas ya terminadas. No se acredita recepción en el Samsung de Oliver ni checkout autenticado nuevo por las pruebas de visitante.

**Siguiente bloque recomendado, tras cerrar recepción de ficha:** carrito como revisión comercial compacta: reproducir dos unidades y varias líneas, comprobar claridad de precio unitario frente a importe de línea, variante, disponibilidad y acciones. Usar DTO existentes y capturas reales antes/después; no crear cálculos, tocar checkout, backend o pagos. Hipótesis de persistencia local aún sin reproducir no debe darse por fallo demostrado ni provocar cambios de sincronización de cuenta sin prueba. Mantener BCV como prioridad crítica separada.

Los apartados siguientes son antecedentes. Las instrucciones y estados actuales de arriba prevalecen donde una próxima acción histórica ya quedó resuelta.

## Incremento Inicio real — publicado y recibido en Android

Oliver confirma que no percibe avances recientes. Se verificó que después de `aa9510a` sólo se habían añadido documentación/pruebas; la recepción física de aquella OTA está comprobada y no explica la falta de cambio en Inicio. No republicar código idéntico ni pedir otro diagnóstico.

**Incremento implementado y publicado:** apertura de producto real dentro de C, elegida entre mercancía publicada/no demo/tienda activa/foto normal del backend/comprable. Consulta pública `newest`, primera página, sin UUID fijo ni pertenencia ficticia a colecciones. El backend actual ofrece DJI Mic 3; «Ver producto» abre su ficha. Todas las colecciones permanecen accesibles; se excluye el producto de la primera comparación y del feed repetido. Aviso de pruebas y restricciones comerciales conservados. Se retira de Inicio la prioridad artificial de las seis fotos documentales que Oliver rechazó; no se incluyen originales oficiales sin permiso.

**Validación final:** tipos/lint sin advertencias,22unitarias,12UI finales y exportaciones web/AndroidHermes aprobadas.12capturas nuevas412/320claro/oscuro: antes/despuésInicio y ficha. Banda320/306 y primeras fotos425/411 (412/320); dos tarjetas completas. Auditor exigió excluir precio cero/no finito y respuesta reciente tras fallo: corregidos/probados. Director UX y auditor APROBADO visual web, con límite explícito de catálogo fotográfico incompleto. Informe/evidencia [INICIO_REAL_2026-10-23.md](INICIO_REAL_2026-10-23.md). Director UX consultó Product Design index/audit/user-context/preflight/framework; no Canvas disponible.

**Catálogo paralelo:** siete originales SHEGLAM descargados e inspeccionados1340×1785, sólo bajo `.local/arte-20261023/catalogo-restante`;0correspondencias aprobadas/0permisos de redistribución. GET CDN200 comprobado, ya no esperar aplicación de aquel borrador. Samsung403/Anker404/StarTech403 en prueba única; sin reintentos.

**Recepción Android:** run40004177228/fuentef9fe1a1,08+09,4/4sinreintentos; normal y fuenteOS1,6 en claro/oscuro. Diagnósticos originales muestran nueva OTA/canal/runtime correctos y Marketplace responde257/285ms en normales; portada DJI visible y destino/regreso comprobados.24PNG/hash24/24 recuperados del artefacto12524101560 mediante run40007057660 Success, rama inmutable `ci/evidencia-40007057660@589fc143ec7fd0436e1c92eb37c098a8fb01a7e5`;12PNG representativos copiados sin editar a `capturas/inicio-real-2026-10-23/native/`. El workflow original se canceló sólo después de recuperar su evidencia: su paso de pruebas sí terminó Success, el publicador posterior llevaba más de10min atascado. No repetir pruebas/OTA por esa cancelación. Auditor independiente nativo APROBADO tras24PNG/24hashes, sin P1/P2 nuevos deHome. Persiste P2 preexistente de ficha oscura: reloj/iconos blancos sobre fotos claras; no se corrigió en este bloque.

**Trabajo en curso:** ninguno pendiente de este incremento. Código publicado y recepción en emulador comprobada; revisión física de esta nueva versión por Oliver aún no observada.

**Próxima acción exacta:** siguiente bloque pequeño del comprador: corregir contraste de barra de estado sobre galería clara en ficha oscura (`apps/mobile/src/app/product/[id].tsx` y gestión compartida deStatusBar), conservando retornoHome y configuración nativa. Reproducir primero con DJI/SHEGLAM claro/oscuro/OS1,6; capturar antes/después, tipos/lint/pruebas focalizadas, auditor y publicación preview/APK5 con guard. No afirmar que este fallo ya se resolvió. Catálogo paralelo continúa con SKU/tono/composición/permisos de originales ya obtenidos (seis SHEGLAM pendientes, polvo rechazado,0mappings/0permisos), sin repetir investigación/descargas. No hay código móvil pendiente de publicar; no republicar idéntico código ni pedir otra confirmación rutinaria. Sin APK/config nativa/backend/finanzas/iOS.


## Autorización vigente — publicar cada avance validado

Oliver instruye: **«No esperes confirmación, actualiza todos los avances para ir viendo en la aplicación directamente»**. Publicación progresiva autorizada en Android **preview**, compatible con APK 5, después de pruebas/revisión/guard de runtime y con comprobación de recepción. No volver a solicitar aprobación rutinaria de diseño o publicación para cada bloque del alcance comprador/catálogo. Mantener commits, push y continuidad; no generar APK ni modificar configuración nativa, finanzas o servicios remotos por este permiso.

Comprobación anterior a este incremento: EAS39972699874 continuaba Success y `git diff aa9510a HEAD -- apps/mobile packages` entonces estaba vacío. En aquel momento todo el código estaba en la OTA física confirmada; los commits posteriores hasta el incremento Inicio sólo incorporaban pruebas/evidencia/documentación. No se publica idéntico código como un avance nuevo. Los originales oficiales locales aún no cumplen correspondencia/permiso para incorporarlos al lote distribuible: la autorización de publicación de Oliver ya está resuelta, esas condiciones del material siguen pendientes.

## Compra publicada — recepción confirmada en emulador y Samsung

Oliver indica que no ve los cambios en el teléfono y valora positivamente el acabado profesional de productos. Se continúa la autorización de entrega progresiva en su APK 5: publicar únicamente las mejoras funcionales ya revisadas y probadas (36 casos locales, tipos/lint/web/Android Hermes), conservando las imágenes distribuibles existentes. No interpretar su valoración visual como permiso de redistribución del nuevo packshot oficial.

EAS `39972699874` terminó Success, fuente `aa9510a`: proyecto, perfil preview, Firebase, guard exacto `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`, publicación y resultado aprobados. Recepción real en emulador Android 15/revisión 42/run `39973330513`, fuente `b945400`: **2/2 claro/oscuro sin reintentos**, flujo `11-compra-revisada`. Ficha/compartir/copiar, conservar/Atrás/quitar producto, acceso desde carrito/pago y regreso. Ambos diagnósticos muestran OTA **`01a1693d-60d9-7183-a309-92769e4ea219`**, publicada 23oct14:49UTC (10:49Caracas), preview/runtime exactos, Marketplace responde y sesión cifrada. Auditor independiente examinó14capturas de flujos: APROBADO, sin P1/P2 del recorrido. Checkout autenticado/métodos siguen probados localmente, no en este emulador visitante.

Evidencia [COMPRA_ANDROID_2026-10-23.json](COMPRA_ANDROID_2026-10-23.json),14JPG nativos sin edición en `capturas/calidad-2026-10-23/android/`, hashes idénticos al origen inmutable `ci/capturas@9c64c933f3d3dae70d84a3c07136ff6769844e0f`. Captura inicial de instalación con ANR del Pixel Launcher excluida de evidencia aceptada; no fue cierre de la app y los flujos posteriores no tienen ese diálogo. Los logs Actions no son descargables por la política cloud; ID leído de diagnósticos originales, sin inventar grupo EAS ni fecha exacta con segundos.

**Recepción física confirmada por evidencia del propietario:** Oliver envió fotografía de su diagnóstico. Samsung/API36, canal preview, runtime exacto APK5 y OTA `01a1693d-60d9-7183-a309-92769e4ea219`, publicada23oct14:49UTC, Marketplace responde1266ms, sesión cifrada y cuenta con sesión. No se almacena esa foto personal en Git público. Esto acredita la versión ejecutada en su teléfono; no equivale a prueba física completa del checkout o aprobación visual del recorrido. Se informó a Oliver: la OTA cambia carrito/checkout/ficha pero conserva las fotografías anteriores; los packshots nuevos siguen locales. No otra publicación, reinstalación, borrado ni diagnóstico repetido de recepción.

**Catálogo: primer bloque de39restantes cerrado.** `catalog_art` preparó siete originales UGREEN para seis referencias, siete originales SHEGLAM descargados e inspeccionados (CDN200 confirmado),25genéricos con identidad faltante y cuatro imágenes DJI existentes inspeccionadas. `catalog_review` revisó originales UGREEN/datos en dos rondas: referencias locales/metadatos únicamente;0mappings/0permisos/0nuevas imágenes enapp.55SKUdemo+1vacío en56variantes de39UUID, comprobación administrativa acotadaREADONLY sin valores privados ni cambios. No repetir investigación/descargas hechas. Fuentes/metadatos sanitizados y siguiente bloque en [catalogo-exhibicion/AMPLIACION_2026-10-23.md](catalogo-exhibicion/AMPLIACION_2026-10-23.md); originales solo ignorados `.local/arte-20261023/catalogo-restante`.

**Continuidad del catálogo:** el CDN SHEGLAM ya funciona; no repetir aplicación del borrador ni las descargas. Obtener/confirmar modelo/tono y base de redistribución de las referencias del paquete. No asignar65958como variante25208 ni90314al25845; no repetir retoques de fotos amateur. Luego integrar lote autorizado mediante infraestructura existente, comparar en app, probar y publicar preview/APK5 sin otra confirmación rutinaria. La pregunta anterior fotos/carrito-checkout/diseño general queda como orientación opcional: no frenar trabajo autorizado esperando respuesta. No diagnosticar otra vez recepción ni republicar código idéntico.

## Base del incremento — calidad de la app real antes de publicar

El siguiente registro describe las pruebas y el cierre de código previos a la OTA. Su publicación y recepción posteriores constan arriba; no volver a tratar este incremento como pendiente de publicar.

Base `b1e79a1`, sincronizada. Auditoría Product Design sobre capturas nuevas claro/oscuro y revisión independiente. Primer bloque: pago distingue sesión/carga/pedido sin acceso, recupera métodos fallidos; confirmaciones sensibles bloquean cierre durante solicitud; compartir producto usa enlace real y copia recuperable.10/10 pruebas nuevas finales,2/2 compartir tienda, tipos/lint móvil aprobados. Cuatro pruebas rojas previas reproducen fallos de la versión anterior. Se liberaron reservas de fixtures locales propias y se añadió limpieza automática; sin cambiar stock manualmente ni datos remotos.

**Bloque2 implementado:** carrito compacto/grupos reales/retirada confirmada con rollback; checkout envíos resumidos con hoja de opciones, producto/variante/cantidad, bloqueo de ediciones durante creación y error de refresco que impide confirmar; ficha galería cuadrada/skeleton coherente y encargo sin promesa universal. Altura real de barras adapta scroll; Escape web durante apertura corregido.22/22 finales, tipos/lint/web.26capturas antes/después y medidas en `docs/capturas/calidad-2026-10-23/`.

**Imágenes — corrección del propietario:** descarta fuentes amateur/documentales y sus retoques, aunque sean licenciadas. No integrar recorteUGREEN/AnkerAI. Agentes obtuvieron dos packshots oficialesSKU50706, solo referencia local mientras se aclara redistribución; no alterar modelo de otros productos para encajar fotos. Antecedente: esos dominios estaban en borrador; comprobación posterior acotada Samsung403/Anker404/StarTech403 y CDN SHEGLAM200. No inferir que toda la red esté lista ni repetir reintentos. No Canvas/Canva disponible, ImageGen sí utilizado y derivados rechazados.

**Cierre:** auditor ronda2 APROBADO para incremento local, P1/P2 resueltos. Android/Hermes final exportado (HBC5,9MB, fuente funcional130d041, incluye singular), sin emulador/teléfono o guard exactoAPK5 nuevos. Buscar singular probado2/2; enlace de tienda3er caso adicional; cobertura consolidada36casos únicos, sin inflar repeticiones. Comparación fotográfica4grupos/18PNG web reales aceptados tras rechazar capturas durante transición. Un packshot oficial en referencia local, cero oficiales nuevos en paquete distribuible verificado por hash. Evidencia `calidad-marketplace-2026-10-23.json`.

**Continuidad fotográfica actual:** consultar el paquete y la revisión independiente en `catalogo-exhibicion/AMPLIACION_2026-10-23.md`. Siete originales SHEGLAM ya descargados/revisados; falta identidad exacta/tono/composición y permiso de uso. No repetir descargas, retoques amateur ni infraestructura. El incremento de Inicio publicado y su recepción están registrados al comienzo de este documento; no volver a tratar la compra anterior como pendiente de publicar. BCV y Mi tienda quedan separados.

## Antecedente — V4 comprador, revisión de Oliver

Esta propuesta es un antecedente de diseño. La autorización posterior de mejora general ya produjo el incremento sobre la app real descrito arriba, publicado el 23 de octubre. No volver a tratar todo el trabajo de compra como un prototipo sin integrar ni repetir su implementación.

Oliver rechazó ambas propuestas V3 por acabado y composición; aportó referencia de catálogo/ficha/carrito. No implementarlas ni tratarlas como aprobadas. Se conserva su fuente histórica. Nuevo incremento `docs/experiencia-v4/`: una dirección Electric Violet, comprador únicamente, prototipo aislado sin API.

**Resultado:** Inicio/Buscar/ficha/carrito/favoritos/checkout/pago/seguimiento conectados. Buscar reúne categoría/contador/filtro/orden en una barra; primer producto a131px. Carrito integra fotografía/variante/precio/cantidad por tienda; primera fotografía a163,39px frente302,50 deV3A y277,16 deV3B. Fotografías88×104 en412px frente64×72; dos completas y resumen a la vista. Entrega y revisión fusionadas; ambos envíos4+4 y productos51=total59 antesdecrear. Compromiso junto al botón, pago después. Referencia/comprobante y en verificación separados de confirmado. Datos y aritmética del prototipo son ficticios; no reutilizarlos como regla financiera.

**Evidencia:**36capturas originales412/320 claro/oscuro y6V3 recién capturadas; comparison.html/README.md/evidence.json/design-qa.md. FuenteV3 del repo, no sitioWork: acceso al enlace devolvióCONNECT403. Ocho grupos de verificaciones aprobados conPlaywright/Chromium local; ceroerroresJS/redexterna/desbordamiento documentomain en casos ejecutados. HTML único `.local/diseno-v4/HAYAZGO-comprar.html` (~1,77MB), imágenes/fuentes/iconos/licencias integrados, recorrido probado con red offline después de cargaHTTP local. file:// denegado por política del navegador gestionado, no probado en Samsung ni publicado enSites.

**Revisión independiente:** release_auditor examinó capturas y comparaciones; exigió títulos13px en320, encuadre completo lectorUGREEN y eliminar snackbar redundante de resultado. Corregidos y revisados de nuevo; dictamen LISTA PARA REVISIÓN DE OLIVER, sin nuevas objeciones de este incremento. No equivale a aprobación comercial final. Product Design index/audit/get-context/user-context/image-to-code consultados; preflight sin contexto guardado; límites del recurso compartido no resuelto documentados. No ImageGen/Figma o investigación fingida.

**Límites:** fotos autorizadas documentales, no estudio; cuotas/anticipos elegibles, variantes múltiples/encargo/agotado, sesión/errores remotos y fuenteOS/TalkBack requieren variantes y validación antes de implementación nativa. No vendedor, appExpo, backend/SQL/precios/tasas o pagos modificados. Sin OTA/APK/iOS/production. C del APK permanece. No republicar por aprobación del auditor.

**Próxima acción exacta:** Oliver revisa V4 (HTML descargable y comparación). Si acepta la dirección, completar variantes comerciales de checkout con contratos actuales y proponer el primer incremento nativo; si rechaza, corregir la pantalla/composición señalada. No empezar integración en la app ni publicar automáticamente. Reproducir: activar `/workspace/.onboarding/env.sh`, servir raíz del repo en8098 con `tests/app-e2e/serve.mjs`, ejecutar `node docs/experiencia-v4/verify.cjs` y `python3 docs/experiencia-v4/build-download.py`. No rehacer diagnósticos BCV/vendedor/fotografías cerrados.

## Entrega visual — cinco modelos, seis fotografías autorizadas

Se reemplazaron las referencias UGREEN sin permiso por fotografías reales de Wikimedia Commons con licencias CC BY, CC BY-SA o CC0: Samsung EP-T4510 (dos fotografías), Anker PowerCore 10.000, UGREEN lector SD USB-A/USB-C, StarTech ST7300U3M y UGREEN cargador de carro 25845. Archivos integrados en `apps/mobile/assets/catalog-exhibition`, registro Metro y créditos visibles en las fichas. Procedencia, licencia y hashes en `catalogo-exhibicion/lote-02-autorizado.json`. Ningún packshot oficial sin permiso fue distribuido.

Cinco UUID demo actualizados en títulos, marca, descripción y variantes para corresponder a las fotografías. Transacción remota guardada; precios, existencias y actividad idénticos antes/después, `is_demo=true`. Sin cambios en tienda, funciones financieras, esquema o dependencias. La presentación privada prioriza fotos en Inicio C, muestra únicamente fotos autorizadas en sus galerías y oculta badges Demo repetidos, conservando el aviso de pruebas. Otros productos fuera de estos cinco mantienen sus recursos anteriores.

Validación: preparador 3/3, recursos 4/4, typecheck/lint móvil y exportaciones web/Android Hermes aprobadas, seis WebP incluidos. Playwright 2/2 claro/oscuro para Inicio C, resultados reales de Buscar, cinco fichas y créditos. Publicación **Android preview** aprobada por EAS run38642215601, fuente `69f1c45`, grupo `72ffe95f-d27a-481a-889c-9de9a4c1305c`, 2026-10-14 21:43 UTC. Guard runtime APK5 exacto: `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`. Sin APK nuevo, production o iOS.

**Recepción real confirmada:** revisión41/run38642731907 Success, 2/2 claro/oscuro sin reintentos. Diagnóstico al reabrir y capturas finales coinciden: OTA `01a13c5e-f303-7822-acda-7ce771cf4db2`, preview, runtime APK5 exacto, backend Marketplace responde. Revisión visual de 24 capturas nativas: Inicio C, Buscar para cada modelo, cinco fichas y recepción en ambos temas. Fotos, colores, créditos y aviso de pruebas visibles; sin badges Demo repetitivos. Evidencia `catalogo-exhibicion/entrega-android-2026-10-14.json`, origen inmutable ci/capturas `8497754a36dc72b85bef86adeb915ba564f91a63`; cuatro capturas representativas versionadas.

**Trabajo en curso:** ninguno en esta entrega. **Próxima acción:** Oliver abre APK5 conectado, espera la descarga y vuelve a cerrar/abrir para recibir las fotografías en Samsung. Recepción física aún no observada; no repetir publicación/auditoría general ni modificar BCV o Mi tienda.

## BCV/VES — DESPLEGADO Y VERIFICADO (2026-10-14,16:48 Venezuela)

**Criterio de éxito cumplido en servidor:** `create_payment_quote` por PostgREST conJWT comprador devuelveHTTP200 para Pago Móvil y transferencia. Base25USD →21.947,50Bs; tasa877,90, fuente`dolarapi_oficial`, Fecha Valor14oct00:00Caracas, respaldo explícito/no manual. Evidencia `BCV_VES_DESPLIEGUE_2026-10-14.json`; informe `BCV_VES_CORRECCION.md`.

Oliver autorizó explícitamente desplegar BCV/VES en Marketplace sin cobros. Fuente`2a7265e`; migración20261014202228 aplicadaHTTP201, `rates-sync`/`panel-api` ACTIVE/v2 conJWT false/true conservados. No otra migración, tienda, precios/redondeo/fórmulas/stock, APK u OTA. Mi tienda sigue activada; no volver a tocarla.

Causa corregida: `current_rate` vencía por horas corridas la Fecha Valor del viernes en fines de semana/feriados. Ahora usa calendario bancario2026 verificado y fecha efectiva Caracas; guarda próxima Fecha Valor sin usarla antes de vigencia, excluye snapshots futuros y rechaza fechas inventadas. TLS seguro conservado; BCV directo sigueUnknownIssuer, respaldo vigente funciona. Cloud necesita www.bcv.org.ve/bcv.org.ve yve.dolarapi.com para pruebas directas; no se reintentaron conexiones bloqueadas.

Validación:20/20 BCV,46/46 pagos/precios/permisos/BCV sobre paquete exacto,52/52 core,18/18 funciones,12/12 E2E,6/6 guardas/reintento, typecheck/lint. Reversión SQL ejecutada en clon con21/21 pagos/precios aprobados; mantiene exclusión de futuro y no borra datos. Suite amplia113/114: único fallo de búsqueda también ocurre con funciones originales; investigación detenida, fuera de este bloque.

Prueba remota real: comprador/pedido demo temporales y obligación25USD, sin productos ni fulfillment. Ambas cotizaciones200, estadoopen, importe correcto; saldo pagado0,0pagos/ledger. Todas las fixtures limpiadas y confirmado0usuarios/pedidos/cotizaciones/pagos. No se invocaron cobros ni revisión. No atribuir esta prueba a Android físico.

**Próxima acción:** Oliver abre un pedido pendiente, vuelve a seleccionar Pago Móvil/transferencia y solicita monto nuevo. No requiere actualización móvil. No repetir despliegue/auditoría general ni investigación de búsqueda. Antes de terminar2026 cargar calendario bancario2027 verificado; fecha desconocida falla de forma segura. Otros pendientes solo dentro de sus autorizaciones/condiciones existentes; cinco fotografías siguen evaluación local sin permiso de distribución.

## Dónde está el trabajo

| Dato | Valor |
|---|---|
| Repositorio | https://github.com/somosoudy-design/marketplace (público: nunca subir secretos) |
| Rama compartida | `claude/marketplace-v1` (todos los agentes trabajan aquí; ver `AGENTS.md`) |
| PR | #1 en borrador hacia `main` (`main` solo tiene el README inicial; no fusionar sin Oliver) |
| Última publicación | Compra funcional `130d041`, solicitud `aa9510a`; EAS `39972699874` Success. OTA `01a1693d-60d9-7183-a309-92769e4ea219` recibida en Android15/run39973330513,2/2 |
| Plan vigente | Inicio C conservado; mejoras de compra implementadas en la app real y publicadas; fotografías oficiales nuevas solo locales |
| Objetivo actual | Ampliar catálogo fotográfico profesional por lotes; Oliver revisa visualmente compra ya recibida en Samsung |
| Panel publicado | **https://kora-panel.expo.app** (EAS Hosting; cuentas reales del proyecto de pruebas, no las demo locales) |
| Respaldo extra | `/mnt/project-files/marketplace` (copia del repo y bundle; solo existe en el proyecto de Claude) |

## Última entrega funcional cerrada — Mi tienda ACTIVADA

Oliver autorizó explícitamente **«SIII»** a las dos migraciones y pruebas controladas. Paquete exacto SHA2567bebd4d2a99bda38a2b71f700a6f6cb0022f7f074ea4781de7d45aebc7c23ebd ejecutado UNA vez vía Management API en Marketplace; HTTP201, catalog_supported/orders_supported=true. Ambas versiones registradas:20261011172600/20261011174200; total esperado28. No reejecutar migración ni pedir aprobación otra vez.

**Operación comprobada:** 12/12 casos SQL remotos con fixtures UUID nuevas: creación y reintento sin duplicados; edición/stock/pausa; fallo atómico sin edición parcial; perfil de tienda propio/ajeno; aislamiento vendedor y catálogo privado; admin real/revisión preservada; detalle por tienda/id; bloqueo sin pago; preparación/despacho/guía/historial/duplicados/estados admin/saldo; comprador y visitante denegados. Las escrituras/lecturas se verificaron dentro de una transacción revertida. No se comprometieron cambios de productos/pedidos reales ni se realizaron/revisaron pagos; secuencias pueden dejar huecos, sin filas de fixture persistentes.

Cuatro RPC existentes en servidor, editor INVOKER/detalle DEFINER, anon sin EXECUTE y authenticated/service_role habilitados. REST readiness pasó de404 a401/42501 para anon, según grants. Otra conexión confirmó mismos conteos originales (44productos,63variantes,104imágenes,5tiendas,31pedidos,35entregas,6pagos) y hashes de advance_fulfillment/set_product_costs intactos. Evidencia sanitizada `docs/mi-tienda-activacion-2026-10-14.json`. Auditor independiente APROBADO tras exigir asserts NULL-safe y12 resultados explícitos; corregidos antes de ejecutar.

**Android:** no OTA necesaria. Pantallas publicadas consultan readiness con staleTime0/refetchOnMount always; Oliver debe volver a entrar Cuenta→Mi tienda. Backend verificado; sesión/formularios/guardado confirmado en Samsung físico aún por comprobar. No atribuir estas pruebas SQL a Android nativo.

**Próxima acción exacta:** aplicar el borrador guardado de configuración del entorno Codex que añade `bcv.org.ve`, `www.bcv.org.ve`, `crt.sh` conservando lo existente. Requiere revisión/publicación en la configuración del entorno; no es una publicación de la app ni cambio Supabase. El acceso cloud recibió CONNECT403 antes de TLS: distinto del UnknownIssuer observado en Edge. Tras disponer del sitio, verificar cadena/CA real sin desactivar validación, preparar corrección TLS y separación publicación/observación/Fecha Valor, probar vigencia/futuro/fines de semana/Caracas. Presentar diff exacto antes del despliegue financiero y pedir autorización específica; no heredar permiso de Mi tienda. PostgreSQL local existente arrancado sin reset/seed/migraciones para pruebas posteriores. No se ha modificado código financiero ni afirmado solución TLS.

**Catálogo: resultado local adicional cerrado.** Cinco PNG oficiales candidatos obtenidos por Codex, integrados temporalmente mediante registro existente; dos exports WEB solo loopback y44 capturas comparables InicioC/Buscar/resultados/cinco fichas claro/oscuro412/320, regreso conservaUGREEN. Auditor independiente APROBADO para evaluación local tras recapturar320 esperando resultados reales. Recursos principales coherentes entre tarjetas/ficha; resto de galerías originales. Datos/variantes/modelos no se retocaron para aparentar correspondencia (65W/30W gris vs Blanco, cable pack2, power100W/hub206 candidatos). Directorio ignorado `.local/catalog-exhibition/evaluacion-cinco-20261014/`, comparación autocontenida `comparacion.html`; procedencia y límites en `CATALOGO_EXHIBICION.md` y JSON sin imágenes. Registro compartido restaurado vacío; cero imágenes en Git/OTA. Permiso de redistribución y correspondencia comercial aún pendientes; no prueba Android ni cinco fotografías de cámara verificadas. No devolver búsqueda al propietario. iOS pospuesto, sin APK o cambios de InicioC.

## Histórico CAT-EXH-01 — parada bajo instrucción anterior

Oliver autorizó una primera entrega **de cinco** fotografías, empezando UGREEN, y publicación Android preview condicional a derechos/pruebas/runtime APK5. Investigación acotada realizada con dos agentes reales de lectura, raíz único escritor. Supabase no se volvió a diagnosticar. Siete fichas oficiales/JSON comprobados HTTP200 para cinco productos, pero **0/5 correspondencias catálogo–SKU y 0/5 licencias OTA/repo aprobadas**. Los términos US §5.2 permiten uso personal/no transferible y prohíben redistribución; no se descargó/integró material sin autorización. Auditor independiente verificó fuente y emitió **RECHAZADO/BLOQUEADO para el lote**, sin objeciones a parar.

**Entrega concreta:** `docs/catalogo-exhibicion/CINCO_FOTOS_DESDE_PC.md`, tabla de cinco productos, candidatos/SKU, variantes por confirmar y UUID/ruta conservados; evidencia `referencias-ugreen-cinco.json`. Originales propios o autorizados + SKU/modelo/color/enchufe/largo/puertos permiten desbloquearlo. No asumir que 65W es10334, powerbank100W/130W, cablepack2, hub206/Pro106 o30WUKBlanco por título/parecido. Los candidatos no se escribieron como mappings del catálogo.

**Resultado real:** 0 fotos integradas; registro vacío y capa desactivada, misma OTA C. Sin cambios de app/infraestructura, backend/datos/migraciones, finanzas o dependencias. Sin comparaciones nuevas Inicio/Buscar/ficha, exportación o recepción Android del lote; no reutilizar capturas anteriores como prueba. Product Design index/audit consultados, no auditoría visual ejecutada sin material utilizable.

**Próxima acción exacta:** recibir cinco originales del paquete documentado y su permiso/SKU, revisar material y completar únicamente sus entradas en lote-01.json. Ajustar mínimo del preparador de12–15 a5 como adaptación puntual al alcance, sin reconstruirlo; generar assets/registro con la infraestructura existente. Comparar InicioC/Buscar/ficha claros/oscuros, mantener aviso Entorno de pruebas e is_demo/guardas. Verificar runtime APK5 y publicar **solo Android preview**, ya autorizado si cumple las condiciones; comprobar recepción real en emulador. No pedir nueva autorización OTA rutinaria para estas cinco ni publicar antes de material aprobado. Si continúan sin originales utilizables, esperar al propietario en vez de otra investigación general.

## Último bloque cerrado — Supabase conectado y diagnosticado, sin activación

**Conexión recuperada:** token personal ya vinculado al gestor seguro, disponible en el entorno y usado solo en memoria hacia Management API. GET confirma **Marketplace / mimnotafmfasvwrclxan / ACTIVE_HEALTHY**. Las referencias anteriores a 401/token ausente están resueltas; no volver a pedir credenciales. Ejecutamos en Linux cloud, sin acceso a la PC física; CLI instalada, sin necesidad de link, service_role o contraseña DB. No se consultó el otro proyecto.

**Diagnóstico remoto desde las 14:44, Venezuela:** 26 migraciones aplicadas de 28 locales; **20261011172600_seller_product_editor y 20261011174200_seller_fulfillment_detail ausentes**, igual que seller_save_product/seller_editor_ready/seller_fulfillment_detail/seller_orders_ready en pg_proc. Ya no es una hipótesis de caché; no repetir la implementación móvil. Paquete exacto de activación existente todavía NO ejecutado.

**BCV crítica:** cron rates activo, otras tres fuentes ok, BCV directo falla **invalid peer certificate: UnknownIssuer** en las tres respuestas más recientes; 12 respuestas muestran fallo por certificado. 0 filas de BCV directo y 0 tasas futuras. A las 14:48, USD/VES 877,90 desde DolarAPI de respaldo, USDT/VES 1.012,00 y USD/USDT 1,0011. Snapshot 3 válido hasta 15oct 07:40 Venezuela; políticas y hashes financieros comprobados. No cambiar cifras, cálculos o vigencia en este diagnóstico.

**Servicios/permisos:** 7 cron activos, todos con succeeded en 24 horas; HTTP 200 no equivale a todas las fuentes sanas. Cuatro Edge ACTIVE/v1, incluida assets-mirror. 5 buckets, RLS activo y 21 políticas con hashes iguales al stack local. La política con nombre catalog **sí cubre stores** y controla tienda/carpeta; sospecha de ausencia de permiso descartada. Upload autenticado y aislamiento/persistencia remotos no se probaron. 44 productos/43 demo/1 no demo; 104 filas de imágenes, 100 rutas demo/4 otras, sin certificar derechos. PayPal/Binance Pay desactivados; métodos manuales habilitados.

**Evidencia/validación:** informe `docs/DIAGNOSTICO_SUPABASE_2026-10-14.md` y JSON sanitizado. READ ONLY real confirmado (`supabase_read_only_user`, transaction_read_only:on); SQL inicial base validado localmente; scripts finales completos ejecutados contra remoto con READ ONLY, incluidos cron/net. PostgreSQL local no estaba disponible al intentar repetir la versión final; no se reinició/resetó el stack. Un RPC SQL fue denegado al rol readonly; anon REST funciona, no se ampliaron grants. Scripts de diagnóstico ajustados para esa limitación y extracción segura de errores BCV. Sin escrituras de negocio, migraciones, compras, pagos, uploads, APK ni EAS. No repetir suites generales.

**Publicación solicitada después:** este bloque no produjo cambios móviles visibles; no se hizo una OTA de documentación ni se activó backend como efecto implícito. APK5 recibe Android preview, no production. Última OTA C permanece 01a13354-e5fd-70f0-90bc-feec7f425a03.

**Próxima tarea exacta:** revisar el informe con Oliver; comenzar por investigar cadena TLS/confianza del runtime y preparar localmente corrección mínima BCV con casos de Fecha Valor/hoy/mañana/Caracas/stale. Presentar el cambio antes de desplegar. Después autorizar y aplicar exclusivamente las dos migraciones de vendedor ya ensayadas, con sus guards y revisión de moderación; no db push general/seed. Este diagnóstico no autoriza cambios remotos, pagos o publicación fotográfica sin derechos.

## Último bloque cerrado — preparación de catálogo; fotografías pendientes

**Preparación cerrada (checkpoints `9ccc6e3`, `4225185`; cierre `40d37ea`):** 15 productos y fichas identificados por lecturas públicas sin admin. UUID/ruta originales, variantes y galerías verificadas; modelos oficiales no identificados todavía. Capa privada por ID/ruta y fallback normal, desactivada por defecto; registro vacío. `is_demo`, precios, disponibilidad, moderación y guardas comerciales intactos. Guard de promoción cruza árbol/registro/manifiesto del commit inmutable antes de APIs.

**Validación:** política4/4, selección/promoción9/9, tipos/lint global aprobados. UI existente Inicio/ficha23/23 + presentación final habitual8/8/privada8/8 =39 focalizadas, sin reintentos. Capturas prematuras rechazadas por auditor y recapturadas con query/fuentes/imágenes estabilizadas; 14 privadas finales revisadas, 12 comparables PNG originales versionadas. Auditor **APROBADO infraestructura**, no lote. Web habitual restaurada; Hermes Android5,9MB con perfil preview/backend Marketplace, 41 recursos de dependencias y0fotosexhibición. Native/runtimeexacto no verificado; no OTA ni APK.

**Bloqueo actualizado el 14 de octubre:** UGREEN responde HTTP 200, a diferencia del CONNECT403 de la sesión anterior. No se volvieron a comprobar todos los otros fabricantes/CDN/Wikimedia; no asumir que siguen bloqueados ni que ya están accesibles. Siguen faltando modelos exactos, fotografías originales y permisos de distribución. **0 fotografías obtenidas/0 licencias/0 modelos confirmados: la entrega fotográfica NO está terminada.** Informe `docs/CATALOGO_EXHIBICION.md`, selección `docs/catalogo-exhibicion/lote-01.json`, evidencia/inventario en el mismo directorio. Solo raíz escribió; catálogo/artdirección y auditor trabajaron de lectura. WIP anteriores cierran únicamente preparación; no revertir ni repetir C.

**Próxima acción fotográfica vigente:** la instrucción posterior de Oliver reduce el primer incremento a cinco. Seguir `docs/catalogo-exhibicion/CINCO_FOTOS_DESDE_PC.md` y el bloque superior; red UGREEN ya comprobada, no repetir diagnóstico o infraestructura. Autorización Android preview condicional recibida; originales/modelos/permisos todavía pendientes.

## Última entrega cerrada — C publicada; revisión física del propietario

**C cerrada:** Oliver eligió continuidad marca→búsqueda→editorial y después autorizó sustituir/publicar su portada. Una banda fullwidth sin tarjeta exterior integra la apertura; categorías puente y cuatro recomendaciones contiguas después. B queda histórica. Leyenda/Demo/SKU/precio/CTA y assets del catálogo reales conservados; no ImageGen en producción. Tipos/lint, UI31/31 finales y web/AndroidHermes5,9MB aprobados; código `ef44048`, cierre `1a37860`. WIP ef44048 supersedido por cierre; no código incompleto activo.

**Medidas y calidad:** banda normal web316/319px a412/320, primeras fotos421/424, dos completas. C original raster395,58px a412, diferencia79,58 (~20%); frente a app publicada anterior el catálogo adelanta solo8px, mejora principal estructural. CSS1,6 crece sin recortes pero no es OS. Cinco contrastes sólidos ≥6,88:1. Informe `docs/C_EDITORIAL_REFINADA.md`, comparación `docs/diseno-v2/c-refinada/comparacion.html`. Product Design audit/ideate/framework real; fuente seleccionada C y referencias existentes. Auditor/UX/ecommerce APROBADO ronda1 web/código y ronda2 nativa; sin objeciones C. Único escritor raíz.

**Publicación y recepción exactas:** EAS `ad41160` / run `38342356897` **Success**, guardAPK5 exacto aprobado03:35:15UTC; Android preview publicado2026-10-13 **03:36 UTC**. Android40 source `637d60e` / run `38342591484` **Success,4/4 sin reintentos**. Diagnóstico: **`01a13354-e5fd-70f0-90bc-feec7f425a03`**, preview, runtime `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`, backend Marketplace responde/sesión cifrada. Veintidós JPEG originales/hashes en `docs/capturas/c-editorial/android`; fuente inmutable `ci/capturas` SHA `9e99b968620a7ece34131e4f6a9bc978e63c0c39`.

**OS1,6 real:** leyenda y SKU fullwidth, precio/CTA completos, una columna e Inicio sin abreviar. Buscador persistente funcional; colección/categoría/ficha/regreso/favorito visitante/carrito/Buscar comprobados. Reloj claro sobre violeta y restaurado oscuro al salir a colección clara; no afirmar contraste perfecto de todas las fichas. Samsung físico/TalkBack/fluidez pendientes del propietario; no compras/pagos remotos ni telemetría persistida verificados.

**Próxima acción exacta:** Oliver revisa su Samsung y da nuevas instrucciones. No repetir implementación, pruebas generales o publicación. Si autoriza continuar, siguiente incremento de Inicio2B (descubrimiento finito/colecciones/Retoma/tiendas) conserva C; extensión a Buscar/ficha/carrito es posterior y no impone header violeta gigante. Observación ficha oscura/reloj blanco sobre foto clara documentada para su etapa, no modificar ahora. Sin iOS/APK/production/backend/finanzas/vendedor; BCV/SQL vendedor separados. No otra EAS automática.

## Hitos de la Directriz maestra 02

| Hito | Qué es | Estado |
|---|---|---|
| A | Instalar en el Android físico de Oliver | Hecho: APK 4 instalado en su Samsung (2026-10-09 ~20:40Z) |
| B | Catálogo remoto visible y acceso (registro con código) | Hecho: catálogo demo cargado; registro con código probado; registro sin confirmación para testers observado activo el 2026-10-09 22:40Z |
| C | Inicio nuevo e identidad Electric Violet | Hecho y publicado por EAS Update: Inicio de tienda, 20 pantallas revisadas en claro y oscuro, logos de tiendas, panel con la misma tipografía y marca. Identidad nativa violeta en APK 5; Frente A V2 publicado |
| D | Rediseño del recorrido comercial completo | En curso: selector de pago rediseñado y publicado. Ficha, carrito, checkout, cuotas y seguimiento revisados en web; carrito visitante validado V2 en Android. Checkout con cuenta/cuotas/seguimiento esperan revisión actual Android (`PENDIENTES.md` 1.3) |
| E | Validación integral | En curso: V2 visitante en APK 5, claro/oscuro, 6/6 (un reintento). Recorrido con cuenta anterior en revisión 20; no repetido en V2. Teléfono físico pendiente |

## Qué funciona hoy (verificado)

- **Mi tienda operativa (local + OTA APK 5, 2026-10-11):** perfil/fotos, catálogo y acciones de entrega con persistencia/
  permisos/errores/aislamiento reales; UI 42/42 + último pase operativo 20/20, DB 31/31, core 50/50, tipos/lint,
  web/Hermes y visual claro/oscuro. OTA `01a12c4b` publicada 18:48 UTC, Android visitante 2/2;
  dos migraciones remotas sin verificar. Paquete exclusivo probado 8/8 y permisos/persistencia 24/24 local.
  Fuente 5a3b884; informe: `docs/MI_TIENDA_OPERATIVA.md`. VEN-01A debajo es el antecedente publicado de lectura.

- **VEN-01A (local, 2026-10-11):** Mi tienda nativa desde Cuenta, roles/pertenencias reales, selector de
  tiendas, resumen, catálogo paginado, entregas recibidas y configuración solo consulta; panel avanzado
  conservado. Comprador/admin multirrol con pedidos compradores propios. UI 22/22, permisos 6/6,
  núcleo 50/50, tipos/lint, web/Android JS y revisión visual claro/oscuro aprobados. Publicado en preview,
  run 38156171005/fuente `2d00f96`; guard APK 5 aprobado. Android 15, revisión 35/run 38156560856:
  visitante **2/2**, ambos temas, sin reintentos; OTA `01a12bd4-1483-7096-b0c2-de39d35f4c15` de
  16:38 UTC comprobada. **Teléfono físico no conectado.** Detalle: `docs/VEN-01A.md`.
- Backend del proyecto de pruebas en Supabase, comprobado con el conector el 2026-10-09 22:00Z: 23 migraciones
  aplicadas (las mismas 23 de `supabase/migrations`), funciones `rates-sync` y `push-dispatch` activas (versión 1,
  con la validación del token de tareas), 6 trabajos de `pg_cron`, última tasa leída 21:30Z, 43 productos
  demo, 1 usuario (Oliver) y 2 pedidos de prueba.
- Histórico APK 4 en el teléfono de Oliver: canal `preview`, runtime `a4682c83…` (no recibe los updates de APK 5). La
  sesión cifrada en Android quedó corregida en la actualización del 2026-10-09 21:14Z: el emulador Android 15
  con el APK 4 dice «Sesión cifrada: sí» después de reabrir. En un teléfono real todavía no se ha comprobado.
- Últimas actualizaciones publicadas al APK 4 (todas con el runtime `a4682c83…`): sesión corregida, registro
  sin código cuando el proyecto lo permite, etiquetas legibles sobre fotos en oscuro, selector de pago nuevo.
- Tarjetas de producto simplificadas (pedido de Oliver del 2026-10-10 12:57Z, commit `1e3ca57`): solo imagen,
  nombre en una línea con puntos suspensivos y precio; descuento y «Quedan N» discretos arriba a la izquierda de la
  foto. Tienda, disponibilidad y entrega siguen en la ficha. Publicado al APK 5 por EAS Update (runtime sin cambios).
- Selección del método de pago más simple (pedido de Oliver del 2026-10-10 13:17Z): lista compacta con icono, nombre
  y selector (`RadioRow`, el mismo de las opciones de envío); al elegir un método se abre «Pagarás ≈ monto» con la
  conversión o el descuento, la comisión y la nota del método. Los límites siguen en la fila. Mismos cálculos de
  estimación que antes; el monto exacto sigue saliendo de la cotización del servidor. Publicado al APK 5.
- Ficha de producto más clara (pedido de Oliver del 2026-10-10 14:17Z, commit `e18f794`): un solo precio principal
  (con el anterior tachado si hay oferta); sin la píldora de Zelle/USDT ni la línea en bolívares, que se ven al
  elegir el método al pagar; sin «Disponible» fijo: solo se muestra el estado cuando no es el normal («Agotado» en
  una etiqueta sólida con el precio en gris; «Por encargo» o «En camino» con el plazo corto) o «Quedan N». El plazo
  y la fecha estimada pasaron a la fila «Entrega»; «Opiniones» vacía es una línea. Sin cambios de cálculos, carrito
  ni base de datos. Publicado al APK 5 por EAS Update.
- Tiendas: compartir e insignias (pedido de Oliver del 2026-10-10 14:36Z, commit `096828d`, detalle en
  `docs/INSIGNIAS_TIENDAS.md`). La página de cada tienda tiene «Compartir» con el enlace, el menú nativo y «Copiar
  enlace»; el enlace es `/tienda/<slug>` y, sin dominio propio todavía, en la app es `kora://tienda/<slug>` (abre esa
  tienda en la app instalada; sin la app no abre). Insignia reutilizable (`StoreBadge`): dorada para la tienda de la
  plataforma (`kind = 'platform'`, hoy solo «Kora»); la verificada (morada) y la asociada (gris) están diseñadas pero
  ninguna tienda las muestra porque no existe el dato. Se quitó «Vendedor verificado», que salía en todas las tiendas.
  Sin migraciones. Publicado al APK 5 por EAS Update.
- Foto de perfil (pedido de Oliver del 2026-10-10 15:09Z): en Cuenta, tocar la foto (o las iniciales) abre la
  galería con recorte cuadrado y compresión; se previsualiza y se guarda con «Usar esta foto» o se descarta con
  «Cancelar»; con foto, la hoja permite cambiarla o quitarla (vuelven las iniciales). Se guarda en un bucket privado
  nuevo `avatars` (3 MB, JPG/PNG/WebP), una carpeta por usuario; solo el dueño la lee, sube o borra, y el perfil solo
  puede apuntar a su carpeta (migración `20261010151906_avatars`, aplicada en el proyecto de pruebas y comprobada con
  roles simulados). `profiles.avatar_path` ya existía. `expo-image-picker` ya está en el APK 5: basta EAS Update.
  En el emulador Android 15 (revisión 30, run 38064708597), el APK 5 con la actualización `01a1266c` abre el
  selector de fotos de Android desde Cuenta y vuelve sin cambios al cerrarlo. Elegir y guardar una foto real en un
  teléfono queda para la prueba de Oliver.
- **Frente A V2 terminado** (2026-10-10): tarjetas integradas, cabecera con avisos/carrito reales,
  Favoritos en Cuenta/productos, barra Inicio · Buscar · Carrito · Cuenta expandible e Inicio refinado.
  App local 52 + 1 omisión, Android 15 APK 5 claro/oscuro 6/6 (un reintento), capturas comparativas y axe AA.
  EAS preview run 38079470216 y production run 38080468671 **Success**; mismo paquete validado/runtime APK 5.
  Production grupo `92b6bef2-56e7-4a3e-8012-40c030c48434`; inventario EAS: **0 builds production compatibles**.
  APK 5 recibe por preview. Detalle/pruebas/límites: `docs/FRENTE_A_V2.md`. Sin APK nuevo ni servicios alterados.
- UX-04 (HAYAZGO, Frente A, 2026-10-10): barra **Inicio · Buscar · Carrito · Cuenta**; catálogo existente
  `/explore` con encabezado Buscar; retirado el botón contiguo de filtros de Inicio que abría el mismo destino.
  Se conservan filtros, categorías, Favoritos y contexto. Pruebas locales y revisión visual claras/oscuras
  cerradas. Publicado al APK 5 por EAS Update desde `0a34aae`,
  [run 38072209661](https://github.com/somosoudy-design/marketplace/actions/runs/38072209661) en verde;
  guard de runtime `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba` superado antes de publicar. Falta revisión de Oliver.
- APK 5 (build `d1d10c28`, runtime `eb5ed117…`), en el emulador Android 15 de GitHub Actions el 2026-10-10 (revisión
  20, run 38027029394): se instala encima del APK 4, recibe EAS Update, «atrás» de Android vuelve a la pantalla
  anterior, y un aviso push real («Pedido P-… recibido») llega por `push-dispatch`, Expo y Firebase, y al tocarlo
  abre el pedido. Recibo de Expo «ok» (entregado a Firebase). Capturas en
  `/mnt/project-files/marketplace/telefono/capturas-apk5/`.
- Preparación iOS anterior (`264112b`): core 50/50 y comprador web 40/40; tipos/lint aprobados. Corrección actual: guardas/verificador 11/11, verificación nativa de archivos y tipos/lint aprobados. No equivale a probar el arranque en iPhone.

## Mejora de UI/UX (hecha el 2026-10-10)

Pedido de Oliver del 2026-10-10 01:30Z: perfeccionar la app sin rediseñarla ni cambiar la identidad, por hitos, con
commit y push al cerrar cada uno y publicación solo por EAS Update compatible con el APK 4 (un APK nuevo, solo con
su autorización). Restricciones: no tocar el motor de precios, ni iOS, ni Firebase, ni agregar funciones al panel,
ni borrar datos demo, ni hacer la interfaz más compacta.

| Hito | Qué | Estado |
|---|---|---|
| 1 | Navegación, Favoritos y accesos al panel | Hecho: cuatro pestañas con nombre (Inicio, Explorar, Carrito, Cuenta); Favoritos es una pantalla aparte que se abre con el corazón junto a la campana del Inicio y desde Cuenta; los accesos «Panel de vendedor» y «Administración» abren https://kora-panel.expo.app (la variable `EXPO_PUBLIC_PANEL_URL` no estaba en el perfil `preview`; va en `UPDATE_ONLY_ENV` del workflow de actualizaciones porque `eas.json` cambia la huella). Runtime sin cambios (`a4682c83…`). En el emulador (APK 4 con la actualización): Favoritos abre bien y el recorrido con cuenta pasó, pero «atrás» de Android cierra la app en vez de volver (desde Favoritos, la ficha o iniciar sesión). Causa nativa comprobada, no de esta mejora: ver «Errores conocidos». La flecha de Favoritos sí vuelve a Inicio |
| 2 | Fichas de producto y presentación comercial | Hecho en código y pruebas web (la píldora de divisas y la línea de bolívares salieron de la ficha el 2026-10-10 14:29Z, ver arriba): marca sobre el título; precio principal con descuento si hay precio anterior; precio especial con Zelle/USDT como píldora verde; bolívares en una línea discreta que abre «Precios y tasa de cambio» (ahora explica el precio en divisas); nota de demostración compacta; cada opción con su precio cuando difieren; tarjeta «Vendido por» con reputación; «Características» y descripción larga plegada; barra con «Agregar» y «Comprar» (agrega y abre el carrito, sin duplicar si ya se agregó). Fórmulas sin tocar |
| 3 | Opiniones y calificaciones más visibles (sin reconstruir el sistema) | Hecho y publicado al APK 4 (actualización de `45f62a0`): la sección «Opiniones» siempre está en la ficha (con «Aún no hay opiniones de este producto» cuando no hay) y dice quién puede opinar; «Calificar tu compra» en la ficha para quien recibió ese producto y no lo calificó; arriba del pedido entregado, «¿Qué tal te llegó?» con «Calificar»; «Compra verificada» con ícono y la respuesta de la tienda en un bloque con su nombre. Sin cambios en la base de datos (consulta nueva `reviews.deliveredItems` con las reglas de acceso existentes) |
| 4 | Preguntas y respuestas | Evaluado, sin implementar en la app: responder exige una pantalla nueva de vendedor, y Oliver pidió no agregar funciones al panel ni botones que no funcionen. Diseño listo y la decisión que falta en `docs/PREGUNTAS_Y_RESPUESTAS.md` |
| 5 | Pulido visual y validación en Android; informe de 7 puntos a Oliver | Hecho en parte: el cambio de bolívares a divisas pesa menos (píldora «con Zelle/USDT», línea de bolívares discreta, «Cómo calculamos los montos» y «Ver cálculo» al pagar, tiempo del monto con unidades), publicado con el hito 3. Emulador (revisión 15): recorrido con cuenta, ficha, Favoritos y flecha de Favoritos bien. Informe enviado a Oliver |

## Antecedentes de implementación (cerrados)

**Entrega 01 — terminada, publicada y verificada en emulador, 2026-10-12.** Buscar compacto: buscador/herramientas fijos, categoría en conteo mantiene contexto al desplazar; categorías subrayadas sin cápsulas, Filtrar/Ordenar agrupados; hoja precio/disponibilidad con borrador, aplicar/cancelar/reset y contratos existentes. Tarjetas compartidas radio10/foto4:5/precio16/nombre1línea; corazón19/superficie28/táctil44 sin sombra/círculo oscuro; estados no normales visibles y demo honesto. Mini/skeleton/fade reducido coherentes.

**29/29 pruebas focalizadas sobre fuente actual**, claro/oscuro/320, teclado/reduced motion, borradores/RPC/contextos/regreso/scroll/favoritos reales locales, estados controlados y skeleton sin salto. Tipos/lint mobile aprobados. Capturas antes16 +4scroll recapturadas desde snapshot baeb39d tras rechazo de4 tomas; 20 capturas después/10 extras, Hermes final y axe0 infracciones/0 incompletas en8 vistas aprobados. Pruebas anteriores fallaron por teclado, selector amplio, race de debounce y reinicios paralelos del stack local; corregidos/concentrados en un único proceso, no reset ni datos remotos. EASpreview38297286778 Success, fuentece9b960/móvil d945797; guard APK5 aprobado, publicado2026-10-12 19:24:48UTC. Android38/run38297634332 Success, fuente8fe9731;07 ambos temas **2/2 sin reintentos**,14 capturas nativas revisadas y OTA `01a13193-1f3f-7f61-8fc6-90f2fa12e20d` de19:24UTC recibida, preview/runtime APK5/backend responde/sesión cifrada. No recepción en S24 afirmada; Oliver debe revisar diseño y TalkBack/fuentes/fluidez. No Entrega02.

**Cierre técnico del antecedente global:** EAS 38291282048 Success, APK 5 preview. Android revisión37/run38292016113: 4/6 recorridos pasaron; 06-global-ux falla en ambos temas porque el enlace `kora://explore` deja Inicio (captura real), antes de probar los filtros. No afirmar 6/6. La nueva prueba entrará por la pestaña real Buscar. Recepción física confirmada por Oliver; evaluación visual negativa origina esta entrega.


**Antecedente 2026-10-12 · UX global publicada; Oliver solicita rediseño visual significativo.**
Base edae062; fuente c17f22f. Recuperación de catálogo/contextos, targets 44 px, CTA adaptable/con texto
al cargar, foco/campos/errores, hojas/galería accesibles, grupos Cuenta/filas y reflujo de precio-cantidad.
Regresión consolidada 115 aprobadas + 1 omisión conocida; últimos pases 40/40 y 34/34 sobre afectados,
núcleo 50/50, tipos/lint/web/Android Hermes aprobados. axe 0 infracciones en 16 vistas, contraste 22/22
mínimo 4.78; 58 capturas antes + 58 después revisadas, imágenes/8 pasos en REVISION_GLOBAL_UX.md.
Solo datos demo locales, stock agotado de fixture repuesto 20 unidades sin reset; sin cambio de cálculos.
EAS preview 38291282048/fuente68a0881 Success, guard APK 5 aprobado, publicado 2026-10-12 18:31 UTC. Android37 4/6, entrada de 06-global-ux falló; recepción física confirmada por Oliver, evaluación visual negativa. No APK/iOS/panel/backend remoto/finanzas.
No repetir este pulido global; continuar Entrega 01, descrita arriba.

**Publicación autorizada y validación visitante Android terminadas.** Oliver pidió «Publícala primero para revisar en mi teléfono y mientras reviso continúa si tienes pendientes».
EAS preview [38165223060](https://github.com/somosoudy-design/marketplace/actions/runs/38165223060), fuente `2a38dfb`, **Success**, guard exacto APK 5 aprobado; publicación 18:48:30Z.
Android revisión 36 [38165564922](https://github.com/somosoudy-design/marketplace/actions/runs/38165564922), fuente `3ea956e`, **Success**: visitante **2/2** claro/oscuro sin reintentos, seis rutas protegidas, Cuenta/login/flecha/Atrás, inicio/reapertura.
Diagnóstico en ambos temas: actualización `01a12c4b-86a2-7565-9f95-ae8e8a6f7711`, 2026-10-11 18:48 UTC, preview/runtime `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`, backend Marketplace responde, sesión cifrada. No se afirma recepción en el teléfono de Oliver.
18 capturas del recorrido revisadas; [evidencia inmutable](https://github.com/somosoudy-design/marketplace/tree/ac77702b7701fa4bc212a86446ac5c635ab626cf/ultima). Sin APK nuevo ni cambio de canal.

**Activación del servidor: paquete preparado y probado, aplicación pendiente de autorización.** Actualización 14oct: acceso administrativo recuperado. Historia y pg_proc confirman que faltan las dos migraciones/RPC nuevos; el bloqueo de red y falta de credencial anteriores están resueltos. No se aplicó SQL en el diagnóstico.
`tools/supabase-remote/aplicar-mi-tienda-operativa.sql` contiene solo `20261011172600`/`20261011174200`, transacción/advisory lock, identidad Marketplace desde Vault, prerequisitos, historia sin reescrituras y grants finales. Builder específico independiente del build.py antiguo; no usar db push general.
Pruebas del paquete **8/8**: aplicación real/ejecución repetida, proyecto incorrecto, historia conflictiva por nombre/versión, prerequisito/RPC ausente y grants inconsistentes abortan sin cambios. Copia nueva conservada `kora_seller_release_20261011185732`, sin reset/borrados. Permisos/persistencia tras aplicarlo **24/24** (7 suites existentes); funciones protegidas financieras/logísticas no cambiaron. SQL remoto no ejecutado.
Configuración segura activa para Supabase: token personal vinculado y limitado a api.supabase.com. Un operador también puede revisar el paquete en SQL Editor de Marketplace siguiendo MI_TIENDA_OPERATIVA.md; ejecutarlo requiere autorización. No pedir secretos por chat.
Perfil usa contrato actual. Catálogo/acciones consultan RPC de soporte y conservan lectura/panel si faltan; publicar OTA no habilita esas migraciones. Galería/teclado/Atrás con formularios/TalkBack/fluidez/roles nativos siguen para revisión física de Oliver. No iniciar otras funciones mientras revisa.

**Mi tienda operativa — tres bloques terminados localmente, sin WIP funcional pendiente.** Base `887197b`.

1. Perfil (`928494d`): campos permitidos, logo/portada por galería, guardado real/public storefront, errores/
   reintento/dirty/Atrás y desconexión, RLS sin ampliar permisos.
2. Catálogo (`9648e35`): creación/edición, variantes manuales/fotos/precio/stock/disponibilidad/moderación;
   costos automáticos por regla/RPC existente. Guardado transaccional INVOKER + ids estables, rechazo/revisión
   no se autopublica al cambiar variantes/costos. Sin drafts falsos o borrados.
3. Pedidos (fuente `5a3b884`, checkpoint resuelto): detalle aislado por tienda, tarea real/pago, confirmación,
   preparación/despacho/guía/transportista/avance/entrega/historial. advance_fulfillment intacto, sin verificar
   pagos o alterar saldos directamente. Reintento de respuesta perdida no duplica avance y confirmación
   obsoleta se bloquea. Si otra sesión completa el mismo paso con datos distintos, se conserva el borrador
   y se informa el conflicto sin éxito falso. Consulta/panel conservados donde faltan migraciones o permisos.

**Validación final:** UI conjunta 42/42 (3,6 min), luego 20/20 operativos tras textos/disponibilidad compartida/
captura estable (2,5 min), y pedidos 8/8 finales tras guarda de nota/guía concurrente (1 min); ambos temas/320 px. Backend combinado 31/31 en copia local `kora_seller_ops_171524`
conservada, sin reset; core 50/50 durante catálogo sin cambios posteriores. Tipos/lint/web finales y Android
JS/Hermes sobre 5a3b884 aprobados. Revisión visual formularios/errores/confirmación/página pública/historial en
ambos temas; 22 capturas operativas. Detalle, comandos, datos persistidos y límites: `docs/MI_TIENDA_OPERATIVA.md`.

SQL `20261011172600_seller_product_editor.sql` y `20261011174200_seller_fulfillment_detail.sql` aplicados
**solo local/copia**, sin afirmar estado remoto. Servidor sin migración conserva consulta/panel; los RPC de
capacidad nunca conceden un rol. OTA autorizada/publicada y guard APK 5 ya aprobados (arriba). Activación
remota requiere acceso al proyecto Marketplace, revisión/autorización específica del SQL y comprobación.
Sin nuevas dependencias/configuración nativa/Firebase/panel/checkout/iOS/BCV o reglas financieras.
[skip ci] en API evita despliegue automático del panel. Prueba física de formularios/galería pendiente.

### Antecedente VEN-01A cerrado

**VEN-01A terminado, sin WIP funcional activo.** Base `da4dd54`, alcance `c2a9910`, implementación `cc6db73`,
separación de pedidos compradores por cuenta `5f90e27`. Informe de consultas, pruebas y límites: `docs/VEN-01A.md`.
Cuenta usa `api.account.roles/stores` (filas reales), conserva compra/administración y abre `/my-store`.
Selector multitienda; resumen `seller_dashboard`, productos RLS paginados de 30 en 30, pedidos con
`seller_fulfillments`/etiquetas de pasos del backend y configuración solo consulta. Panel avanzado existente.
Lecturas con sesión/anon; ninguna escritura nueva, permiso simulado, RPC o migración. Datos privados de tienda no
persistidos en disco; claves por usuario/tienda y limpieza al salir/cambiar cuenta.
Pruebas finales aprobadas: UI **22/22**, claro/oscuro (1,4 min, sin omisiones/reintentos; 320 px en recorrido
principal), servidor **6/6** en copia local nueva sin borrar datos, núcleo **50/50**, tipos/lint y web.
**18 capturas revisadas** en `.local/ven01a/screens/`. Contraste de 22 pares AA, mínimo 4,78:1.
Exportación Android JS/Hermes aprobada para `5f90e27`; no es compilación de APK ni ejecución nativa.
La revisión visual detectó que «Mis pedidos» de administradores incluía pedidos ajenos: su RLS permite
consultarlos y la consulta compradora no filtraba `buyer_id`. Cuatro regresiones reproducidas antes del arreglo.
Corregido únicamente el alcance de lectura de `useOrders`: filtro por comprador y clave de caché por usuario,
sin alterar RLS, herramientas administrativas, checkout o finanzas. API conserva la lectura amplia cuando no
se solicita filtro. Los casos finales verifican una compra propia del administrador y ninguna compra ajena
en la cuenta con varios roles sin compras. La caché antigua sin usuario no se reutiliza en esta vista.
Prueba de abrir panel intercepta solo el destino externo: verifica URL/ventana/sesión, no reconstruye el panel.
Primeros fallos de prueba documentados en historial; corregidos sin desactivar casos.
Commits de API llevan `[skip ci]`: `panel-deploy.yml` despliega automáticamente por `packages/api/**`;
evita publicar el panel contra la restricción vigente. No cambiar workflows ni solicitudes EAS.
Android visitante comprobado por CI; TalkBack, fluidez, navegador externo y sesión vendedor/admin en
teléfono físico pendientes. No se afirma recepción en el Samsung de Oliver.
**Publicación autorizada posteriormente:** Oliver confirmó y pidió «Sí, publica» el 2026-10-11.
Solicitud `.github/eas-update-request` actualizada únicamente con el mensaje de VEN-01A; runtime APK 5
conservado. El workflow verifica el proyecto, carga Firebase preview y compara la huella antes de publicar.
[EAS preview 38156171005](https://github.com/somosoudy-design/marketplace/actions/runs/38156171005)
**Success**, fuente `2d00f96`; guard runtime y publicación Android terminados en verde, 16:38 UTC.
[Android 38156560856](https://github.com/somosoudy-design/marketplace/actions/runs/38156560856)
**Success**, revisión 35/fuente `098f430`: `05-mi-tienda-acceso.yaml`, **2/2**, ambos temas, sin reintentos.
Cuatro rutas nuevas protegidas, Cuenta/flecha/Atrás físico, login y regreso aprobados. Diagnóstico:
OTA `01a12bd4-1483-7096-b0c2-de39d35f4c15`, preview/runtime APK 5, publicada 2026-10-11 16:38 UTC.
Las **14 capturas nativas del recorrido se revisaron**; código móvil/API idéntico al publicado.
[Evidencia inmutable](https://github.com/somosoudy-design/marketplace/tree/61ebb1d0e2e03d9b18beb991b59351eadbaf9985/ultima).
Sin cuentas o escrituras remotas; no sustituye los 22 casos locales con vendedor/admin. Sin iOS/Xcode, checkout, pagos,
dependencias, servicios backend/panel o APK nuevo. No repetir comprador/franja; la ampliación operativa está autorizada en el nuevo bloque superior.

### Antecedentes cerrados — 4.3 y sesión comprador

**Sesión cerrada: 4.3 corregida, publicada y validada en emulador Android; sin WIP activo.**
Oliver autorizó explícitamente «Autorizar actualización para APK 5» por EAS Update `preview`, con entrega
a su Android. Paquete fuente `41d415f`: franja `adf3c78` y errores de carrito/checkout `e9b56a0`.
[Publicación 38148288379](https://github.com/somosoudy-design/marketplace/actions/runs/38148288379) **Success**;
guard del runtime APK 5 `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba` aprobado antes de publicar.
No nuevo APK, canal production, dependencias, configuración nativa, iOS, panel ni cambios financieros.

[Emulador 38148610558](https://github.com/somosoudy-design/marketplace/actions/runs/38148610558) **Success**,
revisión 34/fuente `19067d6`, Android 15/Pixel 6/APK 5 existente `d1d10c28`: **2/2**, claro/oscuro,
sin reintentos. `04-franja-sin-conexion.yaml` ampliado en `ca0923d`: 39 pasos, siete capturas por tema.
Favoritos, modo avión, Atrás/reentrada, Inicio y reconexión aprobados; sin cuentas/pedidos/pagos remotos.
Diagnóstico tras reabrir: OTA `01a12b6c-3da0-7ce9-a45b-b2dd018a9c13`, publicada 2026-10-11 14:44 UTC,
canal preview y runtime APK 5. Confirma recepción/ejecución en emulador; **teléfono físico aún sin comprobar**.

Las **14 capturas se revisaron visualmente**. Desaparece el espacio duplicado bajo la franja: título,
flecha y contenido bajan solo por la altura del aviso. Favoritos conserva la posición al reentrar;
Inicio mantiene buscador y pestañas accesibles, y reconectar restaura el espacio en ambos temas.

- [Antes: revisión 33, capturas del fallo](https://github.com/somosoudy-design/marketplace/tree/17a77d7f7a123b4383974702d16b6d8222910560/ultima).
- [Después: revisión 34, capturas y diagnóstico](https://github.com/somosoudy-design/marketplace/tree/2919b0c503e3bf1264ef381eebb761fc2a0d7011/ultima).

Causa/corrección: Android native-stack conserva su inset (`setTopInsetEnabled` es no-op en screens 4.26.2).
`OfflineNotice.tsx`/`offline-layout.ts` mantienen el inset real y compensan la reserva duplicada solo en
Android, sin desmontar el navegador o cambiar el diseño. Geometría **9/9**, comprador web **6/6**
(22,4 s, claro/oscuro), tipos/lint y exportaciones web/Hermes Android aprobados sobre el mismo código.
No repetidas suites generales. La lectura directa de manifiesto EAS dio proxy 403; diagnóstico/capturas
del emulador y Success del workflow son la evidencia. Checkpoints `41d415f`/`19067d6` cerrados.

En ese bloque VEN-01 era solo backlog. El nuevo pedido de Oliver autorizó VEN-01A, terminado arriba;
las fases B/C e iOS siguen pospuestos. No publicar otro paquete por defecto.

**Sesión corta comprador terminada, sin WIP activo.** Sincronizada `9d22155`, cierre iOS revisado;
checkpoint de continuidad/VEN-01 `70443c0`. iOS pospuesto; helpers/proyecto nativo intactos. VEN-01 registrada
con prioridad alta tras estabilizar comprador, fases A/B/C, solo backlog en ese momento. Alcance vigente arriba.

Dos problemas reproducidos antes de corregirlos (2 fallos esperados en web local):

- `checkout.tsx`: si falla la consulta de direcciones, la consulta de resumen no arranca y quedaba un skeleton
  indefinido. Ahora muestra `ErrorState` y «Reintentar» sobre direcciones; recupera resumen/botón tras el éxito.
- `(tabs)/cart.tsx`: un cambio de cantidad fallido se revertía sin explicación. Ahora muestra aviso accesible
  con el componente existente; steppers y «Continuar» se bloquean durante guardado y este último también
  durante actualización del carrito. El rollback/operaciones existentes y cálculos no cambian.

`buyer-errors.spec.ts`: **6/6**, 20,2 s, claro/oscuro; fallo/reintento de direcciones sin crear pedido,
cantidad/rollback/reintento y controles bloqueados, franja web/reconexión sin tapar encabezado. Tipos/lint
aprobados. Capturas revisadas `.local/buyer-errors/{light,dark}-*.png`; antes en `before/`.
Pruebas contra backend local conservando sus datos; sin suites generales, transacciones remotas o pagos.

En el primer bloque, 4.3 solo se comprobó en web; la reproducción Android y corrección posterior constan arriba.
Cambios comprador publicados junto a 4.3 con autorización posterior, fuente `41d415f`. No nuevo APK, canal production, configuración
nativa, dependencias/lockfile, SQL/motor financiero ni panel. No compilación/pruebas iOS.

**Cierre iOS local — arranque resuelto y probado; continuación pospuesta por Oliver.**
2026-10-11 00:00 Caracas. Causas demostradas en registros Xcode/iPhone: falta de ciclo UIScene (crash UIKit)
y restricciones separadas del sandbox de scripts RN/CocoaPods. Reparación aislada en el proyecto existente:
escena Expo y compatibilidad **solo KoraDev/Debug**, con firma/Team/Bundle ID/datos preservados.
Detalle definitivo y evidencia: `docs/IOS_DIAGNOSTICO.md`. Checkpoints `cff0d52`, `12686cb`, `0d30497`,
`db33ab9` cerrados por la verificación física; no WIP funcional activo.

Pruebas ejecutadas: 19/19, verificador `--native`, tipos/lint, core 50/50; workspace Debug **BUILD SUCCEEDED**,
Xcode Run/LLDB físico, firma validada, Metro entrega bundle Hermes, Inicio/Cuenta observados y reapertura
normal fuera del depurador aprobada. Sesión existente y contador de carrito conservados al reabrir.
Sin nuevos crash reports del binario corregido. Logs/capturas/respaldos privados en `.local/ios-diagnosis/`.

**Alcance final de Oliver:** solo quería abrir la app para probar. No continuar iOS todavía; sin pruebas
ampliadas de checkout/pagos/fotos/Keychain/temas/VoiceOver ni Release/simulador. Metro existente queda activo
para sus pruebas. No Android/APK 5/producción, prebuild, cambios de Pods, dependencias o servicios remotos.

**Antecedente: preparación iOS terminada en `264112b`.** Base `cf7a1b9` sincronizada;
checkpoint de alcance `498c051`. Frente A V2 cerrado antes de comenzar; sin WIP ajeno ni nuevas modificaciones
visuales. Solo helpers `tools/ios-personal/` y documentación. Guía exacta: `docs/IOS_PERSONAL_TEAM.md`.

`node tools/ios-personal/prepare-personal-team.mjs` genera `.local/ios-personal`, copia aislada ignorada por Git,
con backend Marketplace de pruebas del perfil preview y bundle ID `com.somosoudy.hayazgo.oliver.local` usado
en la validación. No cambia ningún archivo de `apps/mobile`, configuración compartida, dependencia/lockfile,
workflows o servicios. Conserva Electric Violet/nombre provisional. Solo allí se retiran Associated Domains/APNs,
se desactiva OTA y se sustituyen registro/listeners push; campana/listado interno se conservan.
El permiso local de fotos incluye perfil; cámara para comprobantes/reclamos, sin micrófono.

Pruebas de esa preparación: guardas **5/5**; verificador Expo real y archivos nativos con `--native` aprobados, incluido
rechazo de APNs insertado en el plist (restaurado). Generador repetido sin alterar fuente, prebuild iOS
**sin Pods** terminado, 39 módulos Expo Apple/10 entradas RN iOS resueltos; 34 versiones SDK compatibles localmente.
Plantilla: **iOS 16.4 mínimo**. Exportación Hermes iOS 5,5 MB, tipos de copia local y tipos/lint monorepo aprobados,
núcleo **50/50**, web comprador **40/40**, sin omisiones: login/códigos, catálogo/ficha/Favoritos/carrito/checkout
con datos locales, perfil/sesión, 13 V2 y 6 navegación claro/oscuro. Primera pasada web interrumpida por gateway
apagado al salir del proceso de arranque: 4 fallos, 1 interrumpido, 35 sin ejecutar; segunda con backend vivo aprobada.
Sin cambios/desactivación de tests. Logs `.local/logs/ios-personal-*.log`; guía conserva límites.

Huella Android local sin Firebase idéntica antes/después `da033dbf2e656078bbc76aa353ad3ed3088134d1`;
no confundir con runtime completo de APK 5, que requiere su archivo Firebase de EAS. Inputs originales sin cambios;
no nuevo APK, EAS Update/build/publicación, panel, motor financiero, SQL ni Supabase/Firebase remoto.
Online Expo/Apple y lecturas remotas Supabase bloqueadas por proxy HTTP 403; cotejo SDK offline realizado.

**Límite de esa preparación:** Linux sin Xcode/simulador/Mac/iPhone. Este agente no compiló Pods/Swift,
verificó firma/Keychain/gestos ni instaló en iPhone. Posteriormente Oliver reportó instalación con cierre al abrir;
no volver a generar el proyecto como primer paso del diagnóstico. Firma gratuita caduca en **7 días**.
No TestFlight/ad hoc/EAS IPA/Expo Go, gastos/cuentas de pago/certificados privados ni Frente B.

**Recepción en Android confirmada por Oliver:** «ya se actualizó» (2026-10-10). La entrega al APK instalado
queda confirmada por el propietario; no equivale a haber probado todos los recorridos en su teléfono.

**Aclaración vigente de Oliver:** «producción» significaba que la app de su Android se actualice
directamente. Para su APK 5, las publicaciones autorizadas deben llegar al canal **preview**, ya integrado
en ese APK. No interpretar esa palabra como cambiar al canal EAS production. V2 ya está publicado en
preview y comprobado en el APK 5 del emulador; no hace falta republicar, cambiar configuración ni instalar
otro APK. La publicación adicional en production queda como antecedente, sin consumidor APK 5 por ese canal.

**Frente A V2 cerrado; no hay WIP activo de este agente.** Continuidad desde `9e4e1f5`, últimos cambios
UX-04 revisados y regresión inicial 16/16. El pedido V2 autoriza Inicio/descubrimiento; no autoriza Frente B.
Fuente de la interfaz validada `b60b2cc`; publicación production solicitada en `d62b1fa`.

Tarjetas compartidas integradas y favoritas independientes; cabecera con contadores reales; barra común
expandible de cuatro destinos (44 px mínimo, 180 ms/movimiento reducido); secciones existentes refinadas,
virtualización/tracking conservados y contenido demo rotulado. Electric Violet y marca/configuración nativa
existente conservados. Decisiones/archivos: `docs/FRENTE_A_V2.md`.

Pruebas: tipos/lint sin errores; core **50/50**, API **12/12**, admin **28/28**, app **52 aprobadas + 1 omitida**
(confirmación de correo activa en local), panel **9/9**, guardas production **4/4**. App incluye 13 casos V2 y
6 de navegación UX-04. axe **0 infracciones en 8 pantallas/temas**, 320 px; contraste texto seleccionado AA.
Android 15 con APK 5 existente: **6/6**, visitante oscuro al segundo intento; informe conserva ese fallo inicial
sin identificar su paso. No afirmar seis pases al primer intento. Favoritos/Atrás y carrito visitante comprobados.
Checkout completo/cuenta y distintos estados comerciales probados en local; no compra/pago/push remoto.

Evidencia: `.local/frente-a-v2/comparacion.html`, galería autónoma web antes (40)/después (50) + 10 capturas
Android de ambos temas; `.local/frente-a-v2/android/` copiado de `ci/capturas` run 38079644334.
Diagnóstico al reabrir: OTA `01a12744-8ffc-7c8b-bfb0-b32cfae9a11e`, canal preview, runtime APK 5,
sesión cifrada sí. Capturas muestran el aviso conocido de tasa del día no disponible; no se modifica su lógica.
Recepción Android confirmada por Oliver («ya se actualizó»). Sin prueba física de lector, rendimiento o push en este turno.

Publicación autorizada por Oliver en **production**: [run 38080468671](https://github.com/somosoudy-design/marketplace/actions/runs/38080468671) **Success**.
Grupo production `92b6bef2-56e7-4a3e-8012-40c030c48434`, promovido del grupo preview
`5abecd05-a0e4-4d5c-ae6f-79b30984b4a2` sin reconstruir. El promotor comprobó los runs preview
38079470216 / Android 38079644334 aprobados, commits exactos, APK/recorridos/temas y código/dependencias
idénticos. Runtime `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`.
Inventario EAS: **0 builds Android terminados con canal production y este runtime**. APK 5 (`d1d10c28`)
consume preview, donde también conserva esta versión validada. No cambiar su canal/perfil ni crear un APK.

Sin cambios en motor financiero, SQL, Supabase remoto, Firebase, panel, nombre definitivo, dependencias,
configuración nativa ni Frente B. Registro de cierre en `docs/HISTORIAL_AGENTES.md`.

Pendiente heredado, independiente de UX-04:

Pedido de Oliver del 2026-10-10 03:50Z: «Compilar APK 5 con notificaciones push». Hitos 1 a 5 hechos; solo falta la
prueba de push en el teléfono de Oliver.

| Hito | Qué | Estado |
|---|---|---|
| 1 | Push | Hecho: Firebase `hayazgo` con el paquete `com.example.kora.preview` y clave FCM V1 del mismo proyecto (comprobado por `firebase-check.yml`); canal de Android «Pedidos y pagos»; registro al activar «Avisos en este dispositivo» y al entrar si ya hay permiso; el token se borra al cerrar sesión; tocar un aviso abre el pedido. `push-dispatch` solo envía a los dispositivos del destinatario y nunca avisos demo o de prueba |
| 2 | «Atrás» de Android | Hecho: `predictiveBackGestureEnabled: false` (manifiesto del APK 5 con `enableOnBackInvokedCallback=false`) |
| 3 | Identidad nativa violeta | Hecho: icono, splash y color de avisos (`NATIVE_IDENTITY = 'violet'`). Mismo nombre, paquete y configuración de producción |
| 4 | Compilación | Hecho: build `d1d10c28`, versionCode 4, misma firma que el APK 4, Supabase de pruebas, canal `preview` |
| 5 | Pruebas en el emulador | Hecho (revisión 20): los cinco recorridos pasan al primer intento. Ver «Pruebas» |

Preguntas y respuestas sigue pospuesto por Oliver (`PENDIENTES.md` 2.5). Del relevo anterior siguen abiertos: la
regla comercial del motor de precios (`pricing.import.configured = false`, la define Oliver) y el cambio del
repositorio a privado (lo hace Oliver).

## Próxima acción

Oliver revisa **C publicada** en su Samsung. Ver informe/galería `C_EDITORIAL_REFINADA.md` y `diseno-v2/c-refinada/comparacion.html`. Actualización `01a13354-e5fd-70f0-90bc-feec7f425a03`, 2026-10-13 03:36 UTC, Android40 **4/4**, auditor final APROBADO. No repetir o republicar.

Tras nuevas instrucciones, concretar siguiente incremento:2B de Inicio o lenguaje compartido para Buscar/ficha, manteniendo continuidad C y reglas comerciales. No forzar la banda editorial en todos los recorridos ni iniciar otro frente. BCV y SQL vendedor independientes; iOS pospuesto.

## Pendiente de Oliver (solo él puede hacerlo)

1. ~~Desactivar «Confirm email»~~: el workflow del emulador lo encontró desactivado el 2026-10-09 22:40Z
   (`/auth/v1/settings` → `mailer_autoconfirm: true`). Hecho.
2. Supabase › Authentication › URL Configuration › Redirect URLs: agregar `kora://**`.
3. Dar acceso al repositorio de GitHub a Kevin y Heisber si van a trabajar con sus propios agentes.
4. Instalar el APK 5 en su Samsung y probar los avisos push (`que-probar.md`).
5. Más adelante: dominio y SMTP propio (vuelve el código por correo), credenciales de Binance Pay y PayPal. Detalle en `docs/SERVICIOS_EXTERNOS.md`.

## Errores conocidos

- iOS Personal Team: cierre UIKit y fallo de scripts **resueltos en Debug local**; build/firma/Metro y
  reapertura física aprobados. Release y checklist ampliado no probados, pospuestos por Oliver. Sin nuevos
  informes de cierre del binario corregido; evidencia en `docs/IOS_DIAGNOSTICO.md`.
- Tasa BCV vencida desde el 2026-10-10 13:20Z: la última de DolarApi («oficial») es del 2026-10-09 04:00Z y la regla
  de `rate_policies` (USD/VES, 2000 minutos) la da por vencida. Mientras tanto no se cotiza en bolívares (Pago Móvil,
  transferencia) y la app lo dice al elegir el método; Zelle y USDT siguen. Es el comportamiento previsto (nunca usar
  una tasa vencida); se arregla solo cuando la fuente publique, o con una tasa manual en el panel. Decisión de Oliver.
- APK 4 (y anteriores): «atrás» de Android cierra la app en Android 13 a 15. Corregido en el APK 5.
- Push comprobado solo en el emulador Android 15; en un teléfono real falta la prueba de Oliver. Los pedidos de
  prueba (también los del emulador automático) avisan a Oliver como dueño de la tienda demo «Kora» cuando tenga
  los avisos activados.
- Maestro a veces pierde el emulador unos segundos y un recorrido falla al empezar (revisión 18): el script
  repite una vez el recorrido que falla y deja el primer fallo en el resumen.
- Sin SMTP propio, «Olvidé mi contraseña» y el código de registro solo llegan a correos del equipo de
  Supabase de Oliver (límite de unas 2 por hora).
- El panel publicado abre las fichas desde las listas con una carga completa la primera vez que se visitan (sitio
  estático); funciona igual.
- Los artefactos de GitHub Actions no se pueden bajar desde el contenedor de Claude: usar la rama `ci/capturas`.
- `pnpm stack:start` sobre un stack ya encendido deja PostgREST y funciones sin arrancar («Address in use»):
  usar `pnpm stack:stop` antes.
- `gh run view --log` a veces da 403 al bajar registros; leerlos con la herramienta `get_job_logs` del
  conector de GitHub o por la API de jobs.

## Pruebas

**Mi tienda operativa — cierre 2026-10-11:** 42/42 UI conjunta y 20/20 operativos finales tras refinamientos,
31/31 backend en copia conservada, core 50/50 durante catálogo (sin cambios posteriores), tipos/lint/web/
Android JS/Hermes aprobados. Claro/oscuro/320 px; galería y persistencia real mediante web/gateway local,
permisos SQL, atomicidad/moderación/costos/logística/reintentos probados. No prueba nativa nueva ni publicación.
Reproducción/evidencias/alcance en MI_TIENDA_OPERATIVA.md y PRUEBAS.md; no usar wrapper destructivo test:db.

VEN-01A, cierre local (2026-10-11 12:22 Caracas): `seller-app.spec.ts` **22/22** en 1,4 min, ambos temas,
sin reintentos/omisiones; 320 px en recorrido principal. Permisos existentes + herramientas vendedor **6/6**
en copia local conservada, núcleo **50/50**, tipos/lint aprobados. Web y Android JS/Hermes exportados desde
`5f90e27`. Dieciocho capturas revisadas; contraste de 22 pares ≥4,5:1. Logs, casos, reproducción y límites
en `docs/VEN-01A.md`. Ese cierre local fue anterior a la publicación/comprobación nativa siguiente;
no se probó TalkBack ni el teléfono físico de Oliver.

VEN-01A publicado (2026-10-11 12:38 Caracas): EAS preview 38156171005 **Success**, fuente `2d00f96`,
guard runtime exacto APK 5 aprobado. Revisión 35/run 38156560856 **Success**, Android 15/Pixel 6/APK 5:
visitante **2/2 sin reintentos**, cuatro rutas protegidas, flecha/Atrás/Cuenta/login; 14 capturas revisadas.
Diagnóstico de ambos temas confirma OTA `01a12bd4-1483-7096-b0c2-de39d35f4c15` de 16:38 UTC,
preview/runtime APK 5. Sin cuentas/pedidos/pagos/escrituras remotas. No prueba física ni roles con sesión nativa.

4.3, cierre (2026-10-11 10:55 Caracas): EAS preview 38148288379 **Success**, runtime APK 5 aprobado.
Android 15/Pixel 6, revisión 34/run 38148610558 **2/2 sin reintentos**; diagnóstico confirma OTA
`01a12b6c-3da0-7ce9-a45b-b2dd018a9c13` de 14:44 UTC. Las 14 capturas claro/oscuro confirman corrección
visual y navegación/reconexión en Favoritos e Inicio. Sin prueba física del Samsung ni nueva compra/pago.
Geometría repetida 9/9; los 6/6 web, tipos/lint y bundles anteriores corresponden al mismo código publicado.

4.3 (2026-10-11 08:39 Caracas): Android 15/Pixel 6, APK 5 con OTA anterior, run 38113135559 **2/2**;
ocho capturas muestran el fallo visual pese al éxito de navegación. Código corregido: geometría **9/9**,
tipos/lint, exportaciones web/Hermes Android y comprador web **6/6**, 22,4 s, ambos temas.
En ese checkpoint todavía no había prueba nativa «después» ni publicación; ver cierre posterior arriba.
Primer CLI web consumió el spec como otro proyecto (cero pruebas); corregido con `--project=app`. Arranque
local siguiente falló por puerto PostgREST aún ocupado; reintentado tras liberarse, sin reset de datos ni cambios
de herramientas. No contados como pases. Sin suites generales ni pagos.

Sesión corta comprador (2026-10-11 00:38 Caracas, Linux): `buyer-errors.spec.ts` **6/6**, claro/oscuro,
Pixel 7 web, 20,2 s; tipos/lint aprobados y seis capturas revisadas. Antes del fix, 2 fallos confirman carga
indefinida de direcciones y error de cantidad invisible. Franja web aprobada; **no valida native-stack Android**.
Runner temporal ignorado `.local/buyer-errors/playwright-app.config.ts` usa el mismo proyecto app sin levantar
el panel, cuyo arranque demoraba el runner general (interrumpido). Un intento inicial sin backend persistente
también se interrumpió; no se cuenta como verificación. Sin suites generales, pruebas nativas ni pagos.

Corrección del verificador iOS (2026-10-10 22:29 Caracas, Linux):

- `node --test tools/ios-personal/*.test.mjs`: **11/11**, sin omisiones (6 regresiones pbxproj + 5 guardas).
- `node tools/ios-personal/verify-personal-team.mjs --native`: aprobado contra los archivos existentes.
- Proyecto existente copiado a temporal con IDs sin comillas: Debug y Release aprobados; original sin cambios.
- `pnpm typecheck && pnpm lint`: aprobados. Sin cambios de UI/app/SQL; no repetidas suites web/DB/Android.
- No ejecutados: compilación/firma/simulador, consulta de logs del Mac/iPhone ni prueba de arranque físico.

Validación histórica **Frente A V2**, base `9e4e1f5`, mismo stack local: tipos/lint sin errores, núcleo 50/50,
admin 28/28, API 12/12, app **52 aprobadas + 1 omitida**, panel 9/9. App incluye 13 casos V2 y 6 de navegación
UX-04. axe: 0 infracciones en 8 pantallas/temas a 320 px; contraste de texto seleccionado AA. Galería web autónoma
`.local/frente-a-v2/comparacion.html`, 40 capturas antes / 50 después. Guardas del promotor production 4/4.
Preview fuente `b60b2cc`: run 38079470216 Success, runtime exacto APK 5 comprobado. Android revisión 31 **Success**, 6/6 (1 reintento); production run 38080468671 **Success**, grupo `92b6bef2…`, cero builds consumidores compatibles registrados. Sin validación en teléfono ni TalkBack/VoiceOver físicos. Detalle y límites en
`docs/PRUEBAS.md` / `docs/FRENTE_A_V2.md`.

Validación **anterior** UX-04 (2026-10-10, entorno Codex cloud, Node 24.19.0, pnpm 10.28.0, Postgres 17.11,
backend local sin Docker y Chromium; datos demo locales):

| Suite | Resultado |
|---|---|
| Tipos y lint | Sin errores |
| Núcleo / panel unitario | 50/50 y 28/28 |
| API de compra y avatar | 12/12 |
| App Playwright, exportación web Pixel 7 | 39 aprobadas, 1 omitida (`signup-without-email`, requiere `AUTH_AUTOCONFIRM=true`; local usa confirmación) |
| Navegación UX-04, incluidos en la app | 6/6, claro y oscuro |
| Panel Playwright entre roles | 9/9 |
| Revisión visual | Inicio, Buscar, Carrito y Cuenta en claro/oscuro, Pixel 7; Inicio/Buscar también a 340 px |

No ejecutadas para UX-04: suites SQL/funciones (sin cambios en ellas) ni emulador/teléfono.
La recepción de esta actualización en el Samsung queda para la revisión de Oliver.

Resultados históricos (2026-10-09, stack local):

| Suite | Comando | Resultado |
|---|---|---|
| App, Playwright (Pixel 7) | `pnpm test:ui` | 21 pasan, 1 omitida a propósito (`signup-without-email`, corre solo con `AUTH_AUTOCONFIRM=true`; pasó así) |
| Panel entre roles | `pnpm test:panel` | 8/8 |
| Panel unitario | `pnpm test:admin` | 28/28 |
| Núcleo | `pnpm --filter @kora/core test` | 43/43 |
| Catálogo remoto en base aparte | `pnpm test:remote-catalog` | todas pasan |
| Tipos y lint | `pnpm typecheck && pnpm lint` | sin errores |

No ejecutadas en aquella sesión: `pnpm test:db` (76), `pnpm test:e2e` (8) y `pnpm test:functions` (11); pasaron la
última vez que se tocó la base (ver `docs/PRUEBAS.md`) y desde entonces no cambió ninguna migración ni función.

En el APK real (GitHub Actions, Android 15, pantalla de Pixel 6), revisión 15 del 2026-10-10 con el APK 4 y la
actualización de los hitos 1 a 3: `02-cuenta` (registro, carrito, dirección, checkout, métodos, monto, cancelar) y
`01b` (flecha de Favoritos) pasan; `01a` y `01c` fallan por «atrás» de Android (error conocido); `01-visitante`
falló por el toque a la variante. Revisión 16 (`62e393f`): `01-visitante` pasa (variante de 2 m, «Agregar»,
«Comprar» abre el carrito con 12 USD sin duplicar, carrito conservado al reabrir), igual que `01b` y `02-cuenta`.

APK 5 (revisiones 17 a 20 del 2026-10-10, APK 4 instalado y luego el 5 encima): instalación encima «Success»,
actualización recibida al reabrir, `01-visitante`, `01a` y `01c` («atrás» desde la ficha, Favoritos e iniciar sesión
vuelve a Inicio), `01b` y `02-cuenta` pasan. `02-cuenta` ahora también: permiso de avisos rechazado y luego dado
(«Avisos activados en este dispositivo.»), aviso push real del pedido tocado desde otra pantalla que abre el pedido,
sesión conservada al reabrir, cerrar sesión y volver a entrar. En la base: el aviso solo fue al token de la cuenta de
prueba, recibo «ok», y al cerrar sesión el token se borró y se registró de nuevo al entrar.

App, Playwright, 2026-10-10 con el APK 5: 29 pasan, 1 omitida. Con los hitos 1 a 3: 28 pasan, 1 omitida; `pay-divisas.spec.ts` (nueva) pasa sola.

Faltan: pruebas en un teléfono físico
más allá de lo que Oliver prueba a mano.

## Servicios externos (estado vivo)

Resumen; procedimientos en `docs/ENTORNO.md`.

| Servicio | Estado |
|---|---|
| Supabase de pruebas `mimnotafmfasvwrclxan` («Marketplace») | 24/24 migraciones (última `20261009233831_pricing_engine`), 4 funciones (`rates-sync`, `push-dispatch`, `panel-api`, `assets-mirror` de uso único), 7 trabajos de cron (nuevo `kora-pricing-snapshot`, hora :40), brecha del día vigente, imágenes demo en Storage, registro sin confirmación por correo |
| EAS Hosting | Panel en https://kora-panel.expo.app (mismo proyecto Expo `marketplacebrand/marketplace`, plan sin costo) |
| Supabase `bfuggvbgttvcygbexqyn` | **Prohibido tocarlo**: es de otros productos de Oliver (BingoCriollo) |
| Expo `marketplacebrand/marketplace` | APK 5 (build `d1d10c28`, versionCode 4, runtime `eb5ed1179b9c76c9c3cf27333aa48306728eb4ba`); Frente A V2 publicado en preview y production; APK 5 consume preview, inventario production compatible 0. `GOOGLE_SERVICES_JSON` (archivo, entorno preview) y clave FCM V1 cargadas por Oliver. El APK 4 ya no recibe actualizaciones |
| GitHub Actions | `eas-android-preview.yml` (APK), `eas-update-preview.yml` (actualización), `eas-update-production.yml` (promoción del bundle validado), `apk-verify.yml`, `apk-emulator.yml` (capturas también en la rama `ci/capturas`), `firebase-check.yml` (Firebase y credenciales de EAS), `panel-deploy.yml` (panel); secreto `EXPO_TOKEN` configurado |
| Google Play / App Store | Nada publicado. Oliver dijo que todavía no |
| Binance Pay, PayPal | Preparados en código, deshabilitados (`pending_credentials`) |

## Cómo retomar

```bash
git fetch origin && git checkout claude/marketplace-v1 && git pull --ff-only
git log --oneline -10
# Leer AGENTS.md, estado/pendientes y ARQUITECTURA_EXPERIENCIA_V2.md.
# No ejecutar db:reset, compra/pago o publicación para revisar documentación.
```

La arquitectura y el incremento 1A+2A ya fueron aprobados, implementados y publicados. C ya fue elegida, corregida, implementada y publicada con recepción/emulador comprobados. No retomar WIP histórico ni volver a publicar. Esperar revisión física/nuevas instrucciones de Oliver; consultar C_EDITORIAL_REFINADA y documentos actuales. No implementar B. Preservar datos y permisos. Para futuros incrementos autorizados, usar `docs/ENTORNO.md` y pruebas focales, preservando datos existentes.
