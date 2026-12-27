# MAYAMI · Mejora integral del marketplace

26 de diciembre de 2026. Los enlaces llevan al código de cada entrada. La tabla separa las páginas servidas de las pruebas que usan datos locales. Una ruta inventariada aún necesita comprobación. La lista incluye también el contenedor web de Expo y la recepción de enlaces nativos.

## Orden de trabajo y criterios de salida

1. **Continuidad y acceso.** Comprobar contenido real, configuración pública, estado de los servicios y recuperación de fallos. Contrastar la edición de ofertas por color y los precios activos con lo que se vaya a publicar.
2. **Descubrimiento y ficha.** Medir fotos, carga y navegación de Inicio a Buscar, producto, tienda y recomendaciones. Mantener una opción de compra coherente con la variante. Verificar regreso, consultas, zoom y productos sin imagen.
3. **Compra y posventa.** Probar el carrito invitado, estados de acceso, entrega, pago pendiente, pedidos, notificaciones, devoluciones, soporte y documentos. Simular operaciones en un entorno aislado y comprobar la continuidad de contexto.
4. **Administración y vendedores.** Recorrer los dos perfiles, la selección de tienda, navegación, formularios, tablas, filtros, tareas e incidencias. Verificar que el rol limita cada acción y evitar exponer información en las URL.
5. **Aplicación y calidad transversal.** Revisar componentes compartidos de Expo, enlaces y accesibilidad. Comprobar tamaños estrechos, teclado, modo oscuro, movimiento reducido, errores y carga. Verificar compilaciones, contrato de datos públicos, metadatos, paridad con lo desplegado y recuperación por versión.

Conservar las reglas de autorización, el cálculo de importes en servidor y las decisiones financieras de operadores. Usar únicamente datos de prueba en local. El servicio independiente de recargas no forma parte del repositorio del marketplace.

## Evidencia por entrada

### Tienda web

| Entrada | Qué comprobar | Última evidencia |
| --- | --- | --- |
| [`/auth/callback`](../apps/storefront/src/app/auth/callback/page.tsx) | Mantener un destino válido al volver | Entrada sin credenciales ni códigos. OAuth real sin ejercitar |
| [`/buscar`](../apps/storefront/src/app/buscar/page.tsx) | Buscar, ordenar y recuperar resultados | Audio, teclado, búsquedas con guion, categorías vacías y filtros de precio con coma o punto. Corrección con foco a 320 y 1280 px. Colecciones con título, subtítulo, salida, vigencia y orden editorial antes de aplicar filtros. Compra rápida con selector de opción, precio unitario y subtotal, cantidad, disponibilidad y regreso al listado por teclado o historial. Controles accesibles tras desplazarse, precio con teclado abierto, disponibilidad y regreso al listado sin aplicar borradores. Con scripts inactivos el documento inicial permite consultar, filtrar, ordenar y abrir variantes. El fallo de categorías conserva filtros y resultados. Acceso de disponibilidad con dos estados y salida. Comprobación táctil con sesión. La recarga sin red conserva la búsqueda para volver a intentar. Señal de carga de la imagen y segunda lectura acotada tras un corte real. Se reserva el ancho del precio vigente en las ofertas cuando llega la referencia. 26 comparaciones de posición en la versión lista para publicar, sin desplazamiento al llegar la tasa. El aviso de carga incompleta puede recuperar los estilos y la interacción sin perder el filtro. La compra rápida comparte los criterios de la ficha, mantiene desactivadas las opciones agotadas y recalcula la cantidad al elegir otra. Conserva el campo activo cuando tarda la vista previa. Descarta respuestas anteriores y solo consulta de nuevo el texto visible al reconectar. Un error temporal conserva la consulta al reintentar y ofrece volver al inicio. Disponibilidad con cinco opciones visibles, tamaño táctil de 44 px y teclado. Se puede descartar el borrador antes de aplicar. En escritorio la categoría se despliega a petición para dejar el rango y el botón a la vista. |
| [`/carrito`](../apps/storefront/src/app/carrito/page.tsx) | Cambiar cantidad y ver el total | Invitado con dos unidades, persistencia y acceso. También un carrito identificado. Enlace a la variante, límite real, deshacer la intención de quitar sin mover el precio, planes y acceso. Verificados monto, criterio del servidor, opción recordada y destino del siguiente paso. Validación de confirmaciones antes de mostrar el total de unidades. La respuesta recuperada se distingue de una nueva alta. Aviso compacto para recuperar productos del visitante cuando falla el acceso, con la misma clave y cantidades verificadas. Comprobación voluntaria de un cambio sin respuesta, reserva entre pestañas y enlace a la opción si no se guardó. Lectura del total y las entregas según el servidor. |
| [`/checkout`](../apps/storefront/src/app/checkout/page.tsx) | Conservar plan, dirección y sesión | Cuatro pasos locales, retiro recalculado, pago bloqueado sin métodos y vuelta atrás. Corrección de dirección en la compra sin perder el plan, revisión de envío y selección al volver. Pasos de compra identificados por número y nombre. El selector del carrito responde inmediatamente, también con flechas y al recargar. Acceso a productos pendientes y vuelta al carrito antes de seguir. Se exige revisar un cambio incierto antes de iniciar otra compra. Un pedido anterior pendiente conserva prioridad. |
| [`/contacto`](../apps/storefront/src/app/contacto/page.tsx) | Encontrar ayuda contextual | Correo visible junto a copiar, vuelta contextual al producto y una sola acción de pedidos cuando se llega desde allí. Sin enviar correos. Vista previa con imagen, título, descripción y enlace al compartir. |
| [`/cuenta`](../apps/storefront/src/app/cuenta/page.tsx) | Entender devoluciones y garantías | Logo, acceso por correo simulado, búsqueda y rol de comprador. Acceso a los ajustes de la cuenta en móvil, escritorio y con teclado. Protección de carga de la ruta anterior y recarga manual en una vista incompleta. El acceso por correo requiere un toque explícito después de recuperar la red. El primer campo recibe el foco al abrirlo. Google conserva prioridad y tiene un tiempo de espera limitado. Cierre explícito durante un corte, sin repetición automática, y aviso cuando solo se confirmó en el dispositivo. Reingreso y segundo cierre sin arrastrar el aviso. |
| [`/cuenta/preferencias`](../apps/storefront/src/app/cuenta/preferencias/page.tsx) | Gestionar avisos, recomendaciones e historial sin perder otros ajustes | Preferencias de avisos, ofertas y recomendaciones. Historial con confirmación. Se probaron perfil ajeno, conflicto, desconexión y respuesta perdida sin duplicar la solicitud. Respuesta del servidor marcada para excluir de buscadores y evitar caché, incluida navegación interna. Listado privado y desbloqueo con comprobación de vigencia. |
| [`/devoluciones`](../apps/storefront/src/app/devoluciones/page.tsx) | Elegir acceso y retomar la tarea | Índice por motivo, correo de ayuda y regreso al producto. Textos comerciales originales y metadatos sin plazos inventados. Vista previa con imagen, título, descripción y enlace al compartir. |
| [`/direcciones`](../apps/storefront/src/app/direcciones/page.tsx) | Identificar estado de direcciones | Crear, editar, marcar principal, indicar una ciudad no sugerida, descartar y detectar cambios simultáneos con datos locales. |
| [`/eliminar-cuenta`](../apps/storefront/src/app/eliminar-cuenta/page.tsx) | Distinguir consecuencias antes de confirmar | Índice de solicitud y seguimiento, política y pasos conservados. No se envió ninguna solicitud. |
| [`/favoritos`](../apps/storefront/src/app/favoritos/page.tsx) | Volver al catálogo y recuperar guardados | Invitado y lista del comprador local. Una ficha destacada con enlace directo, búsqueda dentro de 4 o más, deshacer por cuenta o como invitado, estados de datos parciales y artículos retirados. 14 recorridos a 320–1280 en Chromium y WebKit. Se ajustaron contraste nocturno y orden de encabezados. Consultar opciones y agregar desde el favorito sin sacarlo de la lista. Confirmación de todos los productos al iniciar sesión, aunque algunos ya existan |
| [`/notificaciones`](../apps/storefront/src/app/notificaciones/page.tsx) | Leer y abrir avisos | Acceso y consulta con sesión local. Los destinos de preguntas usan el identificador de la ficha y conservan la sección. Los avisos de reclamos abren el historial correcto. Si la cuenta no tiene acceso, se conserva el aviso pendiente. |
| [`/p/[slug]`](../apps/storefront/src/app/p/[slug]/page.tsx) | Comprobar redirección al producto vigente | Ruta histórica del producto probado y variante con HTTP 308 en producción. Recorrido local y apertura por identificador. Selección de tienda y redirección temporal si la variante identifica al vendedor entre varios. |
| [`/p/i/[code]`](../apps/storefront/src/app/p/i/[code]/page.tsx) | Seleccionar opción, preguntar y añadir | Ficha, envío, zoom y compra visibles a 1024, 1280 y 1440. Sesión en 320 y 390, color agotado, navegación por teclado y opción sin foto en los dos motores. Ficha real verificada en móvil y portátil tras publicar. Selección de compras anteriores, estrellas por teclado y normas vigentes. La ficha y la vista rápida comparten la incorporación de la opción elegida al carrito y sus límites. Si el navegador tiene desactivado JavaScript siguen visibles el precio en USD, la disponibilidad y los enlaces de variantes. Se explica el acceso necesario para comprar. Al desconectarse, la incorporación a una cuenta requiere una acción explícita al volver. La recuperación sin conexión conserva el enlace sin almacenar datos del producto. Calificación fraccionaria real, menús de opinión y respuesta, bloqueo y denuncia con reintento controlado. Ficha más compacta en tablet y vendedor con nombre ampliable en varias líneas. La tasa no desplaza la disponibilidad en tablet. Se elige la talla sin repetir atributos comunes. Modelos y tonos largos usan el selector del teléfono, las iniciales mantienen orden y los enlaces funcionan sin JavaScript. Los datos para buscadores distinguen opciones inequívocas y marcas declaradas. El selector distingue los tonos de los colores cuando el conteo coincide. En móviles pequeños las seis tallas se distribuyen en dos filas de tres. Si el catálogo no respondió, permite reintentar con la variante original, sin confundirla con una ficha retirada. |
| [`/pagar/[id]`](../apps/storefront/src/app/pagar/[id]/page.tsx) | Entender importe y verificación | Sin métodos, recuperación, abono parcial, devolución en curso y saldo de la próxima cuota. Sin crear cotizaciones. |
| [`/`](../apps/storefront/src/app/page.tsx) | Alcanzar categorías y productos rápidamente | Inicio público en móvil. Símbolo configurable sin originales descargados en pantallas estrechas y fotos en escritorio en pruebas. Las colecciones vigentes con artículos comprables aparecen después del primer grupo. Portada sin promoción de una tablet agotada. El mismo acceso de compra rápida en tarjetas compatibles, con enlace funcional incluso sin JavaScript. Portada, favoritos, búsqueda con sesión y navegación por categoría. Recuperación por fuente y acceso a tiendas verificados con caídas locales. Accesos directos de la tienda instalada y aviso de conexión. Se reserva el espacio real para la referencia en bolívares. Encabezado principal estable de la tienda independiente del nombre de la campaña. Las sugerencias ignoran filas incompletas. Los accesos rápidos y la búsqueda completa siguen operativos si el listado previo falla. Una interrupción de la cabecera tiene recuperación en español. El fallo completo permite reintentar o ir directamente al catálogo. La banda sin conexión mantiene contraste en modo oscuro. |
| [`/pedidos/[id]`](../apps/storefront/src/app/pedidos/[id]/page.tsx) | Ver seguimiento y soporte del pedido | Entregas y pago en revisión. Resumen neto, abono real, importe declarado y cuota pendiente a 320 y 1280 px. Reclamos por entrega, consentimiento, destinatarios, intervención y recuperación tras pérdida de respuesta. Calificar cada artículo entregado. Conservar el texto si se interrumpe la respuesta. Cancelación con resumen, opción de conservar el pedido y verificación de titular y pagos. |
| [`/pedidos`](../apps/storefront/src/app/pedidos/page.tsx) | Recuperar compras desde el acceso | Resumen, foto, unidades y búsqueda local. Pago en revisión en lista y detalle, y cancelados sin recordatorio. |
| [`/privacidad`](../apps/storefront/src/app/privacidad/page.tsx) | Leer los datos y el contacto | Acceso por tema, enlace de eliminación y navegación por teclado disponibles sin iniciar sesión. Vista previa con imagen, título, descripción y enlace al compartir. |
| [`/recuperar`](../apps/storefront/src/app/recuperar/page.tsx) | Restablecer y volver sin perder el origen | Logo, ayuda y carga. Sin solicitar códigos. Código ficticio con separadores, vencido y reenvío controlado. Ninguna solicitud pendiente se ejecuta por volver a conectarse. |
| [`/registro`](../apps/storefront/src/app/registro/page.tsx) | Entrar o crear cuenta con motivo visible | Logo y ayuda separados a 320, 390 y 768 px. Sin enviar formularios. Registro simulado con reintento manual y protección contra doble envío. El botón permanece por encima de la navegación. |
| [`/terminos`](../apps/storefront/src/app/terminos/page.tsx) | Encontrar condiciones y soporte | Índice por tema, enlaces permanentes, regreso y fechas. Chromium y WebKit a 320, 768 y 1280 px. Vista previa con imagen, título, descripción y enlace al compartir. |
| [`/tienda/[slug]`](../apps/storefront/src/app/tienda/[slug]/page.tsx) | Ver vendedor y catálogo disponible | Enlace histórico redirige con HTTP 308 y conserva búsqueda, categoría, orden y pestaña informativa con perfil activo de prueba. Conserva la tienda y la selección al revisar opciones o volver de la ficha. Búsqueda y selección de disponibilidad con o sin interacción de la aplicación. El enlace de producto conserva el identificador de variante. Categoría, precio y orden persisten si no carga el menú, con reintento. Al compartir una tienda sin logo se usa una foto de su catálogo o la identidad de MAYAMI. Ante consultas interrumpidas se conserva la dirección al reintentar. La tienda del vendedor comparte el grupo de disponibilidad con el catálogo. Las opciones funcionan también cuando los scripts están deshabilitados. |

