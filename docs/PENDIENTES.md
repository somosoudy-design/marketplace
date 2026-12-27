# Pendientes de mayami

## 27 diciembre 2026 · Pausa para reinicio

Retomar desde [el estado vigente](ESTADO_ACTUAL.md). La prioridad es reducir el consumo de CPU al abrir fichas y verificar la vigencia de los datos antes de publicar los filtros. Las notas del 15 de diciembre se conservan como historial.

## 15 diciembre 2026 · Tienda pública en pausa

Al retomar, consultar primero [el último despliegue y la base de ofertas](ESTADO_ACTUAL.md). El Worker publicado integra archivos locales de ofertas que aún deben conciliarse con la rama antes de sustituir el método de publicación. Mantener Workers Free y comprobar espacio de compilación.

- Contrastar con datos nuevos de Search Console la URL canónica de Monstera y el rastreo del mapa ya procesado. Las 173 URL descubiertas no acreditan indexación completa.
- Quedaron sin probar el acceso real con Google, la compra con pago y un iPhone físico. La opción Borgoña de UGREEN sigue necesitando una imagen propia del vendedor.
- No hay una revisión programada. Esperar a que Oliver decida retomar.

## 18 noviembre 2026 · Chequeo opcional en iPhone físico

Verificar una instalación nueva desde Safari en el iPhone de Oliver. La publicación HTTPS muestra nombre y logo oficiales y abre en modo de aplicación en el iPhone 18 Pro simulado. Queda por distinguir el acceso ya guardado en el teléfono del instalado con los recursos vigentes.

## 17 noviembre 2026 · Publicación de ficha y cierre de preguntas/calificaciones

La mejora UI/UX ya está publicada en mayami.app y www.mayami.app: Worker `5385cbd7-94fc-4f08-b777-18e8b1a07a9a`, fuente original `b9e3051`, árbol `99026f4490a6a9ab00aa6824e4b127e002883099`. La rama remota se sincronizó mediante el conector GitHub en `f636646`; árbol idéntico y commits originales conservados en `refs/checkpoints/ui-ux-original-20261117`, sin reescritura remota. La verificación pública aprobó 23 recorridos/comprobaciones y cuatro vistas NEEWER, claro y oscuro.

Cierre: Compartir/Favoritos alineados, calificaciones verificadas y preguntas con respuesta/moderación en la ficha publicados en Worker `94d92e43-2031-46fb-988c-24d930622362` (fuente `cedeaea`). La migración `20261117185142` está aplicada en Marketplace. Cuatro vistas públicas 390/1440, claro/oscuro: botones 44 × 44 px con centros idénticos, secciones y retorno de acceso correctos, sin errores de aplicación. No se cargaron fixtures remotos ni se activaron servicios de pago. Trabajo en curso: ninguno de esta publicación. El siguiente encargo puede abordar los pendientes de APK/panel y la paridad del clon local de pruebas; no son funciones pendientes de esta ficha. [Detalle y pruebas](FICHA_SOCIAL_WEB_2026-11-17.md).

## 17 noviembre 2026 · Entrega UI/UX local

Implementación, integración y pruebas locales cerradas. Falta revisar la candidata entregada y, cuando corresponda publicar, fijar la fuente integrada, validar el binario Android en dispositivo y repetir los recorridos en el destino. Accesibilidad pendiente de lector de pantalla físico, zoom nativo del navegador y contraste de texto sobre fotografías. La matriz y los resultados están en [Adopción UI/UX](ADOPCION_UI_UX_2026-11-17.md).

## 17 noviembre 2026 · Seguimiento de catálogo

Catálogo y orden por precio visible publicados y verificados en el dominio. Para comprobar futuras publicaciones, comparar los filtros, la primera fila y la paginación en `/buscar` y los cargadores en ambos sentidos. Los demás bloques de la auditoría del 16 de noviembre conservan su estado independiente.

## 17 noviembre 2026 · Acceso de compradores

Repetir el ingreso con Google en un Android físico con la APK actualizada. El emulador de Android 16 ya descargó la actualización del rediseño y mostró el ingreso y el registro. El alta, la persistencia, el segundo ingreso, la ausencia de duplicados y el retorno al checkout ya se comprobaron en la web oficial. [Estado y verificaciones](ACCESO_GOOGLE_PUBLICADO_2026-11-17.md).

## UGC bloque2: falta transición y verificación externa · 9 noviembre 2026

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

## Google: código local conectado; falta configuración y prueba reales · 8 de noviembre de 2026

Terminada integración 88461178 sobre da803460, con 97 focales, tipos/lint y cinco grupos reales de Provider/SDK/HTTP loopback. Incluye proveedor móvil y preservación de guest/actor. No falta conectar AuthProvider/UI ni volver a la auditoría general. Gate publicado y fuente normal false; sin nueva APK/OTA.

Pendientes delimitados: verificar cliente OAuth Web existente y custodia, decidir asociación por correo verificado, validar patrón nativo kora con nonce sin wildcard amplio, revisar/aprobar delta de proveedor y retorno, después prueba OAuth real con consentimiento autorizado. No crear credenciales, ampliar allowlist, cambiar linking/Confirm email/RLS ni activar ahora. HTTPS/IDs/Disabled ya fueron leídos por coordinación; no hay bloqueo de Chrome. No tocar cuotas remotas ni limpieza de pedidos. Web futura debe conservar los legales de la fuente publicada actual, no reemplazarlos desde la base Android. [Resultado y mínimo pendiente](GOOGLE_INTEGRADO_LOCAL_2026-11-08.md).

## Cuotas: preflight resuelto; pendiente sólo la activación delimitada · 8 de noviembre de 2026

Ya no falta acceso de navegador ni consulta completa: coordinación ejecutó una vez la lectura oficial a las 12:03 de Venezuela; recibo verificado y 171 comparaciones de metadatos aprobadas con revisión independiente. Migración/helper ausentes, guardas, términos y ACL exactos; cierre observado conservado. No pedir reconexión o credenciales ni repetir el preflight completo.

Siguiente acción, todavía sin ejecutar: preparar y revisar el batch único para 20261107203116/SHA5f929adb…d653 mediante el mecanismo existente del SQL Editor. Guardas atómicas, fuente literal una vez, postaserciones de seguridad/cierre/plan/historial, fila estándar y COMMIT; después reconciliar con lectura focal independiente. No ampliar grants ni rebajar guardas. No usar las definition capturadas como respaldo literal; el cambio se toma del archivo original fijado por SHA.

La excepción de preventa amplía mínimo y flujos, sin permisos API nuevos. Documentado el efecto sobre futuras llamadas al backend y el límite de los 17 ámbitos de cierre observados. La integración local no requiere rehacer UI/matriz; activación, actualización de app y storefront sobre legales actuales siguen etapas separadas. [Resultado y propuesta](PREFLIGHT_CUOTAS_HOSPEDADO_2026-11-08.md).

## Cuotas production: implementación local cerrada; lectura hospedada pendiente · 8 de noviembre de 2026

Integración da803460 sobre bb3de958 terminada, 30/30 focales, tipos y lint aprobados. Los 17 blobs de cuotas y los 9 protegidos coinciden; tres pruebas móviles nuevas también pasan en shared. Evidencia de 299 pruebas anteriores reutilizada. No falta rehacer UI o repetir esa matriz para cerrar este bloque.

Pendiente externo: controlador Chrome agotó el tiempo antes de SQL incluso tras reconexión. La coordinación cerró navegación; no seguir reintentando. Cuando esté disponible, verificar cuenta y Marketplace/mimnotafmfasvwrclxan y ejecutar sólo la consulta PRECHECK_READONLY.sql guardada, una vez. Comparar versiones, MD5/atributos/ACL/RLS/términos con expectativas locales, preservando el cierre. No reaplicar si ya coincide; detenerse ante deriva o estado parcial. La activación exacta, si procede, es una acción posterior delimitada, no autorizada por esta preparación.

No declarar cuotas activas, OTA compatible recibida o app final. No publicar el storefront completo de esta base antigua; su delta web debe reconciliarse con legales publicados. Callbacks de correo y Google siguen fuera del bloque; no crear otro AAB/clave o cambiar planes para avanzar. [Informe y próxima acción exacta](CUOTAS_PRODUCTION_INTEGRADAS_2026-11-08.md).

## Código pendiente después del AAB de validación · 8 de noviembre de 2026

AAB 44d entregado y verificado; no repetir build, clave, cierre o publicación. El runtime b6cc permite OTA compatible, pero el publicador antiguo sólo sirve a APK5; nuevo validador local de fuente listo, 7 tests PASS y smoke real, todavía sin export/publish. Se preservan controles y el fallo legacy preexistente 5/6, sin declarar todo verde.

Siguiente bloque: conectar únicamente callbacks de correo endurecidos en fuente production aislada. Después cuotas de tres pagos desde 1e8938ad y delta de plantillas/logo; Google sigue apagado y sus pruebas no acreditan OAuth real. Firebase/push production requiere configuración propia y AAB final cuando haya cambios nativos. No activar Google, cuotas o Firebase remotos ahora. Pruebas reales de 16 KB / ZIP de APK derivado pendientes; la observación de sesión de la APK de prueba no es requisito de aceptación Google. [Auditoría corta y límites](OTA_PRODUCCION_LOCAL_2026-11-08.md).

