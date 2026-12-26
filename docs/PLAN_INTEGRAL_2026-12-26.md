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
| [`/auth/callback`](../apps/storefront/src/app/auth/callback/page.tsx) | Mantener un destino válido al volver | Inventario de código |
| [`/buscar`](../apps/storefront/src/app/buscar/page.tsx) | Buscar, ordenar y recuperar resultados | Audio y sugerencias en móvil |
| [`/carrito`](../apps/storefront/src/app/carrito/page.tsx) | Cambiar cantidad y ver el total | Inventario de código |
| [`/checkout`](../apps/storefront/src/app/checkout/page.tsx) | Conservar plan, dirección y sesión | Inventario de código |
| [`/contacto`](../apps/storefront/src/app/contacto/page.tsx) | Encontrar ayuda contextual | Inventario de código |
| [`/cuenta`](../apps/storefront/src/app/cuenta/page.tsx) | Entender devoluciones y garantías | Inventario de código |
| [`/devoluciones`](../apps/storefront/src/app/devoluciones/page.tsx) | Elegir acceso y retomar la tarea | Inventario de código |
| [`/direcciones`](../apps/storefront/src/app/direcciones/page.tsx) | Identificar estado de direcciones | Inventario de código |
| [`/eliminar-cuenta`](../apps/storefront/src/app/eliminar-cuenta/page.tsx) | Distinguir consecuencias antes de confirmar | Inventario de código |
| [`/favoritos`](../apps/storefront/src/app/favoritos/page.tsx) | Volver al catálogo y recuperar guardados | Inventario de código |
| [`/notificaciones`](../apps/storefront/src/app/notificaciones/page.tsx) | Leer y abrir avisos | Inventario de código |
| [`/p/[slug]`](../apps/storefront/src/app/p/[slug]/page.tsx) | Comprobar redirección al producto vigente | Inventario de código |
| [`/p/i/[code]`](../apps/storefront/src/app/p/i/[code]/page.tsx) | Seleccionar opción, preguntar y añadir | Monstera en móvil |
| [`/pagar/[id]`](../apps/storefront/src/app/pagar/[id]/page.tsx) | Entender importe y verificación | Inventario de código |
| [`/`](../apps/storefront/src/app/page.tsx) | Alcanzar categorías y productos rápidamente | Vista pública en móvil |
| [`/pedidos/[id]`](../apps/storefront/src/app/pedidos/[id]/page.tsx) | Ver seguimiento y soporte del pedido | Inventario de código |
| [`/pedidos`](../apps/storefront/src/app/pedidos/page.tsx) | Recuperar compras desde el acceso | Inventario de código |
| [`/privacidad`](../apps/storefront/src/app/privacidad/page.tsx) | Leer los datos y el contacto | Inventario de código |
| [`/recuperar`](../apps/storefront/src/app/recuperar/page.tsx) | Restablecer y volver sin perder el origen | Inventario de código |
| [`/registro`](../apps/storefront/src/app/registro/page.tsx) | Entrar o crear cuenta con motivo visible | Inventario de código |
| [`/terminos`](../apps/storefront/src/app/terminos/page.tsx) | Encontrar condiciones y soporte | Inventario de código |
| [`/tienda/[slug]`](../apps/storefront/src/app/tienda/[slug]/page.tsx) | Ver vendedor y catálogo disponible | Inventario de código |

### Panel de administración y vendedor