### Panel de administración y vendedor

| Entrada | Qué comprobar | Última evidencia |
| --- | --- | --- |
| [`/admin/auditoria`](../apps/admin/src/app/%28panel%29/admin/auditoria/page.tsx) | Localizar un evento y leer detalles sin recortes | Paginación por identificador, detalle reservado, traducción, filtros de acción y fechas de Venezuela. Verificado en 320, 768 y 1280 px. |
| [`/admin/categorias`](../apps/admin/src/app/%28panel%29/admin/categorias/page.tsx) | Orden, visibilidad y nombre de categoría | Búsqueda sin tildes, clasificación y vista previa, enlace duplicado, cambio de dirección y confirmación antes de cambiar la visibilidad. |
| [`/admin/configuracion`](../apps/admin/src/app/%28panel%29/admin/configuracion/page.tsx) | Identificar ajustes modificables y restricciones | Métodos de pago, cuotas, comisiones y parámetros en 320, 390, 768, 1120 y 1280. Guardado parcial y sesión concurrente ensayados con datos ficticios. Contraste de medios inactivos sin atenuar la tarjeta |
| [`/admin/contenido`](../apps/admin/src/app/%28panel%29/admin/contenido/page.tsx) | Editar banners con vista y destino claros | Fechas en hora de Venezuela, confirmación y recuperación del orden parcial. 32 recorridos con colecciones y artículos ficticios. |
| [`/admin/cuotas`](../apps/admin/src/app/%28panel%29/admin/cuotas/page.tsx) | Distinguir vencimientos, cobros y estados | Vencidas y por vencer con el mismo corte diario del panel. Saldo neto, consulta por número, 161 filas y enlace a la sección Saldo. |
| [`/admin/envios`](../apps/admin/src/app/%28panel%29/admin/envios/page.tsx) | Localizar despachos pendientes y rastreo | Lotes y entregas por páginas. Asignación explícita, revisión de etapa, pagos y notas públicas, resultados parciales y pérdida de respuesta con simulación local. |
| [`/admin/importar`](../apps/admin/src/app/%28panel%29/admin/importar/page.tsx) | Revisar enlace, origen y borrador antes de importar | Historial por estado, variantes completas, permisos por foto y confirmación de costos. Probado en los dos motores a seis anchos. La selección de tienda incluye búsqueda en directorios extensos y mantiene inactivas las opciones no habilitadas. |
| [`/admin/inventario`](../apps/admin/src/app/%28panel%29/admin/inventario/page.tsx) | Identificar la variante correcta y la disponibilidad | Vista en ambos motores y prueba de conflicto al guardar. Búsqueda después de 500 variantes, borradores y edición comprobada con producto, versión y existencias. Se puede buscar la tienda antes de cambiar. Si se cancela la salida se conserva la cantidad sin guardar. |
| [`/admin/liquidaciones`](../apps/admin/src/app/%28panel%29/admin/liquidaciones/page.tsx) | Distinguir saldo, liquidación y registro de pago | Saldo libre por tienda, confirmaciones, importes exactos, historial y respuesta interrumpida con pagos simulados. Directorio de 1.023 vendedores, doce saldos por página, total bajo demanda e historial por tienda sin confundir homónimos. |
| [`/admin/opiniones`](../apps/admin/src/app/%28panel%29/admin/opiniones/page.tsx) | Acceder a preguntas y moderación pendientes | Se distinguen respuesta y opinión, motivos visibles y efectos en la puntuación. Pruebas de evidencia modificada, denuncia ya resuelta, recuperación y falta de respuesta. |
| [`/admin`](../apps/admin/src/app/%28panel%29/admin/page.tsx) | Priorizar pendientes y enlazar la vista filtrada | Prioridad de pendientes y acceso directo a tiendas y solicitudes. Prioridades con enlaces, aviso de tasa vencida, pedidos activos y datos incompletos diferenciados en 320, 390 y 1280 px. Se evitó descargar por adelantado las rutas de acceso y las pantallas de trabajo que el usuario no ha solicitado. |
| [`/admin/pagos`](../apps/admin/src/app/%28panel%29/admin/pagos/page.tsx) | Identificar métodos, referencia y estado de revisión | Abono y rechazo separados, revisión previa y resultado incierto. Historial con 201 registros ficticios. Prueba de lectura y botones entre 320 y 1920 px. Desde el pedido abre el ingreso exacto y distingue lo recibido de lo reportado. |
| [`/admin/pedidos`](../apps/admin/src/app/%28panel%29/admin/pedidos/page.tsx) | Encontrar un pedido y abrir su detalle | Saldo sin descuento repetido. Buscador y filtros al volver, 201 filas y acceso a las páginas previas. Entrada directa a pedidos en curso y reembolsos pendientes |
| [`/admin/pedidos/ver`](../apps/admin/src/app/%28panel%29/admin/pedidos/ver/page.tsx) | Regresar al listado conservando el contexto | Abono, saldo, plan, pago por enlace, cantidades, cambios simultáneos, reembolsos y referencias con simulación local. También se comprueban los artículos y el pago antes de despachar. |
| [`/admin/productos/editar`](../apps/admin/src/app/%28panel%29/admin/productos/editar/page.tsx) | Verificar variante, imagen, precio y oferta por color | Ficha con tienda indicada, guardado bloqueado por errores y salida con confirmación en escritorio. Costos por variante, estimación independiente, aviso de vencimiento, salto de foco, comparación a dos columnas y límite por unidad. El recorrido de teclado en WebKit para macOS incluye botones con Opción+Tab. |
| [`/admin/productos`](../apps/admin/src/app/%28panel%29/admin/productos/page.tsx) | Localizar por nombre, tienda, referencia y estado | Vista, moderación, teclado y retorno de foco en cuatro anchos. Moderación completa sin desplazamiento horizontal. Página y búsqueda al regresar del editor. Elección de tiendas por nombre o enlace. Las direcciones distinguen nombres repetidos. Revisión agrupa los dos estados por moderar y conserva sus filtros individuales |
| [`/admin/reclamos`](../apps/admin/src/app/%28panel%29/admin/reclamos/page.tsx) | Ver la incidencia y el siguiente paso autorizado | Búsqueda, pestañas, paginación más allá del caso 200, mensajes por destinatario y cierre ante cambios de versión. Denuncias y moderación simuladas. Identificación del control por su texto visible. Enlace directo de reclamos cerrados con su estado al iniciar sesión. |
| [`/admin/recomendaciones`](../apps/admin/src/app/%28panel%29/admin/recomendaciones/page.tsx) | Distinguir sugeridos, productos ausentes y orden | Métricas por sección, indicación de tráfico de prueba y edición de «Para ti» con revisión de la versión. |
| [`/admin/tarifas`](../apps/admin/src/app/%28panel%29/admin/tarifas/page.tsx) | Leer reglas de envío y unidades sin ambigüedad | Zonas, condiciones, retiro, transportistas y plazos con acciones a la vista. Fechas de tránsito validadas. |
| [`/admin/tasas`](../apps/admin/src/app/%28panel%29/admin/tasas/page.tsx) | Distinguir tasa disponible, fuente y error | Tres pares, respaldo en orden, confirmación manual separada, cambios simultáneos y recálculo protegido con fuentes ficticias. |
| [`/admin/tiendas`](../apps/admin/src/app/%28panel%29/admin/tiendas/page.tsx) | Identificar tiendas, estado y acciones permitidas | Filtro desde resumen, cancelación sin escritura, cambio rechazado y sin reenvío. Directorio y búsqueda por nombre o URL en 1.024 tiendas de prueba. Alta pendiente con asignación separada, recuperación de una respuesta perdida y revisión de cambios de rol y del último dueño. Enlaces de tienda, nombres con signos, altas incompletas y cuentas con varias tiendas. |
| [`/admin/tiendas/perfil`](../apps/admin/src/app/%28panel%29/admin/tiendas/perfil/page.tsx) | Revisar identidad de la tienda y volver | Mismo perfil que el vendedor, lectura de la tienda seleccionada con usuario ficticio. |
| [`/admin/usuarios`](../apps/admin/src/app/%28panel%29/admin/usuarios/page.tsx) | Buscar y distinguir acceso sin exponer datos extra | Entrada desde resumen a solicitudes con el cierre deshabilitado. 214 cuentas, límite de búsqueda visible, identidad completa, revisión de roles y solicitudes de cierre paginadas. Confirmaciones verificadas con dos niveles de administrador. |
| [`/vendedor/balance`](../apps/admin/src/app/%28panel%29/vendedor/balance/page.tsx) | Separar disponible, por liquidar y movimientos | Resumen compacto, filtros programadas, pagadas y anuladas. Histórico aislado entre dos tiendas ficticias. Cambio y consulta de tienda entre 1.024 accesos, errores parciales, reintento y control de cuenta. |
| [`/vendedor/envios`](../apps/admin/src/app/%28panel%29/vendedor/envios/page.tsx) | Encontrar pedidos que requieren despacho | Tarifa propia, ausencia de zonas, alcance de tienda, nueva tarifa, descarte, respuesta perdida y cambios concurrentes. |
| [`/vendedor/opiniones`](../apps/admin/src/app/%28panel%29/vendedor/opiniones/page.tsx) | Contestar consultas pertinentes de la tienda | Producto, variante, borrador y estado público u oculto. Primera acción visible en 320 × 740. Confirmación de contenido y tienda antes de publicar. |
| [`/vendedor`](../apps/admin/src/app/%28panel%29/vendedor/page.tsx) | Identificar tienda activa y siguientes tareas | Alerta de inventario y acceso al editor desde el resumen. Saldo contable y reserva separados. Tareas y ventas de la tienda elegida, resumen parcial y reintento sin mezclar tiendas. Sin carga anticipada del editor al entrar. Abrir Nuevo producto y regresar al resumen conserva el destino. |
| [`/vendedor/pedidos`](../apps/admin/src/app/%28panel%29/vendedor/pedidos/page.tsx) | Conservar pedido, tienda y filtros al volver | Búsqueda por pedido, guía y producto. Entregas, pago, artículos y guía revisados antes de despachar. Dos motores con datos ficticios. Accesos desde el resumen a envíos por preparar y en tránsito, con aviso de límite del servidor |
| [`/vendedor/productos/editar`](../apps/admin/src/app/%28panel%29/vendedor/productos/editar/page.tsx) | Volver al listado correcto sin perder el contexto | Relleno y validación en móvil, inventario, variantes, fotos, condición y cierre de borrador. Costos por variante, estimación independiente, aviso de vencimiento, salto de foco, comparación a dos columnas y límite por unidad |
| [`/vendedor/productos/nuevo`](../apps/admin/src/app/%28panel%29/vendedor/productos/nuevo/page.tsx) | Validar campos y recuperar un formulario incompleto | Alta en blanco. Primer error enfocado sin enviar ni crear artículo. Conservación del foco al cambiar de orientación |
| [`/vendedor/productos`](../apps/admin/src/app/%28panel%29/vendedor/productos/page.tsx) | Cambiar tienda y buscar productos propios | Catálogo en cuatro anchos, búsqueda de sección y pestaña de inventario. Paginación, estado de publicación e inventario por variante y código. Desde el resumen a existencias bajas de la misma tienda |
| [`/vendedor/reclamos`](../apps/admin/src/app/%28panel%29/vendedor/reclamos/page.tsx) | Reconocer el caso activo y sus acciones | Consultas de permisos compartidas por conversación, bloqueo, borrador y respuesta de tienda sin acceso a cierre. Pruebas de roles y navegación locales. Identificación del control por su texto visible. Desde el resumen a los casos abiertos y escalados. Se puede retomar el conjunto de casos que necesitan respuesta tras el acceso. |
| [`/vendedor/tienda`](../apps/admin/src/app/%28panel%29/vendedor/tienda/page.tsx) | Identidad, información pública y edición | Perfil con dos tiendas locales, salida, foto temporal, comparación de cambios simultáneos y guardado simulado. Elección de tienda por nombre o enlace en equipos con catálogos amplios. Selector por nombre y enlace con acceso recuperable cuando falta la lista. |
| [`/vendedor/ventas`](../apps/admin/src/app/%28panel%29/vendedor/ventas/page.tsx) | Leer totales y periodos sin recortes | Búsqueda, cancelación y devolución por separado. Límite visible a 500 filas, grupos de 25 y prueba de búsqueda de la última. |
| [`/login`](../apps/admin/src/app/login/page.tsx) | Entrar, mostrar contraseña y recuperar acceso | Acceso público en producción y retorno a pedidos a 390 y 1280 px. Entrada directa por rol cuando no hay un destino de retorno. Al volver, conserva solo pestañas y filtros propios de cada pantalla. Descarta texto de búsqueda y combinaciones incompatibles. El acceso permanece desactivado si no completó la carga. Aviso de recuperación y control explícito de recarga. El formulario avisa si se cerró en el dispositivo y faltó la confirmación del servidor para otros equipos. No guarda el correo para mostrar el aviso. |
| [`/`](../apps/admin/src/app/page.tsx) | Dirigir al área según sesión y permisos | Redirección de entrada sin sesión y por perfil local. Al recuperar la conexión, comprueba los permisos de la sesión sin reenviar la contraseña. Acción de reintento ante fallos de lectura y enlace roto en español con dos salidas. |
| [`/sin-acceso`](../apps/admin/src/app/sin-acceso/page.tsx) | Explicar permisos y permitir salir o reintentar | Perfil local de comprador sin roles. El comprador puede ir a su cuenta o cerrar sesión. La falta de permisos se distingue de una lectura fallida. |