## Primer AAB · compilando; no duplicar operación · 8 de noviembre de 2026

Clave exclusiva creada y preview intacto. Único build 44d230e2-fd34-4772-bf72-55c79f4ea69e en curso, fuente bb3de958 y app.mayami.marketplace/production/STORE confirmados. Falta terminar, descargar y validar el binario; firma pública, SDK y 16 KB todavía no aprobados. Seguir sólo ese UUID, sin nuevos builds o claves. Free se conserva; no Play/submit/OTA. [Seguimiento](PRIMER_AAB_MAYAMI_2026-11-08.md).

## Primer AAB · autorizado con límite $0, pendiente de ejecución · 8 de noviembre de 2026

Package app.mayami.marketplace y clave exclusiva de producción autorizados; ya no falta aprobación genérica de esta acción. Preflight oficial confirma proyecto exacto, Free y 14 builds Android disponibles. Fuente bb3de958 aislada. Ejecutar una vez por EAS oficial y registrar ID/huella/estado; si hay incertidumbre, reconciliar antes de repetir. Firebase production no configurado, sin nuevas claves. Verificar AAB final sin declarar pruebas nativas o 16 KB por inferencia. Publicación y App Signing de Play fuera del alcance. [Seguimiento](PRIMER_AAB_MAYAMI_2026-11-08.md).

## Android/AAB · fuente lista localmente; decidir identidad y clave de carga · 8 de noviembre de 2026

bb3de958 sobre 59e88a07 conserva el preview publicado y añade los enlaces legales nativos y la configuración AAB de producción, sin Google o cuotas. Pasaron tres pruebas Node, cinco Vitest, tipos, lint y revisión independiente. Preview y fingerprint local intactos. No volver a preparar los enlaces, publicar la web o cerrar la cuenta. El package propuesto app.mayami.marketplace no está confirmado.

Bloqueo confirmado por lectura directa de la coordinación en la cuenta personal MAYAMI de Play: identidad en revisión, Android físico obligatorio y teléfono pendiente tras la identidad. «Crear app» está deshabilitado; no se muestran package o certificados en esa cuenta. Primero completar esas verificaciones. EAS sólo devolvió preview; no inferir ausencia de producción en otras cuentas. Después, confirmar package y clave de carga: reutilizar la existente exacta si corresponde, o autorizar una nueva exclusiva de producción en Expo EAS, organización marketplacebrand, proyecto marketplace, bajo custodia cifrada y sin tocar preview. Falta autorización específica de ese recurso y del primer AAB. No hubo build, firma, submit, nuevas credenciales o cargos. [Entrega y alcance de confirmación](propuestas/android-production/SOURCE_PREPARADA_2026-11-08.md).

## Privacidad pública · publicada; gestión externa por acreditar · 8 de noviembre de 2026

Eliminación/privacidad/contacto200SSR en producción, navegación sinlogin verificada y Worker3fa586f2/BUILD_ID gXzoqz9BVz7a2MPxDrfwZ. Artefacto exacto db417 publicado una vez, sin rebuild o HEAD compartido. Ya no falta publicación de este bloque: no repetirla.

Pendiente operativo: recepción y atención manual real de soporte@mayami.app; mailto/DNS/regla histórica no acreditan entrega. Sin correo de prueba ni automatizaciones nuevas en esta tanda. Google Play, JWT anterior y ejecutor90d no se declaran verificados. Android/Google/cuotas/editor siguen fuera de alcance. [Resultado y límites](PRIVACIDAD_PUBLICA_PUBLICADA_2026-11-08.md).

## Privacidad pública · sólo publicación y canal externo pendientes · 8 de noviembre de 2026

Candidato db41707 aislado sobre9916 listo localmente: /eliminar-cuentaSSR, enlaces y copy sin prometer90d automáticos; pruebas focales, build/gates, paquete portable y revisión independiente aprobados. /eliminar-cuenta público sigue404. Antes de publicación posterior: confirmar recepción/gestión manual real de soporte@mayami.app; DNS actual+regla histórica no acreditan entrega. No mail de prueba/credenciales nuevas en esta tanda. Autorizar y consumir artefacto exacto, nunca HEAD compartido. No Play listo; sin Cron o nuevo cierre. [Entrega y pasos](PRIVACIDAD_PUBLICA_CANDIDATO_2026-11-08.md).

## Prueba de cierre · completada en servidor; observación APK pendiente · 8 de noviembre de 2026

Una cuenta de prueba cotejada, un intento, request/job completados y Auth/sesiones/datos diarios/perfil/Storage verificados por lectura filtrada. No repetir el cierre. Falta la observación del acceso anterior desde la APK de Oliver; no se acredita un JWT real probado. La caducidad90d es elegibilidad del recibo, sin ejecutor automático; logs/backups externos permanecen fuera de esta prueba. [Recibos y alcance](CIERRE_CUENTA_PRUEBA_2026-11-08.md).

## Android/AAB · identidad pendiente; propuesta validada sin activar · 8 de noviembre de 2026

Confirmar el applicationId de producción antes de la primera publicación; propuesta `app.mayami.marketplace`, no reservada ni adoptada. Plantillas desconectadas y4 pruebas/tipos/esquema aprobados; no modificar eas.json/app.config/brand del preview porque participan en su fingerprint. Próximo paso sólo en copia Android limpia y tras autorización de firma/build. Pendientes reales: AAB firmado, API36+, soporte16KB del binario y sus bibliotecas, App Links/certificado y estado actual de Console. No se crea keystore ni se compila/publica en esta tanda. [Preparación y comando exacto](propuestas/android-production/README.md).

## Retención de cuenta · segunda migración instalada; operación pendiente · 7 de noviembre de 2026

Dos migraciones confirmadas, no repetir. Segunda20261107221337:17funciones/ACL,3RLS,5reemplazos,2índices ytriggerAuth;67controlesprevios/historia conservados yjobs0. Trigger futuro instalado; ejecutor no invocado/programado. Worker, cierres, retención periódica ypublicación fuera de esta autorización; próxima etapa separada. No Playready ni eliminación completa operativa. [Evidencia y límites](ACTIVACION_RETENCION_CUENTA_2026-11-07.md).

## Seguridad de cuenta · primera migración aplicada; siguiente etapa pendiente · 7 de noviembre de 2026

20261107213544 confirmada en MIM por lectura independiente:67policies/67triggers+completion,23DEFINER/require_user, ownersACL/policies/historial conservados, jobs0. No repetir. Segunda migración, worker, configurarhook, Cron/retención/cierres y publicación no activados ni incluidos en esta autorización. Próximo alcance separado; frontendda9085c sigue candidato. [Recibo e integridad](ACTIVACION_SEGURIDAD_CUENTA_2026-11-07.md).

## Privacidad y panel · preparación local terminada; activación pendiente · 7 de noviembre de 2026

Resueltos el texto candidato y el pin del artefacto aislado sin modificar CI/request.28Node/5enlaces, tipos/lint panel, build snapshot offline y hashes verificados;245archivos desde da9085c00f884f487a2ae4d35aed71a220d553a0. No publicar copy antes de backend881+guardas/worker+ejecutor activados y observados. Logs/backups externos mantienen plazo físico individual desconocido. Siguiente bloque: activación coordinada desde fuentes limpias, preservando hook/permisos y trabajo paralelo; no publicar HEAD combinado. No hay activación ni cargos en esta tanda. [Entrega local y comando de verificación](PRIVACIDAD_PANEL_CANDIDATO_2026-11-07.md).

## Preflight remoto de retención · sólo lectura completada · 7 de noviembre de 2026

Sesión UI legítima somosoudy@gmail.com → Marketplace/MIM/Free verificada. Preflight y complemento BEGINREADONLY/SELECT/COMMIT: dos MD5 iniciales coinciden, callerpostgres con SELECT/UPDATE/DELETE/TRIGGER auditoría, columnas/dependencias presentes, Authowner normal no superusuario. pg_cron ya instalado; módulo/ejecutor y dos versiones aún no activados,0jobs visibles para sus funciones. No DDL/DML, grants, cambios de Auth/plan/Cron, fixtures, credenciales extraídas, soporte o publicación.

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

## Google y correo · preparación probada; acceso remoto pendiente

Cuenta esperada confirmada por Oliver y navegador con login iniciado; falta capacidad Browser en este chat para verificar identidad/MIM sin usar CLI erróneo. No tokens nuevos ni retries de config por otra vía. Publicar/verificar PNG original y sólo después instalar dos HTML aprobados mediante delta revisado; Google sigueoff y su integración pendiente. Auditoría de recibos sin evidencia de mutación fuera de MIM. La implementación local de cuotas se conserva aparte y se detalla arriba; su activación/publicación permanece pendiente.

## Tanda visual publicada · dos correcciones y un límite ·7nov2026

Dos ajustes publicados: superficie de fotos en oscuro y nombre Odontología completo; diseño, imágenes y funciones conservados. Tecnología conserva su original, sin recorte adicional de UI. Worker d8756e3b/100%, BUILD_ID ZFY1G0Dw-qyRFOIV0IH7N; Preview4/4 y público4/4 (20fotos en4contextos),13assetsSHA/WWW301 verificados.147originales/9gates intactos;116core/139unitarias/30Node, tipos/lint y QA local final aprobados. ÚnicaOTA01a1b758-773b-7a0f-82c5-a96d2bc2fb81 recibida por mismaAPK; CI42403068492 SUCCESS,14XML/40PNG. Cobertura visualcaption2/4:1.6legible ambos temas;1.0noencuadrado (0swipes), no se declara aprobado. Normal sí probado local/web. Bloque cerrado con estos límites, sin rerun ni nuevo ciclo. Free, sin mutaciones de negocio/Chrome compartido. [Resultado y evidencia](CATALOGO_AJUSTES_VISUALES_2026-11-07.md).