| Entrada | Qué comprobar | Última evidencia |
| --- | --- | --- |
| [`/admin/auditoria`](../apps/admin/src/app/%28panel%29/admin/auditoria/page.tsx) | Localizar un evento y leer detalles sin recortes | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/categorias`](../apps/admin/src/app/%28panel%29/admin/categorias/page.tsx) | Orden, visibilidad y nombre de categoría | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/configuracion`](../apps/admin/src/app/%28panel%29/admin/configuracion/page.tsx) | Identificar ajustes modificables y restricciones | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/contenido`](../apps/admin/src/app/%28panel%29/admin/contenido/page.tsx) | Editar banners con vista y destino claros | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/cuotas`](../apps/admin/src/app/%28panel%29/admin/cuotas/page.tsx) | Distinguir vencimientos, cobros y estados | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/envios`](../apps/admin/src/app/%28panel%29/admin/envios/page.tsx) | Localizar despachos pendientes y rastreo | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/importar`](../apps/admin/src/app/%28panel%29/admin/importar/page.tsx) | Revisar enlace, origen y borrador antes de importar | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/inventario`](../apps/admin/src/app/%28panel%29/admin/inventario/page.tsx) | Identificar la variante correcta y la disponibilidad | Vista en ambos motores y prueba de conflicto al guardar |
| [`/admin/liquidaciones`](../apps/admin/src/app/%28panel%29/admin/liquidaciones/page.tsx) | Distinguir saldo, liquidación y registro de pago | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/opiniones`](../apps/admin/src/app/%28panel%29/admin/opiniones/page.tsx) | Acceder a preguntas y moderación pendientes | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin`](../apps/admin/src/app/%28panel%29/admin/page.tsx) | Priorizar pendientes y enlazar la vista filtrada | Prioridad de pendientes y acceso directo a tiendas y solicitudes |
| [`/admin/pagos`](../apps/admin/src/app/%28panel%29/admin/pagos/page.tsx) | Identificar métodos, referencia y estado de revisión | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/pedidos`](../apps/admin/src/app/%28panel%29/admin/pedidos/page.tsx) | Encontrar un pedido y abrir su detalle | Entrada en cuatro anchos y retorno con filtros sin términos en URL |
| [`/admin/pedidos/ver`](../apps/admin/src/app/%28panel%29/admin/pedidos/ver/page.tsx) | Regresar al listado conservando el contexto | Pedido con saldo parcial y regreso a la lista |
| [`/admin/productos/editar`](../apps/admin/src/app/%28panel%29/admin/productos/editar/page.tsx) | Verificar variante, imagen, precio y oferta por color | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/productos`](../apps/admin/src/app/%28panel%29/admin/productos/page.tsx) | Localizar por nombre, tienda, referencia y estado | Vista, moderación, teclado y retorno de foco en cuatro anchos |
| [`/admin/reclamos`](../apps/admin/src/app/%28panel%29/admin/reclamos/page.tsx) | Ver la incidencia y el siguiente paso autorizado | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/recomendaciones`](../apps/admin/src/app/%28panel%29/admin/recomendaciones/page.tsx) | Distinguir sugeridos, productos ausentes y orden | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/tarifas`](../apps/admin/src/app/%28panel%29/admin/tarifas/page.tsx) | Leer reglas de envío y unidades sin ambigüedad | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/tasas`](../apps/admin/src/app/%28panel%29/admin/tasas/page.tsx) | Distinguir tasa disponible, fuente y error | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/tiendas`](../apps/admin/src/app/%28panel%29/admin/tiendas/page.tsx) | Identificar tiendas, estado y acciones permitidas | Filtro desde resumen, cancelación sin escritura, cambio rechazado y sin reenvío |
| [`/admin/tiendas/perfil`](../apps/admin/src/app/%28panel%29/admin/tiendas/perfil/page.tsx) | Revisar identidad de la tienda y volver | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/admin/usuarios`](../apps/admin/src/app/%28panel%29/admin/usuarios/page.tsx) | Buscar y distinguir acceso sin exponer datos extra | Entrada desde resumen a solicitudes con el cierre deshabilitado |
| [`/vendedor/balance`](../apps/admin/src/app/%28panel%29/vendedor/balance/page.tsx) | Separar disponible, por liquidar y movimientos | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/vendedor/envios`](../apps/admin/src/app/%28panel%29/vendedor/envios/page.tsx) | Encontrar pedidos que requieren despacho | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/vendedor/opiniones`](../apps/admin/src/app/%28panel%29/vendedor/opiniones/page.tsx) | Contestar consultas pertinentes de la tienda | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/vendedor`](../apps/admin/src/app/%28panel%29/vendedor/page.tsx) | Identificar tienda activa y siguientes tareas | Alerta de inventario y acceso al editor desde el resumen |
| [`/vendedor/pedidos`](../apps/admin/src/app/%28panel%29/vendedor/pedidos/page.tsx) | Conservar pedido, tienda y filtros al volver | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/vendedor/productos/editar`](../apps/admin/src/app/%28panel%29/vendedor/productos/editar/page.tsx) | Volver al listado correcto sin perder el contexto | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/vendedor/productos/nuevo`](../apps/admin/src/app/%28panel%29/vendedor/productos/nuevo/page.tsx) | Validar campos y recuperar un formulario incompleto | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/vendedor/productos`](../apps/admin/src/app/%28panel%29/vendedor/productos/page.tsx) | Cambiar tienda y buscar productos propios | Catálogo en cuatro anchos, búsqueda de sección y pestaña de inventario |
| [`/vendedor/reclamos`](../apps/admin/src/app/%28panel%29/vendedor/reclamos/page.tsx) | Reconocer el caso activo y sus acciones | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/vendedor/tienda`](../apps/admin/src/app/%28panel%29/vendedor/tienda/page.tsx) | Identidad, información pública y edición | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/vendedor/ventas`](../apps/admin/src/app/%28panel%29/vendedor/ventas/page.tsx) | Leer totales y periodos sin recortes | Vista local con datos de prueba en dos motores a 320 y 1280 px |
| [`/login`](../apps/admin/src/app/login/page.tsx) | Entrar, mostrar contraseña y recuperar acceso | Acceso público y prueba local de recuperación y error |
| [`/`](../apps/admin/src/app/page.tsx) | Dirigir al área según sesión y permisos | Redirección de entrada sin sesión y por perfil local |
| [`/sin-acceso`](../apps/admin/src/app/sin-acceso/page.tsx) | Explicar permisos y permitir salir o reintentar | Perfil local de comprador sin roles |