### App y enlaces

| Entrada | Qué comprobar | Última evidencia |
| --- | --- | --- |
| [`/_layout.web`](../apps/mobile/src/app/%28tabs%29/_layout.web.tsx) | Comprobar contenedor web de Expo | El recorrido de las cuatro pestañas usa este contenedor en dos motores |
| [`/account`](../apps/mobile/src/app/%28tabs%29/account.tsx) | Acceder a perfil y compras | Ayuda sin contacto configurado, accesos según perfil. Confirmar o cancelar el cambio de foto, detectar una foto más reciente, recuperar una respuesta perdida y mostrar iniciales si falta la imagen. Cierre con bloqueo de doble envío. Si el servidor falla y se confirmó el cierre local, se avisa al inicio de la vista sin conservar datos en el mensaje. |
| [`/cart`](../apps/mobile/src/app/%28tabs%29/cart.tsx) | Actualizar cantidad y comprobar totales | 18 recorridos de invitado y cuenta. Dos tiendas, falta de planes, límite sobrevenido, sin respuesta, quitar y cancelar. Total confirmado y referencia válida sin cubrir la navegación. Límite acumulado al volver a agregar la misma variante. Si la opción ya está al máximo, conserva cantidades e importe. Lista pendiente plegable, reintento con la misma identidad y retirada con confirmación. Comprobación desde la app con las mismas garantías por cuenta, acción única y estante sin artículos agotados. El carrusel de recomendaciones muestra carga y conserva el favorito durante una conexión lenta. |
| [`/explore`](../apps/mobile/src/app/%28tabs%29/explore.tsx) | Buscar y conservar resultados | USB‑C, precios y tres colores en una fila. 44 px por control y foto ausente. Pestañas completas y selector de todas las categorías, chip activo siempre visible, sin resultados previos durante una búsqueda. Comprueba el registro siguiente antes de mostrar que hay más productos. Se puede abrir la ficha o guardar desde la tarjeta mientras llegan las opciones. Reintento de conexión desde la tarjeta. |
| [`/`](../apps/mobile/src/app/%28tabs%29/index.tsx) | Explorar categorías y recomendaciones | Vista a 320, 390 y 1280. Productos destacados y colecciones con disponibilidad. Se conserva la exhibición privada. Se evita la carga de la portada oculta y se mantiene el punto de lectura al volver. Portada y preferencias separadas por cuenta, también en la copia sin conexión. Acción principal con opción, disponibilidad y jerarquía. Revisión de texto alternativo de las categorías. Portada y colecciones con carga en curso diferenciada de precio y existencias. Sin anuncio de agotado antes de la respuesta. 270 recorridos web de Expo en dos motores sobre el estado de 5460599 |
| [`/+native-intent`](../apps/mobile/src/app/+native-intent.tsx) | Resolver enlaces de producto y tienda | Prueba de retorno en arranque y con la app abierta. Sin OAuth real. |
| [`/addresses/edit`](../apps/mobile/src/app/addresses/edit.tsx) | Editar con validación y cancelación | Teléfonos, sugerencias y entrada manual de ciudad. Nuevo destino, edición, enlace inválido y guardado incierto en la app local. El interruptor de dirección principal ya tiene nombre y la elección de estado anuncia la etiqueta que se ve |
| [`/addresses`](../apps/mobile/src/app/addresses/index.tsx) | Recuperar una dirección y volver | Lista, límite de datos privados por sesión, selección principal y retorno a la compra en simulación local. Datos del destinatario en el nombre de la dirección editable |
| [`/auth-callback`](../apps/mobile/src/app/auth-callback.tsx) | Gestionar regreso y errores de autenticación | Un enlace antiguo no crea sesiones. Conserva un destino interno y pide iniciar sesión. |
| [`/catalog`](../apps/mobile/src/app/catalog.tsx) | Navegar categorías y opciones | Se consulta la colección por su clave, sin confiar en el título del enlace. Salida de listas vacías y recuperación de página. Filtros de importes libres y predefinidos en USD, rechazo de montos ambiguos, orden editorial vigente y enlaces a colecciones. |
| [`/checkout`](../apps/mobile/src/app/checkout.tsx) | Identificar dirección, resumen y siguiente paso | Nueva dirección seleccionada al volver, edición y nueva elección de envío con datos simulados. Los productos pendientes pueden revisarse en listas largas. Regreso al carrito conservando el plan cuando hay que comprobar una incorporación. |
| [`/claim/[fulfillmentId]`](../apps/mobile/src/app/claim/[fulfillmentId].tsx) | Identificar pedido y presentar opciones | Entrega propia, motivo explícito, destinatario, plazo, intervención y conservación del texto. Sesiones con entrega en espera, entregada, caso previo y conversación activa. |
| [`/diagnostico`](../apps/mobile/src/app/diagnostico.tsx) | Distinguir estado técnico de uso normal | Indicador de conexión verificado contra servidor local |
| [`/favorites`](../apps/mobile/src/app/favorites.tsx) | Recuperar guardados y estado vacío | Lista guardada por cuenta, búsqueda en nombre, tienda y categoría. Tarjeta centrada si hay un resultado. Acceso como visitante, restaurar el último eliminado y diferenciar datos pendientes, sin conexión o productos retirados. Una respuesta de otros artículos conserva la selección local. Mantiene la acción de guardar mientras consulta las opciones de cada tarjeta. |
| [`/forgot-password`](../apps/mobile/src/app/forgot-password.tsx) | Recuperar acceso sin revelar cuentas | Envío único y reenvío tras la espera. Comprobación de código erróneo y contraseña con una sesión simulada. Si falta conexión no envía ni almacena la petición para más tarde. Verificación, reenvío y cambio requieren una acción del comprador. |
| [`/my-store`](../apps/mobile/src/app/my-store/index.tsx) | Localizar pendientes de la tienda | Acceso con vendedor simulado y comprobación de enlaces del comprador sin tienda |
| [`/my-store/order`](../apps/mobile/src/app/my-store/order.tsx) | Identificar envío y estado | Guía, pago, paso explícito, confirmación y sesión en pruebas aisladas de Expo web. |
| [`/my-store/orders`](../apps/mobile/src/app/my-store/orders.tsx) | Buscar pedidos de la tienda | Búsqueda y filtros de entregas en Expo web a 320 y 1280 px. Etiqueta de Cerrados coherente con el botón y estado del filtro |
| [`/my-store/product`](../apps/mobile/src/app/my-store/product.tsx) | Editar fotos, variantes y precio | Edición y alta locales sin guardar |
| [`/my-store/products`](../apps/mobile/src/app/my-store/products.tsx) | Explorar catálogo propio | Búsqueda en el catálogo completo, estado de publicación, imágenes ausentes y paginación sin un botón de más al agotar los artículos. Mantiene las páginas recorridas al limpiar. |
| [`/my-store/settings`](../apps/mobile/src/app/my-store/settings.tsx) | Ajustar perfil de tienda | Vista previa, colores identificados por nombre, cambio y recuperación de logo o portada, guardar y descartar sin salir, combinación de borradores y detección de cambios al guardar. |
| [`/notifications`](../apps/mobile/src/app/notifications.tsx) | Leer avisos y estado vacío | Aviso de reclamo con y sin entrega, filtrado por cuenta, lectura progresiva de 55 avisos, filtro de pendientes sin autolectura y recuperación del historial. Los avisos antiguos de respuestas a opiniones ocultan el contenido privado y conservan los datos de las otras notificaciones. |
| [`/orders/[id]`](../apps/mobile/src/app/orders/[id].tsx) | Ver seguimiento, pago y ayuda | Etiquetas de envío alternativas. Abono confirmado distinto del importe reportado. Un descuento por devolución. Reclamo vinculado al envío y al comprador. Calificación por artículo, borrador y consentimiento. Revisión de cancelación y bloqueo del pago cuando se desconoce el resultado. Condición, opción, cantidad, reembolso y opinión dentro de la acción de volver al producto |
| [`/orders`](../apps/mobile/src/app/orders/index.tsx) | Encontrar compras por estado | Lista del comprador con búsqueda, cantidades y pago en revisión, 320 y 390 px. Importe, fecha, unidades y estado en el orden que se muestra |
| [`/p/[slug]`](../apps/mobile/src/app/p/[slug].tsx) | Conservar compatibilidad del enlace previo | Elección de vendedor y coincidencia de variante. Recuperación de respuesta parcial. |
| [`/p/i/[code]`](../apps/mobile/src/app/p/i/[code].tsx) | Abrir el producto y la opción que el comprador compartió | Abrir la ficha por el identificador compartido, con variante válida, en conflicto o enlace incompleto. Prueba web de Expo. |
| [`/pay/[orderId]`](../apps/mobile/src/app/pay/[orderId].tsx) | Confirmar el estado de verificación | Saldo por cobrar y pago sin métodos. Los pedidos cancelados no se pueden volver a pagar desde un enlace antiguo. |
| [`/product/[id]`](../apps/mobile/src/app/product/[id].tsx) | Ver imágenes, precio y acción de compra | Enlace de variante, color agotado y controles sin duplicar. Compra entregada y control de edición de la reseña. Se comparte el ID compacto de producto y la variante elegida. Copia y apertura con portapapeles simulado. Ventanas de preparación con el mismo texto que la web, también para 0 y 1 día. Dos altas de la misma opción en el carrito de invitado no pueden superar las existencias. Opiniones, respuestas, denuncias reintentables y bloqueos separados por cuenta. |
| [`/reset-password`](../apps/mobile/src/app/reset-password.tsx) | Usar controles y guía de contraseña | Un enlace antiguo abre ayuda desplazable con acceso a la recuperación por código. |
| [`/settings`](../apps/mobile/src/app/settings.tsx) | Distinguir ayuda, preferencias y privacidad | Ajustes por sesión, recarga y desconexión, confirmación antes de borrar el historial y estado de la solicitud de eliminación. Los invitados ven los ajustes del dispositivo. Bloqueos de opiniones por cuenta y confirmación antes de retirar uno. |
| [`/sign-in`](../apps/mobile/src/app/sign-in.tsx) | Entrar y retomar el destino | Marca centrada y foto de la tienda. Google primero si el proveedor nativo está disponible. Alternativa por correo y foco correcto en horizontal. Entrada manual al volver la red, sin reenvíos. Acción visible a 320 × 568. |
| [`/sign-up`](../apps/mobile/src/app/sign-up.tsx) | Registrarse y volver al acceso | Registro por correo, vuelta a compra, campos inválidos y paso privado de verificación. El aviso ocupa el espacio de ayuda. Al reconectar mantiene el formulario y pide pulsar Crear cuenta. |
| [`/store/[slug]`](../apps/mobile/src/app/store/[slug].tsx) | Reconocer el vendedor y catálogo | Portada compacta e iniciales cuando faltan imágenes. Cabecera compacta con información, envíos y opiniones bajo demanda. Estado no disponible, tienda sin conexión e imagen fallida. Productos solo después de resolver la tienda activa. Lista de opiniones, opciones y regreso sin ventanas apiladas. |
| [`/tienda/[slug]`](../apps/mobile/src/app/tienda/[slug].tsx) | Comprobar el enlace de tienda en español | Redirige al perfil correcto con búsqueda, categoría, colección, precio, orden y disponibilidad. Aísla la tienda de parámetros ajenos y evita consultas al catálogo con filtros inválidos. |
| [`/verify-email`](../apps/mobile/src/app/verify-email.tsx) | Aclarar código, tiempo y reenvío | La dirección no viaja en la URL. Un enlace externo o usado no inicia envíos. El formulario de código valida antes de continuar. Conserva ceros iniciales y separadores. Rechaza códigos pegados con dígitos de más antes de enviarlos. |

