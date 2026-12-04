# Editar el gráfico de financiamiento (diseño corto)

## Para qué
Quien arma la propuesta quiere decidir qué muestra el gráfico "Financiamiento: pagos vs. ahorros"
(ocultar líneas, semestres o puntos sueltos) y que la diapositiva 10 del PowerPoint salga igual.

## Qué sí y qué no
- Sí: ocultar y volver a mostrar series, semestres enteros y puntos sueltos.
- No: cambiar números, agregar años más allá de los 7 actuales, editar otros gráficos, cambiar colores o textos.
- Sería un fracaso que el PowerPoint no coincida con lo que se ve en la app.

## Formas consideradas
- **A. Grilla de casillas debajo del gráfico (elegida).** Todo lo oculto queda a la vista y se recupera con un clic. Ocupa lugar, por eso va plegada.
- B. Clic sobre el gráfico. Más limpio, pero cuesta descubrirlo y los valores en 0 casi no se pueden clickear.
- Editar a mano en PowerPoint: la app no mostraría lo mismo y habría que repetirlo en cada descarga.

## En la app
- Botón "Editar gráfico" en la tarjeta del gráfico. Al abrirlo, la tarjeta pasa a ocupar todo el ancho y aparece la grilla:
  columnas S1 a S14, cada una con su casilla en el título (semestre entero), y una fila por serie
  (Pagos, Ahorros, Ahorro neto acumulado). La casilla "Todos" prende o apaga todas las series.
- La casilla del nombre de cada serie oculta la línea entera. Al volver a mostrar una serie o un semestre,
  los puntos que se habían ocultado sueltos siguen ocultos.
- "Restaurar todo" vuelve al gráfico completo.
- El gráfico se actualiza al instante.
- Las elecciones se guardan con el borrador (sobreviven a recargar la página) y se borran con "Nueva propuesta"
  o al cargar facturas nuevas. Si cambian los kits o la financiación, se mantienen.

## Cómo se ve lo oculto
- Semestre oculto: desaparece del eje; los demás conservan su nombre (S1, S2, S3, S5…).
- Serie oculta: desaparece del gráfico y de la leyenda.
- Punto oculto: queda un hueco (la línea se corta ahí, no se une por encima).
- El ahorro neto acumulado no se recalcula: los valores visibles son los mismos de siempre.
- Cada serie conserva su color aunque otra esté oculta.
- Si no queda ningún dato visible, la app lo avisa y la diapositiva 10 sale sin el gráfico.

## En el PowerPoint
- El pedido de exportación suma las series, los semestres y los puntos ocultos; sin ese dato sale el gráfico completo.
- El servidor rechaza series o semestres que no existen.
- El gráfico sigue siendo nativo de PowerPoint (editable).

## Cómo se comprueba
- Tests del backend: sin ocultar nada sale como hoy; serie, semestre y punto ocultos; colores conservados;
  todo oculto; pedido inválido.
- Frontend: chequeo de tipos, lint y prueba manual en el navegador, comparando con el PowerPoint descargado.

## Queda a criterio de quien lo construya
Nombres de campos, estructura de componentes y textos de ayuda.