## Modo invitado publicado y verificado ·7nov2026

Nueva tanda autorizada por Oliver: agregar/quitar/consultar carrito y favoritos sin registro, persistir selección y combinarla de forma segura con cuenta tras identificación, sin duplicados ni cruces entre cuentas. Identificación sólo al proceder con compra; precios/stock/totales siguen en servidor. Reutilizar guest-cart móvil, contratos idempotentes y controles existentes. Sin rediseño, microajustes anteriores, OAuth, cuotas, dominio del panel, credenciales nuevas ni servicios de pago. Pruebas y cuentas sólo locales/aisladas. [Plan y estado](MODO_INVITADO_2026-11-07.md).

Web y Android publicados una vez: Worker8a9d859c/100%, BUILD_ID NqXBAA8hrtUae7IjMrgxw; OTA01a1b729-93e7-7854-8e9a-722261609de2/grupo10bb1190, mismo APK/runtime. Backend20261107171748 activado/verificado, ocho defs/permisos/contadores intactos.116 core/139 móvil-web/12 SQL/5 API/13 UI principales/2 smoke offline, tipos/lint y30 Node/marca pasan; revisión independiente de ambos temas.4Worker y4focos funcionales públicos correctos; strict1/4 por beaconGET bloqueado al final, originales conservados. HTML200/13assetsSHA/www301 verificados. CI42398760657 SUCCESS: UUID exacto recibido por mismaAPK,10XML aprobados/36PNG, claro-oscuro yfuentes1.0/1.3/1.6. Bloque cerrado; no repetir publicación ni pruebas sin incidencia nueva. Free conservado; sin fixtures/compras/pagos remotos. No recepción física observada.

## Preventa y galería por color · cerradas y confirmadas por Oliver ·7nov2026

Oliver confirma que Preventa y fotos por color funcionan. Web644930a4/100%, fuente1425db8, BUILD_ID KsyknrLpMjpR67ufZz3yq; OTA01a1b6de-cb54-7f8a-a80b-778c6b1ec2ce/grupo360d104a/runtimeb691ec y mismo APK.12asociaciones verificadas, datos comerciales preservados.104core/96unitarias/30Node-marca/20UI,4Worker y4SSR locales,4recorridos+4SSR públicos correctos; DNS del beacon opcional conservado aparte. Recibo Android exacto confirmado; comprobación42393131475 terminó5/6: selecciónNegro clara/oscura correcta, fuentes claro1.3/1.6 y oscuro1.3 correctas; oscuro1.6 bloqueado por ANR PixelLauncher, sin más ciclos. No recepción física observada. [Cierre y límites](PREVENTA_GALERIA_COLOR_2026-11-07.md).

Para otra tanda, sin implementar ahora: círculos de color demasiado grandes, texto redundante y ajuste del botón. No mezclar con modo invitado. No repetir publicación ni comprobaciones del bloque cerrado.

## Tres correcciones cerradas · 7nov2026

Banner app, banners web y texto del comprador publicados desde0df5410; web8496d8a0/100% y OTA01a1b669. Local y web pública aprobadas, UUID Android exacto recibido y capturas revisadas. CIANGLE5/6: oscuro1.6 bloqueado por PixelLauncher incluso con retry; no recepción física comprobada. El coordinador confirmó42387846456 completo6/6, incluido oscuro160% y UUID exacto; recibo conservado. No reabrir esta tanda ni otros pendientes por iniciativa propia. El siguiente grupo acotado ya está registrado arriba. [Cierre](AJUSTES_BANNERS_2026-11-07.md).

## Cierre de actualización ·7nov2026

Backend compatible ya activado, sin bloque de pagos/D3. OTAAndroid publicada y recibida en emulador por42377231450Success: UUID01a1b635-a400-7536-bdcf-713c36832e47, grupo98888125-2dc8-429d-b40e-2cbe8ac2b1dc.12capturas y4recorridos claro/oscuro aprobados; cierre técnico completado. La recepción en el teléfono del propietario sigue sin observación física y no requiere republicar. No republicar idéntico si sólo falla la comprobación posterior. No hace faltaAPK nuevo: runtimeb691ec… compatible comprobado. [Detalle](ACTUALIZACION_APP_2026-11-07.md).

## Operación de tiendas y eliminación segura · 6nov

Tiendas cerradas: aplicación única, API anónima/home_feed y29huellas/auditoría aprobados; no repetir. Dos nuevas sinmiembros: asignar responsables sólo al identificar cuentas reales. RPC/panel preparado y aprobado para eliminar suspendidos individualmente sin pedidos/carritos/reseñas;16DB+2UI localpasan. Función/migración activada y verificada sin borrado real; no reaplicar. Panel publicado42306772895/source0eb9047 y recibido42307651197 Success (22/22); ruta /admin/productos → Suspendidos operativa.52core+50admin+16DB+2UI finales pasan. Bloque cerrado, sin productos reales borrados. No otro deploy ni migración. [Detalle](ELIMINACION_PRODUCTOS_SUSPENDIDOS_2026-11-06.md). [Alcance y coordinación con Mac](OPERACION_TIENDAS_2026-11-06.md). No tocar diseño ni republicar Android.

## Android Mayami · primera etapa publicada

OTA Android final `01a1b2b6-b081-737c-a5d0-323778626f9e`, runtime `b691ec2b...`, canal preview, CI 42294811024. CI 42295303905 verificó recepción del UUID exacto en emulador Android 15; M verificada en Android claro/oscuro; Samsung físico no observado. Oliver considera insuficiente la renovación y pide referencias visuales móviles inspiradas en Amazon antes de seguir. Plan y alcance en `REDISENO_APK_2026-11-06.md`. Oliver confirmó como reales las tarifas y transportistas actuales aun con marca histórica `is_demo`; no cambiar sus importes ni reactivar productos suspendidos.

## En curso: renovación web comercial

Primera etapa publicada versión `1eea5edb` y CI 42276448900 aprobado. El catálogo público entrega 3 productos y Inicio muestra un destacado: Oliver confirmó que suspendió los demás para empezar a subir productos reales. Conservar ese estado y revisar Inicio cuando haya nuevas altas. Mantener Workers Free y consultar antes de cualquier servicio con cargos. Checkout y cuenta conservan experiencia anterior salvo cabecera compartida. Ver ESTADO_ACTUAL.md.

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

## Prioridad de marca · APK comprobado, instalación física pendiente · 5nov

- Escala112/96 de app y equivalentes web/panel revisados; avatar sin nombre corregido. [Evidencia](ESCALA_MAYAMI_2026-11-05.md). OTA `01a1acb7-7d5d-7e21-8bd2-fa20a9da8c6b` publicada por42072938991, guardAPK5 aprobado. Observación42073374420: última compatible/limpia/sin rollback. Samsung no observado; no republicar fuente2b2c1a4.
- **K del arranque:** M original integrada en APK autorizado `df55b9b8`, fuente fc8368f, versionCode5, runtime `b691ec2b61ee413fb1d6e7671a1a84446b4cd4f6`. Build42075794184 y validación real/emulador42089387629 Success. Conservar el APK existente, no compilar otro ni repetir los fallos ya corregidos del parser. Evidencia original `ci/capturas/ultima/native-42092018315-1`; revisión visual/instalación en [informe](APK_MAYAMI_2026-11-05.md). Instalación física encima de la app anterior aún no comprobada. Reinstalar el mismo APK conservó preferencias; no equivale a migración real desde APK5. No usar una OTA para sustituir recursos nativos ni forzar runtime antiguo.
- Las medidas144 universales de la primera integración fueron rechazadas por el propietario. Reglas actuales en DISENO/config/brand-presentation; la guía original se conserva como fuente, no como tamaño obligatorio en toda cabecera.

## Marca y coherencia universal · 5 de noviembre de 2026

- Implementado y revisado: mayami compartido en app/web/panel, enlaces separados de dominio activo, contraste de controles, iconos de Cuenta y editor responsive. [Informe y 16 capturas comparables](MARCA_MAYAMI_2026-11-05.md). Auditor APROBADO tras corregir truncamiento y objetivos táctiles; no repetir el bloque.
- Logo original Work recuperado de Drive y verificado: 65 entradas, CRC correcto, maestros originales preservados. Implementación `705da3d`, builds web/panel y export web/Android aprobados. Auditor APROBADO después de corregir cabecera checkout320;14 escenarios independientes y2 regresiones portátiles pasan. No volver a pedir ZIP ni diagnosticar Library/Drive; detalle en [LOGOTIPO_MAYAMI_V3.md](LOGOTIPO_MAYAMI_V3.md).
- mayami.app elegido, aún sin hosting/HTTPS/rutas verificados. Identidad de instalación APK 5 preservada. No cambiar identificadores nativos por una OTA.
- Android preview publicado con logo original: `01a1ac97-6b93-78c5-b24c-e9a64731b476`, fuente478246b, CI42066926888, guard exacto APK5 aprobado. Observación42067593386 confirma última compatible, fuente limpia y sin rollback; creada5nov16:42:47UTC. Recepción Samsung no observada. Web/panel en build local, su hosting no se resuelve mediante OTA móvil; no republicar la misma fuente.