## Repetir el recorrido aislado del panel

Desde la raíz con las dependencias del monorepo, instalar los motores si hacen falta mediante `pnpm --filter @kora/app-e2e exec playwright install chromium webkit`. Después, ejecutar `node tools/panel/check-local.mjs`. La prueba prepara una compilación estática específica con una API local, inicia servidores en la interfaz de bucle local y comprueba las vistas en Chromium y WebKit. El navegador de pruebas bloquea destinos externos. Las personas, tiendas, importes y pedidos que aparecen en esta prueba son ficticios. No se deben publicar los directorios generados por estas pruebas.

Esta prueba comprueba presentación, navegación y manejo de respuestas de la interfaz. Las autorizaciones de base de datos, integraciones de pago y datos comerciales reales requieren sus propios controles y no se deducen de los resultados visuales.

## Repetir el recorrido aislado de la tienda

Ejecutar `node tools/storefront/check-local.mjs` desde la raíz en una copia de pruebas. Usa el catálogo de muestra de `tests/app-e2e/fixtures/storefront-local.mjs`, con fotografías ya incluidas en el repositorio, y una cuenta de ejemplo. El servidor no tiene acceso a Supabase. Responde a lecturas y a la entrada y salida ficticias, sin crear pedidos, cotizaciones, pagos ni credenciales reales. Las validaciones incluyen los extremos de 320 y 1280 px en ambos motores, anchos intermedios para resultados y fichas, modo oscuro, teclado y movimiento reducido.

Los catálogos sintéticos simulan datos publicados para probar la presentación y no son datos para sembrar, sincronizar ni publicar. El acceso con Google usa una comprobación de origen real y no se sustituye en local. La comprobación de visibilidad del botón en el dominio público no prueba el inicio de sesión con una cuenta real.

### Aplicación y primera publicación de panel

* 26 dic. El panel de administración y vendedores ya sirve la revisión 976b59d con la capa separada de ofertas. Se comprobó el acceso sin sesión y el destino de retorno tras la publicación. Los recorridos con sesión usaron datos de prueba. No se escribieron pedidos, importes ni estados en producción.
* La exportación web de Expo de uso local cubre 32 rutas, el contenedor de pestañas y la recepción de enlaces. Se comprueban las respuestas de soporte incompletas, una entrega sin etiqueta, tiendas sin portada y las variantes sin foto. Para repetir, ejecutar `node tools/design/check-local.mjs` desde la raíz. Las imágenes de control pueden generarse con `MAYAMI_LOCAL_REVIEW=1` y `tools/design/screens.mjs` usando los servidores aislados de la prueba. Se revisaron 20 vistas claras y 20 oscuras.
* La aplicación instalada en iOS y Android, la autenticación con un proveedor real, las notificaciones nativas y los movimientos de dinero quedan fuera de la prueba simulada.

### Primera publicación de tienda y segunda revisión de compra

* 26 dic. Publicada la base 5095030 para mayami.app con el parche privado previamente comprobado. Se conservaron las 173 URL del sitemap y las ofertas por variante. Comprobada la entrada de Google como opción visible. El dispositivo de publicación revisó los 14 pares de HTML y datos de navegación del sitio.
* Historial en web y app con búsqueda en memoria, estados de revisión, importes y unidades. Se pide solo el estado de los pagos asociados en la consulta del comprador filtrada por su cuenta. El detalle evita repetir pago o cancelación mientras se revisa un pago. El reintento de opciones de pago no ejecuta cargos. Pruebas en navegador en Windows, 26 de tienda y 18 de app, más 199 de core y 295 de tienda.

### Historial desplegado y edición de artículos

* 26 dic. La revisión de tienda 7c8e5d5 ya recibe el tráfico de mayami.app. Se comprobó la entrada de visitante a pedidos, el retorno, la visibilidad de Google y el aislamiento de las páginas privadas. La compilación de prueba de la aplicación también exportó paquetes para iOS y Android. Esos paquetes no se publican.
* El editor del panel permite saltar directamente a datos, variantes, costos, galería y asignación por variante. Inventario, variantes sin activar, nombre, séptimo punto y borrador al salir se prueban en local, además de la separación entre guardado general y condición. Se conserva la confirmación específica para asignar fotos. Se protege a quien sale por enlaces del panel, cambia de tienda o cierra sesión. La recarga utiliza el aviso del navegador cuando está disponible y no guarda campos sensibles en el dispositivo.

### Perfil de vendedor y administración

El perfil valida el tipo y tamaño del archivo antes de la subida y libera las URL de vista previa. Guarda únicamente campos con cambios, exige la versión de tienda revisada y permite comparar conflictos de dos editores sin reintentar automáticamente. Pruebas del panel en Windows con 38 casos en navegador y 95 unitarios, además de los 38 de herramientas. Se simuló el conflicto y la confirmación con respuestas locales. La selección de imagen y el cambio entre tiendas no escribieron en almacenamiento remoto.

### Categorías

Catálogo y símbolos compartidos entre el panel, Inicio y la app. Al editar se mantiene la dirección existente, se detectan duplicados y se evita guardar enlaces cambiados sin confirmación. Los estados de las categorías restringidas conservan la revisión obligatoria. Pruebas locales sin alterar el catálogo, con cuatro casos de categorías en los dos navegadores dentro de los 42 del panel, 26 de tienda y 18 de Expo web. Se verificó el acceso antes y después de cargar los datos de Inicio para evitar interrumpir una consulta al cambiar de página en la prueba.

### Búsqueda, enlaces y visibilidad de la tienda

Enlaces antiguos de tienda en el catálogo se resuelven antes de empezar a mostrar la carga. El perfil activo conserva la consulta y la pestaña de información. Los avisos de preguntas abren la sección de la ficha estable. Se probó el estado vacío con y sin categorías confirmadas y se distingue de una búsqueda restringida. Los rangos admiten coma y punto, conservan los valores que necesitan corrección y enfocan el campo afectado. Se comprobó también el diseño de 320 px.

La política de devoluciones tiene un enlace desde la identidad de la tienda y cada oferta indica la URL del vendedor. Se mantiene el precio que corresponde a la opción disponible. Se evita completar conjeturas sobre portes, plazos, marcas o calificaciones. Se verificaron muestras públicas del mapa, el destino de enlaces antiguos con variante y las exclusiones de búsqueda. Las cifras de la cuenta privada de búsqueda quedan fuera de Git. El rastreo de Google tiene su propio calendario.

### Ficha y compra

Con sesión, la cabecera de 320 px pasa de dos filas a una sin reducir las áreas de toque. La foto y los controles de compra de la ficha de referencia caben en portátiles de 720 px de alto. Los títulos y el detalle de entrega pueden crecer sin truncarse. Una variante agotada permite buscar otra disponible sin seleccionarla por el cliente. Los cambios de color usan la URL compacta y una opción sin fotografía no toma prestada otra imagen. Se validaron 298 casos unitarios y 44 recorridos web, incluidos la galería ampliada, el teclado, la búsqueda, la cantidad y el carrito. La prueba de acceso espera la respuesta del carrito de la sesión recién iniciada antes de navegar.

### Segunda publicación de administración y vendedor

Se comprobó en Marketplace que la marca de tiempo cambia antes de cada actualización de tienda. La versión de 0f2cd47 se publicó en el panel tras pasar 42 pruebas de navegador y controles adicionales con ofertas. Verificados el acceso anónimo y la privacidad de las rutas internas.


### Verificación de pagos

Los datos del abono y la respuesta al cliente se capturan por separado. Se validan el monto y la precisión antes de enviarlos, además de volver a comprobar el pago y la sesión antes de una decisión. El formulario no repite automáticamente una operación con respuesta incierta. El filtro local indica cuándo solo afecta la página actual y la búsqueda no lleva referencias de clientes a la URL. Los recorridos cubren las transiciones con respuestas simuladas, referencias largas y el límite de 100 filas. La carga anticipada del enlace de Tasas en el resumen provocó solicitudes interrumpidas al navegar en WebKit y se cambió a carga bajo demanda.

### Tercera publicación de tienda web

La versión de 04584d2 recibió todo el tráfico. Verificados la ficha real y sus controles en móvil de 390 px y portátil de 1280 × 720. La compra del caso de prueba se hizo exclusivamente en local.

### Pagos, liquidaciones y ventas

Publicada la revisión de pagos de 2041daf. Verificados el archivo de la ruta publicado, su protección y el retorno tras identificarse. Se comprobó cada decisión con operaciones locales interceptadas.