### App y enlaces

| Entrada | Qué comprobar | Última evidencia |
| --- | --- | --- |
| [`/_layout.web`](../apps/mobile/src/app/%28tabs%29/_layout.web.tsx) | Comprobar contenedor web de Expo | Inventario de código |
| [`/account`](../apps/mobile/src/app/%28tabs%29/account.tsx) | Acceder a perfil y compras | Inventario de código |
| [`/cart`](../apps/mobile/src/app/%28tabs%29/cart.tsx) | Actualizar cantidad y comprobar totales | Inventario de código |
| [`/explore`](../apps/mobile/src/app/%28tabs%29/explore.tsx) | Buscar y conservar resultados | Inventario de código |
| [`/`](../apps/mobile/src/app/%28tabs%29/index.tsx) | Explorar categorías y recomendaciones | Inventario de código |
| [`/+native-intent`](../apps/mobile/src/app/+native-intent.tsx) | Resolver enlaces de producto y tienda | Inventario de código |
| [`/addresses/edit`](../apps/mobile/src/app/addresses/edit.tsx) | Editar con validación y cancelación | Inventario de código |
| [`/addresses`](../apps/mobile/src/app/addresses/index.tsx) | Recuperar una dirección y volver | Inventario de código |
| [`/auth-callback`](../apps/mobile/src/app/auth-callback.tsx) | Gestionar regreso y errores de autenticación | Inventario de código |
| [`/catalog`](../apps/mobile/src/app/catalog.tsx) | Navegar categorías y opciones | Inventario de código |
| [`/checkout`](../apps/mobile/src/app/checkout.tsx) | Identificar dirección, resumen y siguiente paso | Inventario de código |
| [`/claim/[fulfillmentId]`](../apps/mobile/src/app/claim/[fulfillmentId].tsx) | Identificar pedido y presentar opciones | Inventario de código |
| [`/diagnostico`](../apps/mobile/src/app/diagnostico.tsx) | Distinguir estado técnico de uso normal | Inventario de código |
| [`/favorites`](../apps/mobile/src/app/favorites.tsx) | Recuperar guardados y estado vacío | Inventario de código |
| [`/forgot-password`](../apps/mobile/src/app/forgot-password.tsx) | Recuperar acceso sin revelar cuentas | Inventario de código |
| [`/my-store`](../apps/mobile/src/app/my-store/index.tsx) | Localizar pendientes de la tienda | Inventario de código |
| [`/my-store/order`](../apps/mobile/src/app/my-store/order.tsx) | Identificar envío y estado | Inventario de código |
| [`/my-store/orders`](../apps/mobile/src/app/my-store/orders.tsx) | Buscar pedidos de la tienda | Inventario de código |
| [`/my-store/product`](../apps/mobile/src/app/my-store/product.tsx) | Editar fotos, variantes y precio | Inventario de código |
| [`/my-store/products`](../apps/mobile/src/app/my-store/products.tsx) | Explorar catálogo propio | Inventario de código |
| [`/my-store/settings`](../apps/mobile/src/app/my-store/settings.tsx) | Ajustar perfil de tienda | Inventario de código |
| [`/notifications`](../apps/mobile/src/app/notifications.tsx) | Leer avisos y estado vacío | Inventario de código |
| [`/orders/[id]`](../apps/mobile/src/app/orders/[id].tsx) | Ver seguimiento, pago y ayuda | Inventario de código |
| [`/orders`](../apps/mobile/src/app/orders/index.tsx) | Encontrar compras por estado | Inventario de código |
| [`/p/[slug]`](../apps/mobile/src/app/p/[slug].tsx) | Conservar compatibilidad del enlace previo | Inventario de código |
| [`/pay/[orderId]`](../apps/mobile/src/app/pay/[orderId].tsx) | Confirmar el estado de verificación | Inventario de código |
| [`/product/[id]`](../apps/mobile/src/app/product/[id].tsx) | Ver imágenes, precio y acción de compra | Inventario de código |
| [`/reset-password`](../apps/mobile/src/app/reset-password.tsx) | Usar controles y guía de contraseña | Inventario de código |
| [`/settings`](../apps/mobile/src/app/settings.tsx) | Distinguir ayuda, preferencias y privacidad | Inventario de código |
| [`/sign-in`](../apps/mobile/src/app/sign-in.tsx) | Entrar y retomar el destino | Inventario de código |
| [`/sign-up`](../apps/mobile/src/app/sign-up.tsx) | Registrarse y volver al acceso | Inventario de código |
| [`/store/[slug]`](../apps/mobile/src/app/store/[slug].tsx) | Reconocer el vendedor y catálogo | Inventario de código |
| [`/tienda/[slug]`](../apps/mobile/src/app/tienda/[slug].tsx) | Comprobar el enlace de tienda en español | Inventario de código |
| [`/verify-email`](../apps/mobile/src/app/verify-email.tsx) | Aclarar código, tiempo y reenvío | Inventario de código |

## Repetir el recorrido aislado del panel

Desde la raíz con las dependencias del monorepo, instalar los motores si hacen falta mediante `pnpm --filter @kora/app-e2e exec playwright install chromium webkit`. Después, ejecutar `node tools/panel/check-local.mjs`. La prueba prepara una compilación estática específica con una API local, inicia servidores en la interfaz de bucle local y comprueba las vistas en Chromium y WebKit. El navegador de pruebas bloquea destinos externos. Las personas, tiendas, importes y pedidos que aparecen en esta prueba son ficticios. No se deben publicar los directorios generados por estas pruebas.

Esta prueba comprueba presentación, navegación y manejo de respuestas de la interfaz. Las autorizaciones de base de datos, integraciones de pago y datos comerciales reales requieren sus propios controles y no se deducen de los resultados visuales.