## Interacción y compra compacta ·4nov2026

- Implementados y aprobados: favoritos confiables/interactivos, carrito compacto, cuadro único de productos en revisión y carga sin saltos. 44 casos app,42 web,66 unitarias; [informe y evidencia](INTERACCION_COMPRA_2026-11-04.md). OTA `01a1a7e1-45e8-7ef4-b236-499cb75abb3b` publicada por CI41889930469, fuente4df6e21, preview compatible APK5. Observación41890346761 confirma última compatible/limpia/sin rollback; recepción física sigue pendiente. No republicar ni afirmar hosting público del storefront.
- **CUP-01:** cupón comercial solicitado por Oliver. No hay API/RPC/DTO de canje; `orders.discount_usd` por sí solo no constituye soporte. Antes del bloque de backend definir quién financia el descuento, tiendas/productos elegibles, importe/porcentaje/tope, mínimo, vigencia/usos y efecto sobre cuotas/reembolsos. Preparar y probar localmente con aislamiento/concurrencia antes de cualquier activación remota; no simular aplicación ni tocar importes en cliente.
- La referencia X `https://x.com/desdivj/status/2117922523082076329` no fue accesible por la política de red. Las decisiones actuales se basan en los cinco criterios escritos y la app real; no se afirma análisis del video.

## Calidad integral ·31oct2026

Compra web rediseñada y revisada, notificaciones web/app, aislamiento de comprador administrador, recuperación de tiendas y revisión segura del panel implementados.39 UI web/11 panel/4 app exportada,116 unitarias,25 SQL+8 adaptadores y revisión visual independiente aprobados. [Decisiones, comparativas y límites](CALIDAD_INTEGRAL_2026-10-31.md). Sin SQL ni datos remotos modificados.

1. **Panel:** leer logs de CI41205620181/intento2 y corregir publicación EAS Hosting; build/gates pasan, deploy falla y alias no validado. Oliver ya aplicó revisión9 del entorno al resolver el logo; consultar los logs con los permisos actuales antes de repetir despliegue. No atribuir el acceso al ZIP a la resolución del hosting. **Android ya publicado** por CI41205629069: ID `01a19226-40aa-7ce4-bd4c-0bdd0931385f`; observación41205938369 confirma última compatible con APK5, limpia y sin rollback. No republicar. Recepción Samsung/push físico aún sin comprobar; no confundir aceptación del proveedor con entrega al teléfono.
2. Seguridad runtime: sustituir decodificación vulnerable de enlaces mediante solución compatible con query-string/Metro/Hermes, con pruebas y guard APK5. Override directo0.5.1 rechazado por cambio ESM. Audit residual25:2críticos en runner de tests,8altos/11moderados/4bajos; después migración Vitest/Zod por bloques. No afirmar cero vulnerabilidades.
3. Notificaciones: desvinculación segura al cerrar sesión sin conexión y navegación de avisos vendedor hacia la tienda correcta. Mantener inbox por propietario y no marcar avisos no cargados.
4. Web compradora: alojamiento Next HTTPS protegido y revisión real del propietario; todavía sin proveedor/URL pública. No publicar el storefront mediante el workflow del panel.
5. Operación BCV: calendario bancario2027 con fuente comprobable antes del último día bancario2026. Si falta tasa válida, bloquear VES; no usar tasas futuras/vencidas ni modificar reglas como arreglo visual.
6. Administración móvil: priorizar colas por rol y acciones frecuentes de Mi tienda reutilizando RPC reales; la consola administrativa completa sigue en el panel web. Inventario de lanzamiento, catálogo/derechos y contenidos legales en PUBLICACION.md.

## WEB-COMPRADOR · compra operativa, 30oct2026

Base y recorrido principal implementados: Inicio/Buscar/ficha, cuenta, favoritos/carrito, direcciones, checkout4fases, pago/cotización/comprobante/recuperación y pedidos/seguimiento/cancelación permitida, registro y recuperación porOTP.27UI producción local,52core+11helper, tipos/lint/build y revisión independiente2rondas aprobados. [Detalle/evidencia](WEB_COMPRA_COMPLETA.md). Sin hosting ni OTA, datos remotos, SQL o finanzas modificados.

**Siguiente exacto:** alojamiento Next de evaluación con HTTPS y control de acceso, dominio/configuración correspondiente y revisión de Oliver en navegador real. No hay URL pública configurada en este entorno: no inventarla ni usar despliegue del panel para el storefront. Proveedores automáticos necesitan retorno web configurado antes de habilitarse; no activar ni realizar pagos reales. Registro/recuperación por código funcionan sin modificar templates existentes. Opiniones/reclamos/paridad de herramientas avanzadas quedan como ampliaciones posteriores, sin afirmar app/web totalmente equivalentes.

**Cerrado el31oct:** direcciones y pedidos móviles ahora filtran explícitamente por comprador y separan caché por sesión. Probado en app exportada con administrador/cuentaA/cuentaB/sesión cerrada; recepción física pendiente.

**Cerrado el31oct:** panel actualizado a Next/eslint16.4.1 y undici7.30.1; pruebas y build aprobados. Publicación y dependencias residuales se siguen en el bloque superior.

## Compra · 29oct2026

- Reporte de blanco al finalizar en Samsung: se corrigió la pérdida de continuidad por respuesta perdida y la navegación con resultado incompleto. 42 UI finales/11 unitarias/52 core, tipos/lint/Hermes y auditoría independiente aprobados; OTA preview EAS40999854509 publicada con guard APK5; ID `01a18af2-bd5c-7ec1-9e59-9b458a7e11f0`. Observación EAS41000103125 confirma última compatible; validación Samsung pendiente. [Detalle](CORRECCION_CONFIRMACION_COMPRA_2026-10-29.md). No afirmar reproducción literal o recepción nativa.

## Referencias visuales · 28oct2026

- Tres puntos implementados y auditados para web/backend local: Inicio/catálogo, métodos de pago y revisión con totales. [Capturas y detalle](REDISENO_REFERENCIAS_2026-10-28.md). Compra completa local aprobada al repetir el caso con dato demo. Publicado EAS40697681395 con guard APK5, ID `01a182ba-0cf5-7d7b-97a0-5cd6475af0b4`; observación EAS40698064910 confirmó última compatible; recepción Samsung pendiente.

## Imágenes: prioridad indicada por Oliver · 28oct2026

- Seis imágenes oficiales referenciales publicadas por EAS40636637928, Android preview/APK5, ID `01a180ee-7cf3-7989-9fbe-56dd90bfbf97`; observación 40636914658 confirma última compatible, pero recepción Samsung pendiente. Segundo lote publicado EAS40646525648 con guard APK5: nueve imágenes para cuatro muestras de maquillaje, ID `01a1814a-4bcb-707e-a813-4169bf2732d0`; EAS40646836620 confirma última compatible y sin rollback. Recepción Samsung pendiente. [Fuentes y límites](CATALOGO_OFICIAL_PREVIEW_2026-10-28.md). **Quedan tres muestras** sin referencia adecuada: hub UGREEN plata, cargador de auto UGREEN negro y polvo compacto translúcido SHEGLAM. SKU y licencias de terceros no verificados; no afirmar catálogo completo.
- La tarjeta de recientes se recompuso en una fila con precio junto al nombre; publicada junto con el lote de imágenes en EAS40636637928.

## Catálogo y pulido · 28oct2026

- Estado de imagen ausente/fallida: código, 21 UI y auditoría web aprobados. EAS40631857067 publicó en Android preview con guard APK5; ID `01a180bf-931c-7024-913b-156815835dd4`. No afirmar recepción Android sin prueba.
- Tarjetas compactas y foco web: implementación integrada y auditada con importes largos, 44 px y conteo inicial de impresiones; 27 UI y una unitaria. Publicadas en Android preview mediante EAS40633532412, ID `01a180d0-0eab-77b7-a60f-0deecff5e81c`; observación EAS40633808451 confirma última compatible y sin rollback; recepción en Samsung pendiente. El anaquel todavía no mide impresiones de tarjetas reveladas después de deslizar horizontalmente.
- Oliver autorizó usar las imágenes necesarias; esto no acredita SKU/tono ni licencia de terceros. Cuatro candidatos UGREEN y siete SHEGLAM siguen sin correspondencia exacta/derechos demostrados; no se agregaron imágenes. [Candidatas](catalogo-exhibicion/CANDIDATAS_2026-10-28.json), [informe](PULIDO_CATALOGO_2026-10-28.md).

## Pulido visual · 27oct2026