En liquidaciones se distingue el saldo contable de lo que aún se puede programar, tienda por tienda. Una lectura incompleta se reintenta y no produce totales ficticios. Se comprobaron el cambio de tienda, la separación de los ajustes y la confirmación de referencias sin transferir ni registrar fondos. La consulta de ventas del servidor limita el resultado a las 500 líneas más recientes. El panel lo indica cuando llega al límite. En líneas devueltas se etiqueta la comisión original del pedido y se remite al balance para el importe liquidable. No se ha modificado la contabilidad.

### Tasas de cambio

Ahora se distinguen fijar la tasa y retirarla desde el panel y desde el cliente de la API. Vigencia, decimales, fuente, par y política se comprueban al editar. Una actualización de brecha presenta el impacto sobre los productos que siguen el costo y vuelve a leer las tres tasas del lado del servidor antes de solicitarla. La verificación previa reduce conflictos, sin sustituir el control transaccional del servidor. Se probó únicamente con fuentes y respuestas simuladas. La comprobación de correo, permisos, facturación y precios reales sigue limitada a lectura.

### Saldo de los pedidos

El servidor ya descuenta las devoluciones y cancelaciones del total y mantiene el importe pagado neto. La lista, el detalle y la página de pago deben respetar esas cifras. Las cuotas conservan el importe inicial y sí hay que descontarles los abonos y las reducciones. En la prueba aislada de 100 USD con 20 descontados y 30 abonados, el total actualizado fue 80 USD y quedaron 50 USD por pagar. Para una devolución en curso se mostró el estado y se evitó ofrecer un pago. Se verificó el acceso directo por enlace sin crear transacciones.

### Administración de pedidos, abonos y devoluciones

- El detalle ofrece accesos al plan, los pagos y los movimientos. Al abrir el comprobante desde el pedido se distingue el importe depositado de la cotización original. Al cerrar se recupera la posición en el pedido.
- Los pedidos y las cuotas se recorren por páginas. La vista de cuotas identifica qué filas incluye cada suma. Se preservó el corte UTC anterior y se corrigió el detalle, que marcaba como vencido un compromiso durante todo su último día.
- El operador identifica unidades, motivo y reposición de inventario antes de reembolsar. Registrar dinero ya devuelto al cliente es una acción distinta. La lectura debe cubrir todos los asientos de esa cuenta antes de aceptar una referencia. Si faltan registros, cambia el pedido o se pierde la respuesta, el panel detiene la acción y pide revisar. La autorización y la contabilización siguen en el servidor.
- Pruebas con datos ficticios en ambos motores, incluida la recuperación de comprobantes PDF y el control de la vista móvil clara y oscura. No se hizo una operación real.

### Entregas individuales de vendedores y administración

- El vendedor puede encontrar una entrega por pedido, transportista, guía o artículo. Se indica cuándo el historial llega al límite de la consulta y se distinguen las entregas cerradas.
- Antes de despachar se comprueban artículos, pago y estado. Sin adelantar una etapa por defecto. Entregar requiere confirmación expresa. La guía se exige al despachar a domicilio, con el transporte de la tienda, si aún no existe.
- El panel y la app vuelven a leer la entrega antes de guardar y descartan cambios de sesión. Se probó la respuesta perdida con datos ficticios. Estas comprobaciones complementan la validación del servidor y no sustituyen una transacción.

### Envíos agrupados y acceso directo

- Lotes, encargos sin lote y entregas en curso se consultan por separado. La búsqueda se aplica antes de limitar el resultado y la selección se conserva entre páginas de encargos.
- Al asignar hay que identificar el lote y revisar los pedidos. Se vuelve a comprobar que cada entrega siga sin lote. La vista previa separa entregas que avanzan, pendientes de pago y sin cambios. Si falta información, cambia el grupo o falla la lectura, se detiene el avance. No se envía una segunda operación al perder la respuesta.
- Se usa la misma regla de destino en el índice y el acceso al panel para evitar la navegación intermedia. Los enlaces de retorno validados siguen teniendo prioridad y se conservan los controles de cada rol.

### Ayuda y documentos de compra

- La política de privacidad, las condiciones, el cierre de cuenta y las devoluciones tienen enlaces por apartado. El móvil usa un índice desplegable. En escritorio, los temas acompañan la lectura. El texto y las fechas de las políticas publicadas permanecen intactos.
- Contacto muestra el correo junto al botón para copiarlo. Desde una ficha se conserva el enlace público de la variante. El correo no contiene credenciales ni datos de pedidos. Si se llega desde Pedidos hay un solo enlace de vuelta.

### Dirección de entrega

- La compra permite corregir los datos de quien recibe. Al cambiar la dirección se pide elegir el envío de nuevo. La app conserva en memoria el identificador del destino guardado para la compra de esa cuenta. El teléfono y la calle quedan fuera de los enlaces.
- Al pegar un teléfono se admiten los formatos locales e internacionales de Venezuela. Las sugerencias no obligan a limitarse a ciudades de una lista. Se conservan los campos si hay un error.
- Se comprueban cuenta, dirección y versión antes de editar o retirar. Si se interrumpe la red después de crear una dirección, se consulta su identificador antes de tratar de guardarla de nuevo. La decisión sobre la dirección principal sigue perteneciendo al servidor.

### Reclamos y conversaciones

- La bandeja distingue las respuestas pendientes y los escalados. Se puede buscar un número de reclamo, incluido uno parcial, o el código del pedido con su prefijo. Los textos privados se consultan dentro del caso. Las tarjetas indican el estado y la tienda sin exigir un toque preciso en el extremo.
- Se corrigió la consulta repetida de permisos al mostrar los controles de cada mensaje. Abrir una respuesta y cerrar el caso son acciones separadas. El destinatario y el resultado se eligen expresamente. Cuando el contacto está bloqueado se ofrecen solo destinatarios privados compatibles.
- Se contrasta el estado y el historial antes del envío. Si cambia la conversación hay que revisarla y el texto queda disponible. El servidor actual recibe el identificador y la resolución sin una versión esperada. La comprobación del panel reduce conflictos, aunque no puede excluir dos escrituras exactamente simultáneas. No se cambió el servidor.
- La gestión de denuncias exige una decisión explícita, revisión del contenido y el papel correcto. Se evita repetir un envío no confirmado.

### Opiniones y moderación

- Se redujo el resumen del vendedor para dar espacio a la primera reseña. La respuesta incluye el nombre y la variante del producto y explica cuándo el texto seguirá oculto. Se protege el borrador al cerrar. Las calificaciones se filtran hasta la cantidad de estrellas seleccionada.
- La opinión del cliente y la respuesta del vendedor se moderan por separado. El motivo seleccionado se muestra completo antes de confirmarlo. Si cambian el contenido, el responsable o la denuncia, se vuelve a la lista y se revisa el estado antes de volver a actuar.
- Se probaron por separado la pérdida de respuesta, la edición simultánea y una denuncia resuelta en otra sesión. El caso inicial del reclamo se lee del historial moderado y la vista de tienda excluye los mensajes privados de comprador y administración.

### Posventa desde Mis pedidos

- Cada entrega compatible ofrece una entrada para reportar el problema o consultar su conversación. El motivo parte sin seleccionar. Se revisan las normas antes de enviar. Cuando hay bloqueo se explica quién recibe el mensaje.
- Los avisos que solo traen un identificador de reclamo se contrastan con la cuenta, pedido y entrega. El historial conserva los mensajes dirigidos a la persona compradora y excluye los destinados solo al equipo de la tienda.
- Si se corta la respuesta, el texto sigue disponible. Revisar estado consulta de nuevo sin repetir la acción y distingue un mensaje nuevo de otro anterior idéntico. Se cubrieron el cambio de destinatario, las conversaciones anteriores, el bloqueo y la intervención.
- La revisión general del panel espera a que cada página muestre su encabezado y termine de cargar el contenido antes de medirla. Se repitieron los ocho recorridos del panel en móvil y escritorio.

### Reclamos y avisos en la app

- El acceso desde un pedido, un aviso o el enlace de una notificación comprueba la cuenta y la entrega. Las entregas pendientes no abren el formulario. Se eligió mantener el motivo vacío al inicio y pedir confirmación al abandonar el texto.
- La lectura automática sigue limitada a avisos visibles en Todos. En Sin leer el contenido se mantiene hasta abrirlo o marcarlo. La prueba con 55 avisos dejó cinco pendientes al marcar los primeros 50. Un aviso de reclamo sin acceso no abrió datos ni se marcó al pulsarlo.
- Se probaron el estado sin sesión, el permiso de envío, la confirmación perdida, el historial y la intervención en Expo web. Se exportaron los dos paquetes nativos de prueba. Esto no verifica notificaciones reales en un teléfono.


### Opiniones de compras entregadas

- Se puede calificar cada artículo desde la entrega y la ficha. Para el mismo producto hay una elección de compra si existe más de una entrega. Se comprobó la lectura paginada de 107 compras de prueba.
- Las reglas vigentes se comprueban al abrir y al enviar. La aceptación exige una acción de la persona. Se comprueba la identidad, la entrega y la vigencia de los 60 días de edición desde la primera opinión. Se conserva la visibilidad de las moderadas.
- Si el servicio pierde la respuesta se consulta la opinión antes de sugerir un reintento. Se ensayaron dos ediciones concurrentes, un error de red, el descarte y las acciones a 320 px. El panel y la web también comprueban que las palabras de un botón se mantengan enteras.


### Catálogo e inventario

- Se corrigió el enlace de edición que salía de la tabla en 1280 px. Los cinco estados ya caben en el móvil. Se comprobaron nueve anchos de 320 a 1440 px, lectura por teclado y que los botones no partan palabras.
- El catálogo lista 25 productos por página en ambos roles. El editor conserva la página, el texto y los filtros en memoria de la misma cuenta y tienda. Al cambiar de cuenta o de tienda se descartan los filtros.
- En inventario se puede buscar por título, variante o SKU sin tildes, guiones ni distinción de mayúsculas. En la prueba de 507 variantes se consultaron 25 al abrir. Al buscar se cargó un índice por bloques sin repetir la lectura en cada tecla. La prueba de guardado exigió el mismo producto, cantidad y fecha de edición. Se ensayaron la pérdida de foco, el borrador y la salida sin guardar.


### Configuración y envíos

- Se muestran los datos de cobro en campos separados, se comprueban claves duplicadas y se expresa la vigencia real de la cotización. El cambio de visibilidad y la edición se revisan antes de aplicar. Al cambiar únicamente una comisión se envía ese campo y se conservan las instrucciones.
- Las tarifas se agrupan por zona. El vendedor ve cuándo falta un método o una zona. La edición se limita a la tienda y la activación no convierte una tarifa de muestra en comercial sin revisión. Se probaron los dos roles.
- Las operaciones se verifican con la misma sesión, con filtros por registro y, cuando existe, por fecha de actualización. En tablas sin versión hay una comprobación antes de escribir y una condición sobre el estado, los importes y el alcance. No hay una transacción conjunta de servidor. Si falla la segunda de dos escrituras, se informa de la primera y se vuelven a consultar los valores.
- Las pruebas de los formularios usan respuestas locales. La batería histórica que escribe en una base completa queda adaptada a la confirmación adicional y fuera de la verificación de producción.


### Auditoría y controles dentro de la tarjeta

- La lista de actividad solicita solo los campos de identificación y fecha. El detalle carga un registro comprobado al abrirlo. La vista de cambios se limita a campos y valores conocidos. No se almacena el cuerpo completo en la caché de la vista.
- Se agrupan los registros por área en español. Se comprobaron la página siguiente con registros nuevos, el intervalo de fechas en hora de Venezuela, el retorno de foco y un detalle que no correspondía al solicitado.
- La comprobación de anchos ahora compara los bordes de cada campo y botón con la sección que lo contiene. Falló en los dos motores a 320 px en el campo del importador. Tras corregirlo, se repitieron los recorridos de administración y ventas en móvil y escritorio.


### Importación de fichas y control de costos

