# Neon Mile

[Mapa interactivo de GTA VI](https://juaanjo.github.io/neon-mile/) desplegado en GitHub Pages.

## Comprobar un cambio antes de publicarlo

Sirve la raíz del repositorio con `python3 -m http.server 8765 --bind 127.0.0.1` y abre `http://127.0.0.1:8765/` en el navegador. Usa un perfil de prueba para no tocar tus visitas reales.

1. Abre el mapa sin datos previos: deben verse la cartografía y los marcadores sin calibrar a mano.
2. En **Mapa**, busca `Jason` y selecciona **Jason's House (L266)**: deben verse la ficha y su marcador seleccionado.
3. En **Mi progreso**, busca `Jason` y selecciona esa misma fila: debe volver al mapa y abrir L266, no otro resultado. Repite desde el teclado con Intro y en pantalla estrecha.
4. Marca L266 como visitado, recarga y comprueba que sigue marcado.
5. En «Mi progreso», selecciona Key Lento, busca Jason y abre L266. Atrás debe restaurar la zona y la búsqueda; Adelante debe reabrir la ficha. Recargar también debe recuperar el lugar y la zona.
6. Abre «Qué me falta» desde Key Lento. Debe agrupar por categoría y omitir los visitados. Marca un pendiente, abre «Siguiente pendiente» y vuelve hacia atrás dos veces: el visitado no debe estar en la lista. Repite en pantalla estrecha.
7. Busca «casa de Jason» a 390 px: el marcador L266 debe quedar visible entre la barra y la ficha, con zoom adicional disponible. Abre el número del marcador y comprueba que la casa y el punto de meditación tienen fichas distintas y accesibles.
8. En Safari y Chrome, escribe «Jason» y pulsa su resultado con el ratón, sin usar Intro ni la acción de accesibilidad. Debe abrir L266 al primer clic. Comprueba también Intro y que un clic fuera cierre el desplegable.
9. Desde Guías, abre Cartas coleccionables → Ver en el mapa a 390 px: deben verse las 37 cartas, sin grupos ni puntos tapados. Abre y cierra una ficha y comprueba que vuelven a verse todos.
10. Cambia a Vice Beach desde el selector de Guías. Comprueba las seis paradas, los objetivos plegados, los marcadores individuales de cada categoría y que al volver se mantengan la categoría abierta y su recuento.
11. Abre «Todas las zonas», busca Port Gellhorn y entra a su guía. En una categoría grande como Cajas fuertes de Vice City, comprueba que las partes no repiten objetivos y que al regresar de una ficha se mantiene la parte. Las zonas con pocos datos deben ofrecer exploración sin inventar una ruta.
12. En Downtown, comprueba la portada horizontal y que los 148 puntos equivalgan a 140 lugares y 8 objetivos. Abre «Hoteles» y verifica que sus marcadores, el contador y la posición se mantienen al volver de una ficha.
13. Desde cualquier guía, abre una ficha desde su categoría. «Siguiente pendiente» debe conservar la zona y la categoría, incluso si cambia de parte, y el contador debe subir al marcar. Repite desde el mapa filtrando una sola categoría en una zona y luego en Toda Leonida: el alcance que indica la ficha debe coincidir y no cambiar al avanzar. Al terminar no debe saltar a otra categoría.
14. Abre una ficha desde una categoría y cierra la pestaña. Al volver al Atlas, el mapa sigue siendo la pantalla de inicio. En «Mi progreso», la tarjeta debe reabrir la ficha pendiente o saltar a la siguiente si ya se marcó, recordando la zona y la categoría.
15. En «Mi progreso», comprueba que las zonas en marcha se ordenen por objetivos pendientes. Los dos recuentos deben abrir la lista exacta de objetivos o lugares que faltan, sin duplicados.
16. Guarda un lugar y un objetivo desde sus fichas. En «Mi vuelta» comprueba el estado pendiente, que «Ver en el mapa» muestre solo los puntos guardados y que al cerrar una ficha el mapa vuelva a encuadrarlos. Marca uno como visitado, recarga y comprueba que se conserva en la lista con el mismo estado que en «Mi progreso». Quitar un punto de la lista no debe borrar su visita.
17. Abre «Buzón» desde Mapa, Guías y Mi progreso y comprueba los dos tipos de mensaje. Desde una ficha, «Reportar un problema» debe enviar el código del lugar; los reportes de foto deben seguir usando su propio formulario. Cierra el buzón y comprueba que la vista no cambie.
18. En «Mi vuelta», abre una parada de la lista o su marcador. Al marcarla, la ficha debe seguir abierta y ofrecer «Siguiente parada» con el pendiente más cercano de la lista, aunque sea de otra categoría. El último punto debe mostrar «Vuelta completada»; desmarcarlo debe volver a abrir la vuelta.
19. En móvil, comprueba los filtros plegados, el acceso a Mi vuelta y la ficha con los botones visibles sin scroll. Marca un punto guardado y comprueba que la siguiente parada sea la acción principal, que se pueda desmarcar y quitar de Mi vuelta. Comprueba también que el Buzón y los controles de fotos siguen disponibles.
20. En Guías y Mi progreso, comprueba el estilo Tablero Vice y la navegación inferior en móvil. Comprueba en Downtown que la foto es horizontal y los recuentos se mantienen, y en Mi progreso que puedes continuar, abrir pendientes y filtrar Localizaciones.
21. En el mapa inicial, los accesos por zona no deben solaparse con el panel. Acerca o filtra y comprueba que vuelven los marcadores. En Downtown salta a lugares y objetivos con sus recuentos sin abrir categorías. En Mi progreso comprueba «<1 %» al empezar y que abrir objetivos pendientes no muestre filtros duplicados.
22. Revisa foco con teclado, estados de botones y lectura de los textos en escritorio y móvil. La navegación del mapa debe dejar libre el área segura del teléfono.
23. En el mapa, desliza dos dedos en un trackpad y luego prueba el pellizco. El zoom debe ser gradual y conservar el punto bajo el cursor salvo en el borde del mapa. Comprueba también la rueda del ratón, los botones, el doble clic y el pellizco en pantalla táctil.
24. Compara los iconos en Categorías, Guías y Mi progreso. En el mapa se ven sin placa, con contorno oscuro y área pulsable intacta. Prueba baloncesto y drones sobre el mapa diurno y nocturno. Solo el seleccionado lleva aro y se ve amarillo lima; los visitados se ven verde menta.
25. Tras publicar, comprueba el número de versión y repite la prueba afectada en la web pública.

La versión 1.0 queda reservada para el lanzamiento final.

## Aportaciones de fotos

Las fichas permiten proponer una captura nueva o sustituir una de baja calidad. La ficha abre un formulario de Tally sin registro para el visitante. Los reportes y las aportaciones llegan a la misma bandeja privada «Submissions», con el código en la columna `lugar`. En los reportes se rellena también `motivo` y la captura es opcional; al aportar una foto, Tally exige captura y autorización. Un adjunto en un reporte sin autorización sirve solo para revisarlo. El visitante no puede cambiar por su cuenta una ficha del mapa.

Para aprobar una aportación, comprueba que identifique el ID correcto, que corresponda al lugar del juego, que no incluya datos personales y que la persona haya autorizado mostrarla en el Atlas. Guarda una copia JPEG sin metadatos personales en `assets/poi-photos/<ID>.jpg` y registra sus dimensiones reales en `assets/poi-photo-index.js`. La foto local registrada prevalece frente a cualquier captura comunitaria anterior. Publica el cambio por el flujo habitual y cierra la propuesta cuando se pueda comprobar en la ficha.

## Auditoría de guías

Con Node 22 o posterior y Chrome instalado, ejecuta `node tests/audit-guides.mjs`. Usa un perfil temporal y prueba las guías en escritorio y dos tamaños de móvil. Comprueba los IDs contra el catálogo, los subtotales, las categorías plegadas y las portadas. Para probar una publicación, pasa la URL como argumento; para indicar otro ejecutable de Chrome, usa `ATLAS_CHROME`.


## Buzón de sugerencias y problemas

El buzón usa un formulario de Tally independiente del de fotos. Solo se pide el mensaje. La web envía el tipo, la pantalla, la versión y, si procede, el código del lugar o la zona mostrada; nunca envía las búsquedas, las visitas registradas ni los sitios guardados. Las respuestas se revisan de forma privada en «Buzón de Leonida Atlas → Submissions» en Tally.


## Copias de seguridad

Conservar las dos versiones anteriores más recientes. Una copia marcada como **fija** se mantiene aunque quede fuera de esas dos, hasta que el propietario pida expresamente eliminarla. La **v0.13.25** (commit `b49c14dd`, anterior a Tablero Vice) está fijada y no se debe rotar.

## Zonas recomendadas por capítulo

Sugerencias editoriales de exploración, no límites del juego. Comprobadas con las ubicaciones de las guías de juego de PowerPyx: [1](https://www.powerpyx.com/gta-6-home-sweet-home-walkthrough/), [2](https://www.powerpyx.com/gta-6-whats-in-the-bag-walkthrough/), [3](https://www.powerpyx.com/gta-6-welcome-to-vice-city-walkthrough/), [4](https://www.powerpyx.com/gta-6-close-surveillance-spy-on-the-bodybuilders-walkthrough/) y [5](https://www.powerpyx.com/gta-6-honest-abe-negotiate-a-deal-with-abe-walkthrough/). Esas guías sí contienen detalles de la historia.