- Panel publicado y comprobado por CI40436798559. Android preview publicado por CI40436883342 con runtime APK5 e ID `01a17b21-55f2-7ebe-83b4-ff980e1d06fb`; queda comprobar recepción en el Samsung, sin atribuir recepción física/emulador sin evidencia. Ver [informe](PULIDO_VISUAL_2026-10-27.md) y el primer bloque de ESTADO_ACTUAL.
- Catálogo en fuente ampliada: a320 con escala CSS1,6 modelos parecidos, disponibilidad, contador y texto de pestaña aún se recortan. Dos propuestas se rechazaron: una reducía precio hasta12,49px; otra no distinguía «6 en 1» y perdía la posición al cambiar columnas. [Experimento y próxima acción](experimentos/fuente-ampliada-2026-10-27/LEEME.md). Nuevo ensayo 28oct: contador y «Por encargo» caben; un reintento acotado retiene producto 14 al cambiar 320→720 en una prueba web. Nombres/precios extensos siguen sin garantía y falta Android: no integrar. [Evidencia y siguiente acción](experimentos/fuente-ampliada-2026-10-28/LEEME.md).
- CAT-EXH-01 sigue pendiente para13productos/18variantes; no se integraron imágenes nuevas en esta intervención.

## Prioridad activa ·26oct2026

- Panel cerrado:1480274 publicado y recibido; verificación estricta40414613732 Success,22/22 y seguridad. No repetir recepción/diagnóstico cerrado. Ver ESTADO_ACTUAL, no autopublicar checkpoints.
- Móvil publicado40413225725/8233df7 y guardAPK5 Success; auditorAPROBADO. Recepción19/20 bloqueada: APK5expiró24oct, enlace refrescado→404 en40416237632. No repetir descarga ni diagnóstico; necesita copia existente del mismoAPK5 de otroalmacén, no generarotro. OTAAndroid01a17a59-84da-79e1-a24e-ae78498e7c1c observada enEAS. No republicarJSigual. Oliver autoriza publicación progresiva, no pedir permiso rutinario.
- CAT-EXH-01:13productos/18variantes requieren fotografías exactas/autorizadas;0nuevas en esta ronda.30renovados=25generaciones+5CC, no catálogo44real. Mantener línea profesional y no descargar de comentarios ni sustituir por parecido.
- Directriz comercial: sin Demo/banners técnicos en compra privada; diagnóstico/atribución accesibles y controles/metadata intactos. No reintroducir ruido visual por instrucciones históricas.




## Bloque cerrado · checkout progresivo (24oct2026)

- Dirección → Entregas (una por vez) → Plan → Revisión implementado y publicado en Android preview/APK5. OTA `01a16be3-4827-77bc-bcf4-0f28d5895325`, EAS40057075911 Success/fuente0ca7699. Recepción40057284410 Success,17/18 claro/oscuro normal/OS1,6,4/4 sin reintentos. Sin APK nuevo u operaciones remotas.
-40UI locales,44PNG/hash44/44 y16JPG nativos/hash16/16, tipos/lint/web/Hermes y revisión independiente aprobados. No repetir pruebas, auditoría o publicación cerradas sin nueva incidencia/cambio material.
- Pendiente sólo comprobación física autenticada en Samsung: código anterior, dos tiendas → dirección → cada entrega → plan → revisión; cambiar dirección y volver. Detenerse antes de confirmar evita crear un pedido remoto. Informe y pasos exactos: `CHECKOUT_PROGRESIVO_2026-10-24.md`, `ESTADO_ACTUAL.md`.
- Las13fotos de marca siguen pendientes de material autorizado; no declararlas completas ni reinvestigar lo cerrado. Seguimiento UX acotado para un futuro bloque: verificar contador del carrito con dos referencias de la misma tienda; checkout ya no usa `line_count` como cantidad de productos. No se modifica ese contador en esta entrega.


## Prioridad activa — completar el material del catálogo

**Lote adicional cerrado y recibido en emulador:** cinco referencias / seis ediciones de estudio CC. EAS40051620927 Success, fuente7f4c556; OTA **`01a16b9c-4322-7c4a-851a-3cfd0e4c93aa`**, Android preview/APK5. Android40051872738/sourcecb647bf: cuatro recorridos sin reintentos, ambos temas y fuente OS normal/1,6. Auditor independiente nativo APROBADO tras40JPG y40pares de hashes. [Informe y evidencia](catalogo-exhibicion/ESTUDIO_CC_2026-10-24.md).

**Cobertura actual:** 30 de 44 productos renovados, 38 imágenes nuevas activas (25/32 originales generadas +5/6 derivados CC). DJI conserva sus imágenes existentes. No afirmar44/44 ni fotografías oficiales: las nuevas ediciones están declaradas y atribuidas.

**Pendientes reales: 13 muestras, seis UGREEN y siete SHEGLAM.** Faltan identidad/SKU/tonos y material con uso acreditado según [el paquete concreto](catalogo-exhibicion/RECURSOS_PENDIENTES_2026-10-24.md). Reutilizar sus fuentes y decisiones; no repetir inventario, diagnóstico de Supabase, descargas o consultas de términos ya cerradas. No sustituir por modelos parecidos ni inventar permisos para llenar la interfaz. La autorización de publicar avances ya existe; falta material, no otra confirmación rutinaria.

**Código/pruebas/publicación cerrados:** código funcional69dcac5 incluido íntegramente en7f4c556; ocho unitarias, seis UI finales, tipos/lint/web/Hermes aprobados.60PNG web comparables/validaciones y40JPG nativos conservados con hashes. Todos los38recursos comprobados por bytes en export Android. No repetir pruebas, capturas ni publicar idéntico código. No Samsung físico, TalkBack o checkout autenticado nuevos.

**UX secundario:** StoreChip tiene recorte previo de «Aún sin opiniones» con fuente OS1,6 (`StoreCard.tsx:82`, altura18); después, claridad de precio unitario/importe de línea en carrito con varias unidades. Mantener esas tareas registradas sin desplazar la prioridad de imágenes ni tocar cálculos/backend.

Los apartados inferiores conservan contexto anterior; donde mencionen entregas o próximas acciones ya superadas, prevalece este estado.


> Por prioridad. Lo actualiza el agente que cambia una prioridad, termina una tarea o encuentra un bloqueo. Lo
> que se está haciendo ahora mismo va en `docs/ESTADO_ACTUAL.md` («Trabajo en curso»).
>
> Estados: **Lista** (se puede empezar), **Bloqueada** (espera algo externo), **En curso**, **Hecha** (se borra
> de aquí y queda en `docs/HISTORIAL_AGENTES.md`).

**Última revisión:** 2026-10-24.

**Publicación progresiva autorizada por Oliver:** «No esperes confirmación, actualiza todos los avances para ir viendo en la aplicación directamente». Cada bloque implementado y validado se publica en Android preview/APK5 con guard y recepción comprobados, sin nueva aprobación rutinaria. La consulta visual anterior es opcional y no bloquea continuar. La autorización del propietario está resuelta; los requisitos pendientes de identidad/licencia del material fotográfico siguen documentados. Antes del nuevo incremento Inicio, todo el código estaba en la OTA01a1693d; no publicar pruebas/documentación o código idéntico como si fueran nuevos cambios visuales.

## CATÁLOGO COMPLETO — continuación después del lote publicado

30 de las 44 referencias tienen imágenes renovadas de exhibición:25con generaciones originales y5con derivados CC de estudio. Se conserva `is_demo` y las protecciones comerciales. Trece muestras requieren material correcto y distribuible; DJI conserva las imágenes existentes. Fuentes oficiales sin permiso/correspondencia siguen como referencia local: no publicarlas ni recrearlas para eludir esa condición. Inventario, briefs y referencias ya registrados; no repetir investigación ni descargar lo disponible.

La nueva instrucción de Oliver autoriza trabajo continuo después de imágenes; no mantener la espera anterior de otra confirmación para UX. Alcance Android preview/APK5, sin iOS ni producción.

## UX-INICIO-REAL — publicado, recibido y aprobado en emulador

Nueva apertura de producto publicado dentro de Electric Violet C, sin prioridad forzada de fotos documentales. Consulta pública existente, destino real de ficha, todas las colecciones conservadas y producto sin repetición en comparación/feed.22unitarias/12UI/tipos/lint/web/Hermes aprobados;12capturas y revisión UX/auditor APROBADA para incremento web. EAS40003745928 Success/e6fccbd y guardAPK5 aprobados. Recepción Android revisión43/08+09claro-oscuro/OS1,6:4/4sinreintentos, OTA01a16a08-5900-7324-83c5-8f833e369d19 de23oct18:31UTC/14:31Caracas, runtimeAPK5 exacto.24PNG originales recuperados/hash24/24 mediante40007057660 Success; pruebas de40004177228 Success, sólo su publicador de capturas se canceló tras atasco. Auditor nativo APROBADO tras24PNG/24hashes; sin P1/P2 nuevos de Home. Sin código móvil pendiente de publicar; Samsungnuevo aún no observado. No tratar los commits anteriores de documentación como una mejora nueva de app ni pedir otra confirmación rutinaria a Oliver.

SHEGLAM CDN ya responde: siete originales descargados/inspeccionados, sólo ignorados. La confirmación de modelo/tono y permiso de distribución sigue pendiente; no asignar fotografías por parecido.

## Contraste de estado en ficha oscura — resuelto en la última OTA

La ficha reserva una sola vez la franja de sistema y mantiene superficie/iconos del tema. Corregido y publicado en OTA01a16b56; nativo40045853547 verifica galería clara, ambos temas/fuenteOS1,6 y regreso aInicio con iconos blancos sobre violeta. Evidencia estados07/08 de13/14. No reconstruir ni volver a abrir este fallo resuelto. El recorte distinto de la tarjeta de vendedor con texto OS ampliado permanece registrado arriba.