- Corregido el nombre de variante reducido a unos pocos píxeles y el código fuera del área útil. El historial ya pasa de las últimas 30 importaciones y enlaza a la ficha creada.
- Un costo de referencia no activa por sí solo el guardado interno ni el ajuste automático. Las dos opciones se muestran por separado y quedan en el resumen. El precio automático requiere precios coherentes y condiciones vigentes.
- Se distinguen la creación en moderación, la carga de fotos, la falta de confirmación y el guardado posterior de costos. Se vuelve a consultar el origen y se evita repetir la creación cuando ya está acreditada. Los pasos son operaciones separadas en el servicio existente.
- 32 recorridos locales en Chromium y WebKit con controles a 320–1280 px, archivos sintéticos, estados concurrentes y pérdida de respuesta. Ninguna importación real. La séptima entrega del panel (19341770) ya sirve catálogo, inventario, configuración y tarifas. Este cambio posterior sigue en pruebas para su propia publicación.


### Confirmación de cancelación de compra

- En la tienda se reemplazó la pregunta del navegador por un resumen con número, unidades, nombre del producto y monto. La app usa la misma comprobación previa, protegida contra reenvío al volver la conexión.
- El pedido debe pertenecer a la misma cuenta y continuar sin pago ni comprobantes por verificar. Una respuesta de otro titular se descarta antes de entrar en la memoria de consultas.
- Si la respuesta se pierde, se consulta el estado y se bloquea el acceso al pago desde esa vista hasta verificarlo. La decisión de cancelar sigue bajo las reglas de la transacción existente.
- En Windows pasan 118 recorridos de tienda y 82 de la app web en Chromium y WebKit. Incluye cancelar, conservar, cambio de monto, otro titular, aparición de un reporte de pago y confirmación perdida con y sin evidencia del resultado. 300 pruebas de tienda, 179 del cliente de datos y 213 de la lógica compartida. Datos ficticios y servicios locales.


### Lectura de recomendaciones

- Los pares de producto y comprador se deduplican por sección en el servicio existente. Se muestran por sección y se explica la atribución a siete días, sin presentar su suma como compras únicas.
- La pantalla vacía ya no reserva cinco tarjetas de ceros. Admite coma o punto en los pesos y límites enteros. Restaurar los valores iniciales solo prepara una propuesta. La confirmación muestra diferencias y compara la versión al guardar.
- 16 recorridos aislados en Chromium y WebKit, 222 pruebas del panel, 38 de herramientas, compilación y revisión estática. Ningún cambio real de ponderaciones ni activación de personalización.


### Colecciones y revisión conjunta del panel

- El editor respeta el horario de Caracas aunque el dispositivo esté en otra zona. Una colección nueva queda oculta hasta que se active. Antes de guardar se revisan las diferencias, qué productos se verían y las condiciones de visibilidad. Quitar una ficha de una colección conserva el producto.
- Los cambios de orden usan varias operaciones del servicio actual. Se detienen al detectar un conflicto o una respuesta incierta. Se indica cuántos se confirmaron y se ofrece recargar sin repetir a ciegas. La lista completa no constituye una transacción única.
- En Windows pasaron los 372 recorridos locales de los 14 archivos de pruebas del panel en Chromium y WebKit. Incluyen inventario de 507 variantes, 4 anchos, los 34 destinos con sesión de prueba y 3 de acceso. Se suman 229 pruebas internas y 38 de herramientas, revisión de tipos, estilo y compilación estática. Las comprobaciones con permisos y cambios de datos se limitan a simulaciones locales.


### Colecciones en la tienda web y la app

- Inicio reutiliza la lectura editorial que ya hace el catálogo. Se seleccionan los bloques con artículos publicables y comprables, sin anuncios de productos de demostración. La consulta por enlace comprueba fechas y estado, incluso si el usuario tiene permiso para ver borradores. La lista sin filtros respeta el orden decidido por administración y conserva la lectura comercial de cada variante.
- Las campañas editoriales pueden cambiar. Su dirección recibe un título propio pero se mantiene fuera del índice y del mapa. El enlace vencido ofrece el catálogo, sin derivar a productos de una selección distinta.
- En Windows pasaron 136 recorridos de tienda, 98 de Expo web y 184 pruebas de API. Las colecciones con productos son datos locales de prueba. La consulta anónima de producción encontró colecciones visibles pero ninguna asociación de producto. No se han asignado artículos ni alterado campañas.


### Enlaces de producto y panel publicado

- El enlace compartido identifica el producto y la opción seleccionada. Los enlaces antiguos de nombre repetido distinguen vendedor. Si falta parte de la respuesta se ofrece reintento. Se comprobó que una entrada directa a una ficha en Expo no solicita Inicio hasta abrirlo y que la vuelta mantiene su posición.
- 146 recorridos web y 116 recorridos web de Expo en Chromium y WebKit con datos locales. 34 capturas de la app en cada tema. No se modificó la asociación de dominios nativos ni se publicó ninguna aplicación.
- Panel 2dcf60c al 100 % en 4d699c08 el 26 de diciembre a las 22:37 UTC. Copia de publicación con 372 recorridos de panel, 8 pruebas de ofertas y 18 comprobaciones visuales. 12 lecturas anónimas posteriores. Tres colecciones activas sin artículos asociados visibles en las consultas públicas, sin cambios en el catálogo.


### Acceso, verificación y recuperación en Expo

- 132 recorridos de Expo web en Chromium y WebKit, con móvil vertical y horizontal y escritorio. 198 casos de integración de acceso y API. La prueba automática de iconos identifica los nombres que caerían en la etiqueta genérica. Se corrigieron la vuelta y el cierre de secciones.
- 4 casos de interfaz de Google con proveedor simulado. Datos de prueba, sin solicitar correos a proveedores, iniciar sesiones reales, cambiar contraseñas ni publicar versiones nativas. Faltan los recorridos en un dispositivo instalado.


### Controles de cuenta en la web y publicación de las colecciones

- /cuenta/preferencias es privada y está fuera del índice. Los cambios se limitan al campo elegido, la cuenta y la versión que se revisó. La confirmación de borrar historial conserva el foco y los pedidos. No se envían operaciones reales en las pruebas.
- 166 recorridos en Windows, 20 específicos de preferencias en dos navegadores, 300 pruebas de tienda y 194 de API. La prueba de cambios de cuenta y de conexión usa datos locales. El enlace de eliminación lleva a la página de información existente.
- 06071ae se publicó en mayami.app en la versión bce38023 a las 22:55 UTC del 26 de diciembre. Mac con ofertas, 146 recorridos en Chromium y WebKit y 14 pares de respuestas equivalentes. 25 lecturas anónimas y 18 comprobaciones de navegador en producción. El mapa conserva 173 URL. El nombre antiguo de la Monstera da un solo 308 a la ficha canónica. La variante se conserva.


### Privacidad y cuenta en la app

- La app diferencia la elección de cada cuenta del permiso del teléfono. Recarga los ajustes al entrar y comprueba la versión antes de guardar. No reenvía una solicitud de eliminación de forma automática.
- La foto se sustituye solo si sigue siendo la que se mostró. Si no se puede confirmar qué foto quedó activa se conserva el archivo privado. La limpieza de fotos antiguas es de mejor esfuerzo.
- 160 recorridos en la versión web de la app en Chromium y WebKit con datos ficticios, incluidas las 10 pruebas de foto. 208 pruebas de integración, 230 iconos comprobados. Sin publicación nativa ni cambios en cuentas reales.


### Vendedor en la app

- El vendedor puede encontrar y editar artículos que están más allá de la primera página, con filtros de título y estado. Se probó con 60 productos y una coincidencia en el último.
- La misma comparación de campos se usa en el panel y en la app. Se leen los permisos de la cuenta antes de guardar. Se filtra por tienda y versión y se conserva el borrador si no se puede confirmar el resultado. Los archivos ya subidos se reutilizan al reintentar dentro del editor. La política actual de almacenamiento limita la limpieza de imágenes sin vínculo.
- 24 recorridos en Chromium y WebKit sobre la compilación local de Expo para web y 208 comprobaciones de integración. Se verificaron conflictos, opciones de descarte, pérdida de respuesta y lectura de la imagen seleccionada con datos de prueba. No se editó una tienda real.


### Enlaces del catálogo en la app

- En «Audio» se redujeron las repeticiones y se agruparon las opciones de precio. Las categorías que no caben se abren en una lista. En la captura de 320 px con un resultado, el primer producto de la tienda de prueba subió aproximadamente 186 px.
- Pruebas de perfil sin acceso, colección vencida, límites con coma y punto, 20 productos exactos, varias categorías, diálogos y desconexión. Los enlaces de tienda solo trasladan filtros conocidos. Se mantiene la lista continua de la app, sin convertir la página de la web en un desplazamiento artificial.
- 28 recorridos de navegador de la app, 216 verificaciones de integración, 216 del núcleo y 300 de tienda web. El validador de precios se comparte sin cambiar la regla comercial de la web. La entrega a sistemas móviles sigue separada de la tienda web.


### Guardados en la app

- Una única lectura de la selección alimenta las tarjetas. La app evita pedir fichas en segundo plano y conserva el corazón hasta completar el cambio. Comprueba la misma cuenta tras perder la respuesta. Muestra un aviso si no puede recuperar un producto y conserva su identificador.
- Se probó la paginación con hasta 441 entradas, las búsquedas sin tildes, el aislamiento por cuenta y la pérdida de respuesta. 227 comprobaciones de integración y 24 recorridos con datos simulados entre Chromium y WebKit. No se cambiaron favoritos reales.


### Favoritos de la tienda web

- Se comprobó que la acción de abrir un producto y la de deshacer caben a 320 × 568 sin chocar con la barra móvil. Una lectura fallida no dispara un cambio de selección. La aplicación verifica la cuenta y recupera el estado real ante pérdida de respuesta, sin reenviar el cambio automáticamente.
- 301 comprobaciones de tienda, 205 de API, tipos, lint, compilación y 14 recorridos específicos. Casos con sesión e invitado, teclado, desconexión, variantes, productos ausentes y deshacer con error. Preferencias quedó activa en producción en la versión d4f40215-ddb7-4806-adcc-252acba0fa28, con respuesta 200 y noindex en las consultas anónimas.


### Cantidades y preparación

- El carrito de la app conserva cantidad e importe confirmados mientras actualiza. La respuesta puede limitar las unidades. Si se corta, se comprueba el estado de la misma cuenta sin reenviar la operación. En dos entregas se contrastó un total de cinco cifras y en la prueba de dos unidades se usó un subtotal distinto de multiplicar el precio unitario para detectar cálculos indebidos.
- El plan de pago completo se resume sin selector redundante cuando es el único disponible. Se mantiene la selección para otras opciones y se ofrece actualizar cuando no hay ninguna. Se muestra una referencia en bolívares solo si la tasa es válida, sin usarla para cobrar.
- 18 recorridos de app en Chromium y WebKit, 250 verificaciones de integración, 228 de API, 217 del núcleo, 301 de tienda para el texto compartido de preparación. Comprobados tipos, lint y exportación web de Expo. Sin tocar pedidos, precios ni existencias reales.


### Carrito web, acceso por voz y navegación

- La cantidad y el precio quedan juntos. La foto y el nombre llevan a la variante concreta. La confirmación de quitar el producto queda debajo sin desplazar el precio. Se conserva el subtotal enviado por el servidor aunque no coincida con una multiplicación local.
- En la prueba de dos planes, la selección anterior podía seguir marcada durante la navegación de la página. Se corrigió y se comprobó que la opción, URL y enlace de compra se mantienen sincronizados, incluso con teclado y recarga. Pago completo como única alternativa se presenta como información. Los demás planes siguen necesitando una elección cuando corresponda.
- 196 recorridos en dos motores, 301 pruebas de tienda, 228 de API y 217 del núcleo, tipos, compilación y lint. El análisis local de 120 estados de la tienda en cuatro combinaciones de tamaño y tema no detectó desbordamientos ni incidencias en las reglas automatizadas evaluadas de accesibilidad (axe-core 4.14.1). Es una revisión parcial automatizada con datos ficticios, no certificación ni prueba con tecnología de asistencia física.