## UX-CALIDAD — app real, mejora general autorizada

**En curso.** Primer bloque comprobado: recuperación pago/sesión/pedidos ausentes y métodos fallidos, confirmaciones sensibles durante solicitud, enlaces/copia de producto.10/10 nuevas pruebas y2/2 compartir tienda, tipos/lint móvil. No repetir estos fallos; continuar composición de carrito/checkout/ficha y recursos visuales autorizados. Informe `AUDITORIA_MARKETPLACE_2026-10-23.md`.

**Compra publicada y comprobada:**36casos locales, tipos/lint/web/AndroidHermes fuente130d041 y auditor ronda2 APROBADO. EAS39972699874 Success/fuenteaa9510a, guard exacto APK5. Android15/run39973330513:2/2 sin reintentos,14JPG nativos revisados por raíz y auditor independiente APROBADO. OTA `01a1693d-60d9-7183-a309-92769e4ea219`/23oct14:49UTC, preview/runtime/backend confirmados. Evidencia `COMPRA_ANDROID_2026-10-23.json`. No nuevos packshots oficiales, APK o cambios financieros/remotos.

**Recepción Samsung resuelta:** fotografía de diagnóstico aportada por Oliver confirma misma OTA/canal/runtime, API36, backend responde y sesión cifrada/con sesión. No volver a pedir diagnóstico, reinstalar ni republicar. Pendiente su evaluación visual del recorrido de compra; las nuevas fotos oficiales todavía no están en esta OTA. No afirmar prueba física autenticada de checkout por ver diagnóstico.

**Prioridad siguiente, fotografía profesional:** Oliver rechaza fuentes amateur y derivadosIA: no incorporarlos. Dos originalesUGREEN50706 para una referencia probada localmente en Inicio/Buscar/ficha,4grupos/18PNG; cero oficiales nuevos distribuibles. Derechos/identidad de variante pendientes. Agentes de arte/revisión independientes. CDN SHEGLAM200 comprobado y siete originales descargados/revisados; Samsung403/Anker404/StarTech403 en prueba única. No esperar aquel borrador ni repetir reintentos. Canvas/Canva no disponible; ImageGen utilizado solo en candidatos descartados. Continuar identificación/permisos de SamsungEP-T4510/AnkerA1263/StarTechST7300U3M/UGREEN25845 con fuentes autorizadas verificables, sin otros modelos parecidos ni reconstrucción de infraestructura. Detalle `CATALOGO_EXHIBICION.md`/manifest23oct. Sin APK, iOS, backend remoto o finanzas. Hipótesis de arranque/almacenamiento aún sin reproducción: investigar con adaptador controlado, no borrar datos.

**Ampliación autorizada, primer bloque cerrado:**39UUID completos en `catalogo-exhibicion/catalogo-restante-2026-10-23.json`:6UGREEN/7originales,7SHEGLAM/originales descargados y revisados,25genéricos insuficientes,1DJI/4fotosexistentes inspeccionadas. Auditor dos rondas,0mappings/0permisos/0nuevas imágenes integradas.55SKUdemo+1vacío en56variantes verificados porSQLREADONLY sin valores privados ni cambios. CDN responde200; revisión independiente7/7 (hash/fuente/dimensiones) cerrada, seis identidades pendientes y polvo rechazado por formato. Siguiente exacto en `catalogo-exhibicion/AMPLIACION_2026-10-23.md`: identidad/tonos/base de uso → integración de lote autorizado, sin rehacer infraestructura ni investigación. La autorización progresiva de Oliver está vigente: no esperar respuesta a aquella pregunta opcional. Distinguir recepción antigua de la nueva OTA Inicio; no presentar metadatos como imágenes integradas.

## UX-V4 — propuesta comprador corregida; pendiente de Oliver

**V3 A/B rechazadas por el propietario.** No implementar ni continuar auditoría de esas dos propuestas. V4 en `docs/experiencia-v4/` adapta la referencia aportada: recorrido real del prototipo catálogo/ficha/carrito, una barra de controlesBuscar, checkout entrega+revisión fusionado, estados de pedido/pago distintos. Solo diseño, sinAPI o cambios de app/backend/finanzas.

Cierre local:36capturas412/320 claro/oscuro,8grupos de verificaciones, HTMLautocontenido probado conredoffline. Auditor independiente corrigió3objeciones y emitió LISTA PARA REVISIÓN DE OLIVER. Medidas/antesdespués/recursos en README/evidence/comparison; fuenteV3 delrepo, no sitioWork inaccesible. Descargable `.local/diseno-v4/HAYAZGO-comprar.html`; file:// no verificado por bloqueo de navegador gestionado. No nuevaOTA/hosting.

**Siguiente:** continuar incrementos del comprador con la autorización progresiva vigente, reutilizando lo ya integrado en app y las reglas reales del servidor. Conservar variantes de cuotas/anticipos, estados comerciales, sesión/errores y fuente ampliada/accesibilidad; no trasladar cálculos ficticios del prototipo. La antigua espera de aprobación visual/publicación está superada por la instrucción posterior de Oliver. No repetir activaciones BCV/Mi tienda ni publicaciones cerradas.

## Mi tienda activada — VES desplegado; verificación física pendiente

**VEN-OPS-R activación completada:** Oliver autorizó; dos migraciones ejecutadas con paquete exacto, cuatro RPC y12/12 pruebas SQL remotas reversibles aprobados. Grants/RLS/aislamiento/edición/pedidos comprobados, auditor APROBADO. Evidencia `mi-tienda-activacion-2026-10-14.json`. Sin cambios en datos originales/finanzas o nueva OTA; no reconstruir ni reactivar. Pendiente solo verificación autenticada del formulario/guardado en Android de Oliver, distinta de los tests backend.

Orden vigente: entrega visual Android preview completada; revisión física de Oliver pendiente. BCV y Mi tienda cerrados. Los packshots sin permiso permanecen locales; seis fotografías alternativas autorizadas ya distribuidas. Sin APK nuevo, production o iOS.

## Supabase — diagnóstico cerrado; activaciones pendientes

**SUPA-DIAG-01 completado:** token seguro vinculado, Marketplace correcto ACTIVE_HEALTHY, lectura administrativa READ ONLY comprobada. Informe/JSON: `DIAGNOSTICO_SUPABASE_2026-10-14.md`. No repetir autenticación o inventario general, no pedir token en chat. 26 migraciones remotas, 7 cron activos y 5 buckets; catálogo 44/43 demo. Sin migraciones, cambios remotos, compras/pagos, uploads, APK o OTA.

Orden del diagnóstico histórico: BCV/VES → vendedor → fotografías → compra integral; supersedido por la prioridad inmediata de Mi tienda indicada arriba.

1. **BCV/VES — cerrado/desplegado14oct:** migración20261014202228 y rates-sync/panel-api v2. REST comprador real2/2: Pago Móvil/transferencia25USD→21.947,50Bs,877,90 de DolarAPI identificada, fecha14oct vigente; sin pagos y fixtures limpiadas.20/20 BCV y46/46 críticos, reversión21/21. No repetir despliegue, diagnóstico general o investigación de búsqueda. Informe/evidencia BCV_VES_CORRECCION.md y BCV_VES_DESPLIEGUE_2026-10-14.json.
   **Seguimiento acotado:** TLS directoUnknownIssuer conserva verificación; prueba cloud requiere www.bcv.org.ve/bcv.org.ve. Respaldo ya funcional. Calendar2027 debe incorporarse verificado antes de finalizar2026; no inventar fechas. Prueba física del comprador pendiente sin APK/OTA.
2. **VEN-OPS-R — actualización posterior:** ambas migraciones y RPC ya activos/verificados con autorización de Oliver. No repetir aplicación. Falta prueba física autenticada Android; las políticas Storage existentes siguen sin requerir otra migración.
3. **Fotografías y compra integral:** entrega de cinco modelos con recursos autorizados publicada/verificada, según bloque siguiente. Métodos manuales habilitados, PayPal/Binance Pay desactivados. Pruebas remotas que creen órdenes/pagos/uploads requieren autorización posterior. La solicitud de publicar en la app no produjo cambios nuevos en este diagnóstico; preview es el canal de APK5.

## Entrega visual Android — publicada y recibida; revisión física pendiente

Cinco modelos sustitutos corresponden a seis fotografías reales con permiso CC BY/CC BY-SA/CC0: dos UGREEN, Samsung, Anker y StarTech. Recursos integrados en la app, créditos visibles, `is_demo`/aviso de pruebas conservados y badges Demo repetitivos ocultos. Precios/stock intactos. Lote autorizado `catalogo-exhibicion/lote-02-autorizado.json`.

OTA Android preview publicada EAS38642215601/fuente69f1c45, runtime APK5 exacto. Android15/run38642731907 **2/2 sin reintentos**, Inicio C/Buscar/cinco fichas y recepción `01a13c5e-f303-7822-acda-7ce771cf4db2` comprobados en claro/oscuro; 24 capturas revisadas. Evidencia `catalogo-exhibicion/entrega-android-2026-10-14.json`. No APK nuevo, production o iOS.

Pendiente solo revisión física de Oliver en Samsung: abrir conectado, esperar descarga y cerrar/abrir. Los otros productos conservan sus recursos anteriores; cualquier ampliación requiere su siguiente alcance. No reinvestigar derechos de los packshots rechazados, ni reactivar tienda o repetir corrección BCV.

## UX-ARQ-V2 — arquitectura aprobada; implementación progresiva

Nueva misión de Oliver tras evaluación física insuficiente: dirección integral antes de código. Documento `ARQUITECTURA_EXPERIENCIA_V2.md`, siete esquemas y evidencia en `diseno-v2/`. Product Design realmente consultado; tres especialistas reales de lectura, solo raíz integra/commitea. Ronda1 independiente CAMBIOS OBLIGATORIOS corregidos; ronda2 APROBADO, ecommerce APROBADO y UX acepta, sin desacuerdos importantes. 28 esquemas renderizados y 14 originales actuales; fuentes/costes/límites documentados. Referencias externas bloqueadas; checkout/pago actuales solo por código, sin pruebas autenticadas.

**1A+2A implementado y publicado:** fuente `6df3c7d`, auditor APROBADO tras dos rondas, UI 27+2 y tipos/lint/web/Hermes aprobados. EAS `df823ef` / `38308796610` Success, solo Android preview; Android 39 / `38309209301` **4/4**, ambos temas y fuente OS 1,6, sin reintentos. OTA actual `01a131f4-143f-7afa-a03e-9ac8ffc20573` de 2026-10-12 21:10 UTC, runtime exacto de APK 5. Revisión física de Oliver pendiente.

**C elegida, implementada y publicada:** continuidad marca/búsqueda/editorial, categorías puente y cuatro posteriores. Banda316/319, fotos421/424, dos completas; UI31/31, tipos/lint/web/AndroidHermes aprobados; auditor/UX/ecommerce APROBADO ronda1 web y ronda2 nativa. EAS38342356897 Success/ad41160, fuente1a37860; Android40/38342591484 **4/4sinreintentos**, OS1,6 real ystatusbar/regreso/búsqueda persistente. OTAactual `01a13354-e5fd-70f0-90bc-feec7f425a03`, 2026-10-13 03:36UTC. Informe C_EDITORIAL_REFINADA.md; galería y22JPEG originales. No WIP activo ni otra publicación pendiente.

**Pendiente de Oliver:** revisar físicamente C en Samsung. Próximo incremento2B/otros recorridos requiere instrucciones/alcance, conservando C; no reconstruir/republicar por defecto. No implementar B. No usar header violeta gigante en Buscar/ficha/carrito.

**Observación para etapa de ficha:** en oscuro, captura nativa04 muestra reloj blanco sobre foto clara; fuera de C, sin corrección actual. Revisar con fuente y captura cuando se autorice ficha, sin alterar finanzas. BCV crítica y SQL vendedor separados; iOS pospuesto.

## UX-ENTREGA-01 — Buscar y tarjetas (publicada/verificada; revisión de Oliver)

Rediseño significativo autorizado por Oliver tras revisión física del pulido global. Alcance exclusivo Buscar, tarjetas compartidas y adaptaciones imprescindibles. Fuente d945797,29/29 foco, tipos/lint/web/Hermes, axe0/8vistas y50 PNG antes/después/estados aprobados. Cabecera270→164, completas2→4. EAS38297286778 Success publicado19:24UTC; guard APK5 aprobado. Android38/run38297634332 **2/2** claro/oscuro sin reintentos;14 capturas revisadas/OTA `01a13193-1f3f-7f61-8fc6-90f2fa12e20d` recibida. Pendiente exclusivamente revisión física Oliver: diseño comercial, fuentes/TalkBack/fluidez; no repetir auditoría o publicación. No Entrega02/Inicio hasta revisión/nuevas instrucciones de Oliver. Detalle: docs/REDISENO_ENTREGA_01.md.

Antecedente UX global publicado (EAS38291282048 Success); Android37 4/6: enlace `kora://explore` del flujo nuevo queda en Inicio y no llega al buscador. No repetir auditoría general. Oliver confirmó recepción y considera insuficiente el diseño.

## Comprador — bloque cerrado, revisión de Oliver en curso

**Terminada:** error/reintento de direcciones en checkout y error/guardado de cantidades en carrito corregidos;
6/6 Playwright en claro/oscuro, tipos/lint y capturas aprobados. Publicados con autorización de Oliver por
preview compatible APK 5, run 38148288379 Success/fuente `41d415f`.
Sin cálculos/pagos, diseño global, canal production o dependencias. No generar APK.
iOS **pospuesto por el propietario**; la app ya abre en iPhone (cierre local `9d22155`).

**4.3 terminada y publicada:** Android 15/APK 5, run 38148610558/revisión 34, 2/2 sin reintentos y 14
capturas claro/oscuro revisadas. OTA `01a12b6c-3da0-7ce9-a45b-b2dd018a9c13` de 2026-10-11 14:44 UTC
confirmada en diagnóstico. Espacio duplicado eliminado; Favoritos/Atrás/Inicio/reconexión aprobados.
Geometría 9/9, web 6/6, tipos/lint y bundles aprobados. Solo falta revisión física de Oliver de lo publicado,
sin reinstalar, borrar datos ni repetir implementación. Evidencias antes/después en `ESTADO_ACTUAL.md`.

### VEN-01 — Gestión de vendedores dentro de la app

**VEN-01A terminada/publicada; Oliver confirmó y autorizó «Sí, publica».**
EAS preview run 38156171005 **Success**, fuente `2d00f96`, guard runtime APK 5 aprobado.
Revisión 35/run 38156560856 **Success**, visitante 2/2 en Android 15/APK 5, claro/oscuro sin reintentos;
OTA `01a12bd4-1483-7096-b0c2-de39d35f4c15` de 16:38 UTC comprobada, 14 capturas del recorrido revisadas.
Sin cuentas o escrituras remotas. No se afirma recepción en el teléfono físico de Oliver.
Mi tienda y sus secciones de consulta funcionan con roles/pertenencias/RLS reales, conservando compras
propias del usuario incluso con permisos administrativos. Fuentes `cc6db73`/`5f90e27`; UI 22/22,
permisos 6/6, núcleo 50/50, tipos/lint, web/Android JS y revisión de 18 capturas. Detalle: `docs/VEN-01A.md`.
Oliver probó la base de lectura en Android y autorizó Mi tienda operativa; orden obligatorio: perfil, catálogo y pedidos. Posteriormente autorizó publicación: OTA operativa `01a12c4b`, preview 38165223060 Success, Android revisión 36 visitante 2/2. Actualización 14oct: el diagnóstico confirmó que faltan las dos migraciones de catálogo/pedidos. Los vendedores administrarán su tienda sin salir
de HAYAZGO; el panel web seguirá disponible para funciones avanzadas. Reutilizar roles/permisos y operaciones
existentes del panel/backend; no duplicar reglas comerciales ni crear permisos decididos por el cliente.

| Fase | Alcance previsto | Estado |
|---|---|---|
| VEN-01A-R | Revisión física de Mi tienda en APK 5: tienda asignada, vendedor/admin/multirrol, cambio de cuenta, TalkBack/fluidez/navegador | Oliver comprobó VEN-01A: funciona como lectura, solicita operaciones. TalkBack/fluidez detallados pendientes. Preview/guard y Android visitante 2/2 aprobados. Confirmar actualización operativa `01a12c4b` al pie de Cuenta; no repetir publicación, franja/carrito o generar APK |
| VEN-01-PERFIL | Perfil editable, logotipo/portada, contacto/políticas | Completado local: UI 26/26 inicial y 4/4 finales, permisos 6/6, tipos/lint/web/Hermes. OTA publicada/guard APK 5 aprobado, prueba física pendiente |
| VEN-01B | Crear, editar y gestionar productos, fotografías, precios y existencias | Completada y activada remotamente14oct: migración20261011172600 aprobada/aplicada, RPC editor activo, pruebas reversibles de crear/editar/stock/pausar/aislamiento. OTA existente detecta readiness al entrar; guardado Android autenticado aún por comprobar |
| VEN-01C | Detalle y acciones de pedidos recibidos, configuración y acciones comerciales básicas | Completada y activada remotamente14oct: migración20261011174200 aprobada/aplicada, detalle activo, pruebas reversibles de pago/logística/guía/historial/aislamiento, advance_fulfillment intacto. Android autenticado aún por comprobar |

### VEN-OPS-R — activación y validación pendientes

Código de los tres bloques cerrado y subido, fuente 5a3b884; cierre documental en git log. Informe:
MI_TIENDA_OPERATIVA.md. No repetir implementación ni considerar la exportación una prueba en el teléfono.

1. **Activación remota completada el14oct:** 20261011172600/20261011174200 ejecutadas con aprobación «SIII», HTTP201 y dos flags true. Cuatro RPC/grants,12/12 pruebas reversibles y auditor APROBADO. Propietario/ajeno/comprador/anon/admin, creación/edición/stock/pausa/moderación/detalle/logística comprobados en SQL remoto; conteos originales y funciones financieras sin cambios. Ver mi-tienda-activacion-2026-10-14.json. No reejecutar ni pedir nueva aprobación del mismo paquete; Android autenticado sigue por comprobar.
2. **Publicación cumplida:** preview 38165223060/2a38dfb, guard APK 5, OTA `01a12c4b` de 18:48 UTC.
   Android 15 revisión 36/run 38165564922 visitante 2/2 claro/oscuro, seis rutas protegidas, Atrás/inicio/
   recepción comprobados; 18 capturas revisadas. Sin APK nuevo, cuentas o escrituras remotas.
   Oliver comprueba galería/teclado/formularios/Atrás/sesión/roles/TalkBack/fluidez físicamente.
   No repetir publicación por defecto ni considerar el flujo visitante como guardado nativo autenticado.