### Costos, teclado y accesibilidad en administración y tiendas

- En móvil cada variante tiene su costo, precio vigente, propuesta y desglose. Una cifra incorrecta no borra los demás cálculos. Sin tasa válida quedan los conceptos que no dependen de ella. Se conserva el cálculo compartido y el ajuste explícito de precio automático.
- Se distinguen correcciones de formato, cambios de importe y borrados explícitos, también cuando falta una clave. Se quitó la tabla angosta de siete columnas. En escritorio se aprovecha el ancho que queda debajo de fotos para comparar dos variantes.
- Se ajustaron los nombres de botones y columnas de acciones, regiones de navegación, contraste de avisos y foco al rotar la pantalla. Se comprobó el escritorio y el móvil con 144 estados del panel y 16 del editor con datos de prueba. Sin incidencias de las reglas analizadas ni desbordamientos. Las pruebas siguen siendo parciales y simuladas.
- La tasa de prueba del importador había caducado porque el simulador local seguía activo después de dos horas. El simulador la renueva sin depender de servicios externos. Las pruebas de vencimiento usan su propio reloj.


### Lectura y navegación de la app

- En 68 estados de la exportación de desarrollo se corrigieron la región sin identificar, la falta de nombre del interruptor de dirección principal y las imágenes decorativas sin alternativa. El catálogo conserva una región identificada dentro del contenido principal.
- Se comprobó que los controles de direcciones y de pedidos informen del contenido visible. Los casos restantes de coincidencia del nombre incluyen la concatenación de textos contiguos sin separadores en la representación web de React Native, las iniciales del avatar, el orden del resumen de opción y las etiquetas específicas de stock de algunas tarjetas. Las dos últimas necesitan coordinación con las vistas de ofertas privadas. Queda pendiente una validación física con VoiceOver y TalkBack.
- 234 recorridos de Chromium y WebKit con la API simulada, tipos y lint. Sin iniciar operaciones de compra ni modificar instalaciones.


### Límites del carrito y confirmaciones

- La suma de unidades para la misma variante se comprueba bajo el bloqueo de la operación local. Repetir una adición nunca recorta ni sustituye en silencio lo que el cliente ya había elegido.
- Con sesión se comprueba que el recibo de la operación corresponda a la variante, que tenga una cantidad válida y que informe si es la confirmación original o una recuperación. La disponibilidad y los totales definitivos son los del servidor.
- 219 pruebas de lógica compartida, 239 de API, 261 de los recorridos internos de la app y 70 recorridos dirigidos de compra y navegación en su exportación web. Las pruebas se hicieron con datos locales en Chromium y WebKit. No se ha distribuido una nueva app.


### Compra rápida desde los resultados y las tarjetas

- El control enlaza a la variante de la ficha y, con diálogo nativo disponible, vuelve a consultar precio, opciones, tienda e inventario al abrir. Se carga a demanda. Sin alta automática, una sustitución de tienda, variante retirada o consulta fallida nunca confirma un agregado.
- Se puede cambiar de color, ver el subtotal de varias unidades y seguir en la misma posición del catálogo. Escape, Atrás y el cierre visible devuelven el foco a la tarjeta. El enlace a la ficha conserva la opción.
- Verificación local en Chromium y WebKit con 222 recorridos, 301 pruebas internas de la tienda, una revisión de accesibilidad de 120 vistas y otra de 56 estados del diálogo. Incluye invitado y cuenta ficticia, precio y stock que cambian, doble toque, pérdida de confirmación y respuesta para otra variante. No se realizaron pedidos.


### Personas y solicitudes del panel

- La función de consulta devuelve hasta 200 coincidencias. El panel muestra ese alcance, presenta grupos de 25 y permite localizar cuentas anteriores. Las búsquedas no se incluyen en la dirección web. Los cambios de administración requieren revisar la persona y el alcance. Se consulta de nuevo la cuenta, se usa la sesión que abrió la revisión y se confirma el resultado. La función existente decide los permisos y no admite un bloqueo de versión atómico.
- Las solicitudes se recorren por fecha y estado sin el anterior corte de 200 filas. El motivo, la cuenta exacta y las consecuencias se pueden leer antes de decidir. La nota de rechazo no se reutiliza al cambiar de persona o de acción. No se presenta un envío incierto como cierre realizado.
- 42 recorridos locales en Chromium y WebKit, con permisos simulados, cambios concurrentes, doble activación y conexiones interrumpidas. 24 estados adicionales de accesibilidad en temas claro y oscuro. Ninguna modificación de roles, datos o cuentas reales. La prueba del editor incluye la combinación comprobada en WebKit para macOS sin omitir las verificaciones de foco.


### Directorio, alta y equipo

- Se recorre el directorio de tiendas en bloques. Las consultas de comisión base diferencian regla de tienda, regla general, tienda propia y falta de información. La base puede diferir de la comisión de una categoría concreta.
- La dirección sugerida y la cuenta del dueño se revisan antes de confirmar. El alta solicita una tienda pendiente y comprueba la respuesta. Se distingue una pérdida de confirmación de una tienda ajena con la misma dirección. Si solo falla el segundo paso, la recuperación lleva al equipo de la tienda ya creada.
- Al agregar o retirar integrantes se muestra el rol actual y su posible sustitución, incluida una advertencia al retirar al único dueño. Se verifican la cuenta y el equipo al confirmar. Se conserva el procedimiento existente con auditoría del servidor. Como no admite una versión esperada, el alta por correo y su verificación no constituyen una única operación atómica.
- 480 recorridos del panel con dos navegadores. Incluyen 42 de usuarios, 52 de directorio y equipos y 6 de selectores. 32 estados adicionales de accesibilidad sin hallazgos automáticos para el directorio. Cada operación se simuló en la máquina local. El publicador debe descartar todo el paquete de pruebas y preparar una compilación de publicación independiente.


### Búsqueda y navegación con conectividad limitada

- Al deslizar, los filtros y la ordenación se mantienen al alcance en móvil si hay altura suficiente. La lista de categorías se abre a petición, el selector de disponibilidad distingue acción y estado, y los precios y el botón de aplicar se adaptan a la altura que queda encima del teclado.
- Atrás, Escape y Cancelar devuelven el foco a Filtros sin aplicar el borrador. La opción de ordenar, los demás filtros y la posición se conservan cuando corresponde. Se probaron los cambios de ancho, el teclado, la selección táctil, el giro y las correcciones de precio.
- La búsqueda enviaba el catálogo dentro de un bloque oculto que requería ejecutar un script para sustituir los recuadros de carga. El documento inicial ya contiene los productos visibles. Con JavaScript desactivado se puede filtrar, ordenar y comparar las variantes enlazadas. Los apartados de cuenta y compra explican el requisito y permiten salir al catálogo o pedir ayuda.
- Se verificaron 258 recorridos locales en Chromium y WebKit, 302 comprobaciones de tienda, tipado de las pruebas, 76 estados de accesibilidad automatizados y ocho comprobaciones adicionales de foco. Las alturas de teclado se simularon y deben contrastarse en teléfonos físicos. Publicación pendiente de la preparación independiente con el parche de ofertas.


### Liquidaciones y cuentas con varias tiendas

- Las consultas de miembros y tiendas usan grupos acotados y orden comprobable. Una cuenta con una respuesta vacía puede actualizar accesos. Una lista parcial o ajena impide elegir automáticamente una tienda equivocada. Se distinguen los nombres repetidos por su dirección.
- Liquidaciones permite buscar por nombre, dirección o enlace, abrir el desglose y consultar los pagos de esa misma tienda. Las respuestas que mezclan tiendas o estados se rechazan. Se han mantenido las confirmaciones y el procesamiento en el servidor.
- En directorios de más de doce tiendas se piden solamente los saldos visibles. Hay como máximo cuatro lecturas de saldo simultáneas por pestaña. El resumen de todas se calcula a petición e indica su hora de consulta. No es un corte contable simultáneo. Al cancelar, fallar una lectura o iniciar una decisión se descarta el resumen. Las pruebas utilizan exclusivamente datos ficticios.
- La consulta de nombres de clientes en el panel está acotada y omite teléfonos. No hay cambios en la base de datos, las políticas de acceso, el dinero, la cuenta ni los permisos.


### Resúmenes de administración y vendedor

- Cada tarea abre su lista filtrada. Se priorizan las cuotas vencidas, los pagos por verificar y los envíos por preparar. El resumen de cada tienda distingue el saldo y las ventas de los últimos 30 días.
- Se conserva lo que está disponible si una consulta falla, con reintento y hora de actualización. La ausencia de un importe no se convierte en un cero. El estado de los avisos al teléfono separa las entregas aceptadas por los proveedores y las fallidas.
- En la exportación local de Windows se comprueba la correspondencia de los fragmentos de navegación. Se cubrieron 546 recorridos del panel en Chromium y WebKit, 267 pruebas de administración, 41 de herramientas y 80 revisiones automáticas de accesibilidad. Se usaron cuentas y operaciones locales ficticias.


### Carrito y favoritos al pasar de visitante a cuenta

- Se comprueba el recibo de cada lote antes de liberar los productos guardados en el dispositivo. En el carrito se comprueba la cantidad de líneas y en los favoritos el conjunto de productos. Un resultado histórico no vuelve a agregar un artículo eliminado.
- El aviso muestra el número de artículos y permite reintentar o revisar las opciones guardadas. Quitar de pendientes exige una operación confirmada. Si ya se habían agregado, se vuelve a leer el carrito actual. El inicio de una compra se mantiene bloqueado si falta confirmar la lista.
- Se verificó la recuperación en navegadores locales con respuestas incompletas y cuentas ficticias. Pasaron 291 pruebas de API y 313 en la revisión de acceso (los recuentos comparten casos). Las comprobaciones directas de traspaso se repitieron en Chromium y WebKit, en la tienda y en la versión web de la app. No hubo inicios de sesión reales, cambios de datos ni pagos.


### Regreso a la tarea tras iniciar sesión

- Se recuperan los filtros de las bandejas del panel y los estados de reclamos compatibles con cada pestaña. Los campos de búsqueda y los parámetros duplicados de filtro quedan fuera.
- Recorridos en Chromium y WebKit con sesión local de pruebas. La comprobación pública se limita al acceso anónimo, los enlaces y las redirecciones.


### Carrito después de una interrupción

- El comprador pide comprobar el estado. El servidor confirma una acción previa o impide que termine tarde. El cliente vuelve a leer el carrito y conserva la reserva si falta una respuesta. No se repite la incorporación ni se recalcula un precio.
- El comprobante es histórico. El resumen actual puede tener otra cantidad o ya no incluir esa variante. El contador de la consulta agrupa por entrega y admite varios productos juntos.
- Dos pestañas, cuenta ajena, opción anterior sin identificador de producto, consulta incompleta y regreso desde compra cubiertos con datos locales. Las fichas de los intentos nuevos se vuelven a consultar antes de ofrecer el enlace de regreso.


### Disponibilidad al cargar las tarjetas de la app

- Se separó la espera inicial de una respuesta válida sin existencias. Una conexión interrumpida permite repetir la consulta. Durante la espera se puede abrir la ficha y cambiar el favorito.
- Comparación en inicio, catálogo, favoritos y recomendaciones del carrito. 10 recorridos con retraso o interrupción intencional en Chromium y WebKit, datos simulados.


### Inicio y continuidad del catálogo

- En producción se observó una carga incompleta de Buscar y otra de las categorías de inicio. La repetición superó las 46 pantallas. Se agregó una comprobación explícita de navegación y se reprodujeron interrupciones únicamente con la tienda de prueba.
- Un reintento corto por lectura del catálogo anónimo, con límite por renderizado. La recuperación no se aplica al acceso, cambios, eventos, facturación ni límites de uso. Se conservan solo las fichas con opciones actuales, sin reutilizar precios almacenados.
- Se revisaron en Chromium y WebKit el campo de búsqueda, los favoritos, los avisos, el filtro de disponibilidad y la campaña alternativa. Pasaron 26 recorridos dirigidos, 12 cortes simulados y 40 revisiones de accesibilidad y ancho.