3. Panel conserva modo/origen/enlace de costos, variantes automáticas nuevas, operaciones avanzadas,
   importación/lotes, revisión de pagos/cancelaciones/reembolsos/finanzas con los permisos existentes.
   Fotos guardadas no se eliminan por móvil; no hay drafts persistidos en el backend actual.

### BCV — prioridad crítica separada

Pendiente de diagnóstico/corrección específica de tasas BCV. No se investigó, implementó o desplegó en
Mi tienda operativa; conserva su prioridad crítica. No resolver con valores fijos o tasas vencidas silenciosas.
Retomar como bloque independiente cuando Oliver lo indique; no ampliar el alcance vendedor por esta prioridad.

## iOS gratuita — pospuesta por Oliver

Preparación técnica terminada: `tools/ios-personal/` y `docs/IOS_PERSONAL_TEAM.md`, variante aislada con
Supabase de pruebas, sin APNs/Associated Domains/OTA. Guardas 5/5, verificación de configuración/plists,
prebuild sin Pods, exportación Hermes, tipos/lint, core 50/50 y web comprador 40/40. iOS 16.4 mínimo.
No cambios en Android/APK 5/producción ni publicación; Frente A V2 cerrado antes de comenzar.

Arranque resuelto en el Mac/iPhone físico: build Debug, firma, Xcode/Metro, Inicio y reapertura normal
aprobados. 19/19, verificador, tipos/lint y core 50/50. Causas y límites en `docs/IOS_DIAGNOSTICO.md`.
Oliver pidió cerrar tras poder abrir la app para probar y **no seguir todavía con iOS**.

| # | Tarea | Estado | Notas |
|---|---|---|---|
| IOS-F | Validación física ampliada (sesión/Keychain, fotos, temas, compra de pruebas, accesibilidad) | Pospuesta por Oliver | Arranque ya funciona. Solo retomar cuando lo solicite; no se prueba Release ni se publica nada por iniciativa propia |

## Frente A V2 — revisión del propietario

Implementación y publicación terminadas; UX-04 reutilizado y UX-06 incluido por el pedido V2.
Resultados/decisiones en `docs/FRENTE_A_V2.md` y relevo en `docs/HISTORIAL_AGENTES.md`.

| # | Tarea | Estado | Notas |
|---|---|---|---|
| A-V2-R | Revisar tarjetas, cabecera, barra expandible e Inicio en el APK 5 | Pendiente de Oliver | Publicado: preview run 38079470216 / production run 38080468671 Success; Oliver aclaró que quería actualizar su Android directamente: APK 5 consume preview; Oliver confirmó «ya se actualizó». Entrega física confirmada, revisión de experiencia pendiente. Android 6/6 (1 reintento), app 52 + 1 omisión, capturas antes/después. Cero builds production compatibles registrados. Sin WIP ni APK nuevo; no avanzar al Frente B |

## Prioridad 1: Directriz maestra 02 (hitos D y E)

| # | Tarea | Estado | Depende de / notas |
|---|---|---|---|
| 1.3 | Cierre del hito D: ficha, carrito, checkout, cuotas y seguimiento ya se revisaron en la versión web (claro y oscuro) y el selector de pago es nuevo; falta verlos en Android (capturas del artefacto `capturas-emulador`) y corregir lo que aparezca | Lista | `tools/design/screens.mjs` para la web; capturas de Maestro para el APK |
| 1.4 | Validación integral (hito E): repasar la lista de recorridos de `DIRECCION_PRODUCTO.md` («Criterios de calidad») en el APK real, anotando qué se probó y dónde | Lista (parcial) | La parte con cuenta, tras P2.1 |
| 1.5 | APK 5 en el Samsung S24 de Oliver: instalarlo encima del APK 4 y probar un aviso push real | Bloqueada (Oliver) | APK 5 compilado (`d1d10c28`) y probado en el emulador, push incluido (`ESTADO_ACTUAL.md`). Guía: `/mnt/project-files/marketplace/telefono/que-probar.md`. Si dice «listo», aviso de prueba solo a su cuenta |

## Prioridad 1 bis: relevo del 2026-10-09 23Z (pedido de Oliver, en este orden)

| # | Tarea | Estado | Notas |
|---|---|---|---|
| R.1 | Motor comercial de precios | Técnicamente terminado | Faltan solo decisiones de Oliver: recargo, flete, gastos, terminación, efectivo/PayPal en divisas; luego «Regla revisada». `docs/PRECIOS.md` |
| R.2 | Repositorio privado | Autorizado; lo cambia Oliver (la sesión no puede escribir ajustes de GitHub); luego verificar Actions | Imágenes ya en Storage (hecho). Checklist en `docs/ENTORNO.md` §12 bis. **Pedir confirmación a Oliver** antes de cambiar la visibilidad |
| R.3 | Push real en Android | Probado en el emulador; falta el teléfono (P1.5) | Firebase y Expo configurados por Oliver y comprobados (proyecto `hayazgo`); aviso real entregado al emulador con recibo «ok» |

## Prioridad 2: lo que solo Oliver puede hacer

| # | Tarea | Estado | Dónde |
|---|---|---|---|
| 2.5 | Pantalla «Preguntas» del panel de vendedor, para activar preguntas y respuestas en la ficha | Pospuesta por Oliver (2026-10-10 03:50Z: «no implementes todavía Preguntas y respuestas») | Diseño listo en `docs/PREGUNTAS_Y_RESPUESTAS.md`; se publica por EAS Update, sin APK nuevo |
| 2.2 | Agregar `kora://**` a Redirect URLs | Bloqueada (Oliver) | Supabase › Authentication › URL Configuration |
| 2.3 | Acceso al repositorio para Kevin y Heisber, si van a trabajar con sus agentes | Bloqueada (Oliver) | GitHub › somosoudy-design/marketplace › Settings › Collaborators (permiso *Write*, no *Admin*) |
| 2.4 | Revisar y, cuando quiera, fusionar el PR #1 a `main` | Bloqueada (Oliver) | https://github.com/somosoudy-design/marketplace/pull/1 |

## Prioridad 3: servicios externos (cuentas, credenciales o gasto)

Todo preparado en código y documentado en `docs/SERVICIOS_EXTERNOS.md`; nada simula éxito mientras falte.

| # | Tarea | Estado | Necesita |
|---|---|---|---|
| 3.1 | Dominio y SMTP propio: vuelve el código de 6 dígitos por correo y «Olvidé mi contraseña» para cualquiera | Bloqueada | Dominio y proveedor SMTP (gasto, decisión de Oliver). Luego pegar `supabase/templates/` y activar «Confirm email» |
| 3.2 | Binance Pay y PayPal en línea | Bloqueada | Cuentas de comercio aprobadas y credenciales (`docs/ENTORNO.md` §8); desplegar `payments-start` y webhooks |
| 3.5 | Datos reales: datos de cobro, tarifas, comisiones, catálogo con fotos autorizadas y precios actuales | Bloqueada | Oliver y los vendedores |
| 3.7 | Enlaces de tienda y de producto que abran sin la app | Bloqueada | Dominio y publicar ahí la versión web (decisión de Oliver) más `assetlinks.json`; el enlace cambia solo a https al poner el dominio en `config/brand.json` (`docs/INSIGNIAS_TIENDAS.md`) |
| 3.6 | Publicación en Google Play / App Store | Bloqueada | Oliver lo pidió explícitamente: todavía no. Lista de pasos en `docs/PUBLICACION.md` |

## Prioridad 4: mejoras sin bloqueo

| # | Tarea | Notas |
|---|---|---|
| 4.1 | CI en GitHub Actions con el stack local (hoy las suites corren solo en la máquina de quien trabaja) | El stack sin Docker ya funciona en Linux; falta el workflow |
| 4.2 | Verificación automática de pagos USDT en cadena (TRC20) | Sin custodiar fondos; solo leer la transacción y comparar monto y destino |
| 4.5 | Insignias «Tienda verificada» y «Tienda asociada» | El diseño está hecho; falta un dato que solo ponga un administrador, mostrarlo en la app y otorgarlo desde el panel. Detalle en `docs/INSIGNIAS_TIENDAS.md` |
| 4.6 | Foto de perfil: al eliminar una cuenta, borrar también su archivo del bucket `avatars` | `process_account_deletion` ya deja `avatar_path` vacío, pero el archivo queda en la carpeta privada del usuario (nadie más puede verlo). Hacerlo desde una función con la API de Storage |
| 4.7 | Texto del permiso de fotos en iOS (`app.config.ts`, `expo-image-picker`) | La variante iOS Personal Team ya incluye perfil; la configuración compartida permanece intacta para conservar APK 5. Cambiarla solo con el próximo build autorizado, no por OTA |
| 4.4 | Comprobar la sesión cifrada en un teléfono físico (en el emulador ya dice «Sesión cifrada: sí») | Pantalla `kora://diagnostico` en el Samsung de Oliver |