### Continuidad en la tienda instalada

- Portada, listado y ficha muestran el aviso de desconexión en la página. Si se interrumpe la recarga de una ruta admitida, se puede volver a intentar con la misma dirección y los mismos filtros. El documento de recuperación se sirve sin conexión y no guarda precios ni sesiones.
- Los accesos directos de Buscar, Favoritos, Carrito y Mis pedidos se ofrecen donde el dispositivo los admite. No hay compras en segundo plano, caché de datos privados ni intervención en sesiones, cuentas, pedidos individuales o pagos.
- Chromium y WebKit con desconexión real del navegador de pruebas, desde la primera visita, giro de pantalla y regreso a Audio. Capturas 804–811 y 818–820. Las respuestas HTTP con errores y las redirecciones se conservan sin cambios.


### Seguridad de las opiniones de compradores

- Se verificaron en modo lectura las funciones de producción, la política habilitada y qué ocurre con el promedio. No se enviaron denuncias ni bloqueos al servicio real. No se cambiaron funciones ni permisos.
- La web distingue opinión, respuesta, autor y tienda. Se consulta la disponibilidad antes de cada acción. Se conserva en memoria un intento sin confirmar, ligado a una cuenta, destino, texto y clave. Se descarta al cambiar de cuenta y nunca se envía solo.
- La ficha y las preferencias comparten los controles de bloqueo. Al modificar la visibilidad se descarta el contenido anterior. El promedio global se conserva y muestra las fracciones.
- 11 pruebas del contrato, 50 recorridos relacionados en Chromium y WebKit, 48 comprobaciones de accesibilidad y ancho. Se corrigió un fallo de Atrás al abrir Opciones como invitado. Evidencia simulada 849–857 y 859–867.
- La recuperación de red de S16 se confirmó en la web pública con los 20 resultados y el orden original en 4 combinaciones. Evidencia 821–832.


### Estabilidad de precios y fotografías

- Se retuvo la respuesta de referencia y se comparó la posición de cada precio y de los controles de compra. En inicio y Audio se observaron desplazamientos de hasta 108 y 90 píxeles en el conjunto de prueba. La repetición dio cero en ambos. Se separaron después las cargas de tasa, preguntas y opiniones en la ficha y se comprobó su estabilidad en nueve anchos.
- El precio en USD sigue visible sin conversión. La referencia se solicita con el documento activo, sin depender de las imágenes de la página. No hay cambios en la tasa, el precio del producto ni el monto de pago.
- WebKit conservaba el error de una imagen interrumpida incluso al recuperar internet. Solo se usa una dirección alternativa fija para el mismo archivo público del catálogo después de fallar sin conexión. No se añaden claves únicas, credenciales ni datos del comprador.
- Pasaron 12 repeticiones de los recorridos de carga adversa, 320 pruebas de tienda locales, tipos y análisis. Capturas 868–887. Los importes y productos de esa serie son simulados.


### Ofertas estrechas y lector de pantalla

- La compilación con ofertas superó 306 recorridos en ambos navegadores, 40 comprobaciones HTTP, 46 visuales y cuatro de recuperación de red. Al demorar la referencia en el catálogo real, una oferta de Audio movió 16 píxeles los controles a 320, 360 y 390. Se retuvo la publicación.
- En tarjetas con precio anterior se calcula el espacio de la segunda línea con el importe real, sin mostrarlo dos veces. El cambio provisional dejó cero desplazamiento en ocho comparaciones. Se añade cobertura con y sin referencia y con descuento válido o ausente.


### Opiniones y respuestas en la aplicación

- En la ficha y en el perfil de tienda se distinguen el comentario y la respuesta, el autor y la tienda. Una visita anónima puede volver a la variante tras identificarse sin reproducir la acción. No se ofrecen denuncias de opiniones propias. La lista de bloqueos se consulta en Preferencias y privacidad.
- Una denuncia sin acuse conserva el motivo, el texto y el identificador en memoria durante la sesión. Un bloqueo sin acuse conduce a la lista para consultar qué quedó guardado. Cambiar de cuenta, cerrar sesión o navegar fuera cierra la ventana.
- Pasaron los 18 recorridos dirigidos en Chromium y WebKit con datos ficticios, incluidos una interrupción, una segunda pulsación y la recarga del perfil al reconectar. Las ocho opciones caben en 320 × 568, con 29 píxeles de separación antes del botón de regreso. El lector identifica la ventana y la calificación. Escape retrocede un solo paso.
- Se evaluaron 24 estados de la versión web de Expo. Ningún desborde. Quedan diferencias entre nombre leído y contenido visible de enlaces del producto detrás de la ventana. Referencias 919–942. Sin acciones sobre opiniones reales ni publicación en tiendas de apps.


### Pestañas abiertas durante una publicación

- La tienda 18ebf03 está publicada. La primera lectura devolvió 18 respuestas del tamaño anterior y la página demoró el arranque en un navegador. Tras propagarse el cambio pasaron las 40 comprobaciones de contenido, las 46 pantallas, cuatro recuperaciones sin red y las 26 comparaciones de posición, con cero píxeles de desplazamiento. En la aplicación, 99fc8c6 pasó 286 recorridos y las exportaciones aisladas para Android e iOS, sin distribución.
- Se reprodujo la combinación de un documento de la versión anterior con sus archivos pedidos después de cambiar a la nueva. Faltaban hasta seis recursos de tienda y dos de panel. Solo se conservan los JS y CSS públicos y comprobados de un ciclo. No se copian HTML, datos de navegación ni respuestas de usuario. Procedimiento en [continuidad de publicación](../tools/release/README.md).
- Si una carga se interrumpe, el navegador ofrece una recarga manual. Los campos del panel no aceptan datos hasta que esté preparado el acceso. En WebKit una recarga ordinaria conservaba el error de un archivo. Se comprueban los recursos perdidos del mismo origen, sin cookies y solo bajo una acción explícita. Las imágenes o un servicio externo no disparan el aviso.
- Pasaron las seis pruebas de archivos y cuatro del aviso, tres tandas de recuperación en Chromium y WebKit para cada portal, sin reenvío. Las capturas 956–975 reproducen un cambio local entre compilaciones, 976–983 el fallo de WebKit y 992–999 la recuperación final. Las comprobaciones de acceso usan perfiles locales ficticios.


### Selección y enlaces de producto

- Revisadas las 173 rutas del mapa antes del cambio. Se detectaron 35 fichas con variantes y 69 productos con marca en las especificaciones y ausente en los datos para buscadores.
- En las fichas publicadas solo se abrevia un dato si se puede recuperar íntegro y diferenciar cada opción. Conservamos el número de tono y el nombre completo al comprar. No se deducen marcas por el título, el vendedor ni la compatibilidad con otro dispositivo.
- En pruebas locales pasaron 54 verificaciones de contenido y selección y 36 recorridos de compra rápida, carrito y opciones en Chromium y WebKit. El informe de Google se actualiza por separado después del rastreo.


### Acceso y recuperación

- Ensayo con proveedor local y cuentas de prueba. Al perder la conexión se conserva la edición sin programar un envío al reconectar. El registro, la recuperación, el acceso y la verificación requieren una acción nueva. El reenvío usa un plazo real al volver de otra aplicación.
- Comprobados 20 recorridos dirigidos y 12 estados de accesibilidad en Chromium y WebKit. Se valida la parte inferior del botón bajo el aviso. Sin mensajes reales, registros de clientes ni cambios de contraseña.
- El ensayo previo con las ofertas privadas pasó 320 recorridos. También se comprobaron 16 transiciones entre versiones, 26 mediciones sin movimientos de los controles y 4 viajes sin conexión. Se volverá a comprobar la versión conjunta.


### Buscador con respuestas incompletas

- Una sugerencia nula interrumpía toda la página. Ahora se valida la forma de cada dato antes de mostrarlo. Una demora deja disponible la búsqueda completa. Al recuperar la red solo se vuelve a consultar el texto del campo activo.
- Pasaron 68 verificaciones de búsqueda, 24 recorridos dirigidos de sugerencias, acceso e inicio y las cuatro pruebas de recuperación de la cabecera en ambos tamaños y navegadores.
- La comprobación local del acceso con Google simuló ocho estados de respuesta, demora y desconexión. No hubo solicitudes a proveedores externos ni credenciales reales.


### Recuperación de acceso y salida del panel

- Carga interrumpida, error de una pantalla y enlace inexistente con alternativas claras y sin mensajes internos. Los permisos se leen por sesión y se mantienen las comprobaciones del servidor.
- Comprobaciones locales de comprador, vendedor y administrador. En 320 y 1280 px se cubrieron enlaces rotos, recuperación de consultas y el resultado ambiguo del cierre de sesión. Pruebas simuladas sin interrumpir sesiones reales.


### Navegación del panel con conexiones lentas

- Al entrar y cambiar inmediatamente de sección, WebKit interrumpía lecturas iniciadas por enlaces del resumen. Se eliminó la precarga automática de esos accesos. La navegación principal ya seguía esta regla.
- Al abrir la página de ventas se observaron cinco peticiones de navegación anticipadas y tres en administración. Ambas mediciones bajaron a cero en 320 y 1280 px en Chromium y WebKit. Se comprueba abrir el editor, regresar y navegar rápido entre secciones.


### Registro y salida de la app

- Pruebas locales con dirección, contraseña, mensajes y respuestas simuladas. Sin enviar correos. Se mantuvo la verificación directa de un código completo de ocho dígitos y el envío manual de los de seis o siete.
- La reconexión solo actualiza el aviso, sin disparar el envío. Se probó que el botón completo queda visible, con y sin el aviso superior, en 320 × 568. El cambio de cuenta limpia el aviso de salida.
- Se comprobó el regreso a favoritos cargando su lista y el contador antes de volver a abrir un enlace utilizado. No se modificaron permisos ni políticas.


### Lecturas interrumpidas y salida de la cuenta

- La salida del comprador se solicita en el momento. Si se cerró en el dispositivo pero el servidor no confirmó el resto, se avisa en el formulario de acceso. El aviso se restablece al entrar y no persiste en el navegador.
- Para un fallo de lectura de un documento público se envía una señal propia de la solicitud al renderizador. Se conserva el cuerpo de la respuesta con la opción de reintentar, sin una segunda consulta. Las redirecciones, perfiles privados, respuestas parciales de navegación y fichas inexistentes conservan su tratamiento.
- Enlace de reintento nativo para conexiones sin JavaScript. Se prueba que conserva la variante y que la recarga ofrece una salida alternativa si sigue sin respuesta. Se verifica la respuesta pública también en el entorno local que reproduce el servicio de publicación.


### Recuperación publicada y filtros más directos · 27 de diciembre

- Publicada la tienda `3db8075` en la versión `4650e02c-d6c1-4e89-876d-048860507fdf`. Se conservaron los 15 archivos privados, 346 recorridos de compra y acceso, 331 pruebas web, 224 del núcleo, 352 de la API y seis de transición. Comprobadas 40 respuestas y 46 vistas tanto locales como públicas, cuatro regresos de la aplicación instalada y 26 mediciones sin desplazamiento al cargar la tasa en cada entorno.
- En el entorno de prueba del Worker, diez interrupciones controladas devolvieron 503 con un minuto de espera y ocho controles mantuvieron la respuesta original. Se comprobaron aparte 16 cambios de versión y ocho simulaciones de acceso. En la lectura pública se interrumpió una tanda de fichas por tres respuestas temporales seguidas. Tras la espera las tres volvieron a mostrar el producto. Se reanudó la comprobación a menor ritmo.
- Nueva selección de disponibilidad con controles nativos de opción única. Comprobadas 36 interacciones en dos motores y 32 estados de accesibilidad y ancho entre 320 y 1280 px. En 1280 × 768 el final de la acción principal queda a 29 px del borde inferior de la ventana.
