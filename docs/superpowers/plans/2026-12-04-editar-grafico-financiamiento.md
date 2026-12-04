# Editar el gráfico de financiamiento: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ocultar series, semestres y puntos del gráfico de financiamiento en la app, y que la diapositiva 10 del PowerPoint salga igual.

**Architecture:** Los números no cambian: viaja solo la lista de lo oculto. El frontend la guarda en el borrador, filtra el gráfico con ella y la manda al exportar; el backend la aplica al armar el gráfico nativo.

**Tech Stack:** Python (FastAPI, pydantic, python-pptx, pytest); Next.js 16, React 19, recharts 3, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-04-editar-grafico-financiamiento-design.md`

## Global Constraints

- No hacer commit ni push: el usuario no los pidió. El árbol ya tiene sin commitear el cambio del anticipo (S1/S2); no revertirlo. No tocar `frontend/Front-prefactibilidad-build-04-11.zip`.
- Series: claves `pagos`, `ahorros`, `neto`. Semestres: 1 a 14 (`2 * ANIOS_FINANCIACION`).
- Colores fijos por serie aunque otra esté oculta: en el PPT, Pagos = `accent1`, Ahorros = `accent2`, neto = `COLOR_AHORRO_NETO`; en la app `--serie-1`, `--serie-2`, `--tinta`.
- Sin nada oculto, el PPT y la app muestran lo mismo que hoy.
- Textos de la interfaz en español rioplatense. UI convencional, la usabilidad primero.
- Antes de escribir frontend, leer `frontend/AGENTS.md`.
- Tests del backend: `cd backend; .venv/Scripts/python -m pytest -q -p no:warnings`.

## Review Focus

1. Solo queda visible la línea de ahorro neto → el PPT sale con un gráfico de líneas válido, sin grupo de barras vacío (Task 1).
2. Cada dato oculto punto por punto, sin ocultar series ni semestres → cuenta como "nada visible" y se quita el gráfico (Task 1).
3. Un punto que además cae en una serie o semestre ocultos, o repetido → no da error (Task 2).
4. Elecciones guardadas pero financiación en 0 % → la exportación funciona y la diapositiva 10 se omite (Task 2).
5. Borrador guardado por la versión anterior, sin el campo nuevo → la app carga con el gráfico completo (Task 3).

---

### Task 1: El PowerPoint respeta lo oculto

**Files:**
- Modify: `backend/exportes/powerpoint.py` (`DatosPpt`, `_grafico_financiacion`, `_serie_a_linea`)
- Test: `backend/tests/test_exporte_ppt.py`

**Interfaces:**
- Produces: `OcultosFinanciacion(series: frozenset[str] = frozenset(), semestres: frozenset[int] = frozenset(), puntos: frozenset[tuple[str, int]] = frozenset())`, dataclass frozen en `exportes.powerpoint`; `puntos` es `(serie, semestre)`.
- Produces: `DatosPpt.ocultos_financiacion: OcultosFinanciacion`, **último** campo (`api/main.py` construye `DatosPpt` por posición).

- [ ] **Step 1: Escribir los tests**

```python
def _financiacion_ppt(e, r, **ocultos):
    prs, _ = _generar(DatosPpt(e, r, ocultos_financiacion=OcultosFinanciacion(**ocultos)))
    return next((f.chart for s in prs.slides for f in _formas(s) if f.name == "GRAFICO:financiacion"), None), prs


def _series(grafico):
    return {s.name.split(" en ")[0]: s for p in grafico.plots for s in p.series}


def test_financiacion_oculta_semestres_y_puntos(simple):
    e, r = simple
    g, _ = _financiacion_ppt(e, r, semestres=frozenset({4}), puntos=frozenset({("ahorros", 2), ("neto", 3)}))
    assert list(g.plots[0].categories) == ["S1", "S2", "S3"] + [f"S{i}" for i in range(5, 15)]
    s = _series(g)
    assert s["Ahorros"].values[1] is None and s["Ahorro neto acumulado"].values[2] is None
    esperado = [v for i, v in enumerate(r.financiacion.pagos_semestrales, 1) if i != 4]
    assert list(s["Pagos"].values) == pytest.approx(esperado)  # los demás no se recalculan


def test_financiacion_serie_oculta_conserva_colores(simple):
    e, r = simple
    g, _ = _financiacion_ppt(e, r, series=frozenset({"pagos"}))
    assert list(_series(g)) == ["Ahorros", "Ahorro neto acumulado"]
    assert g.plots[0].series[0].format.fill.fore_color.theme_color == MSO_THEME_COLOR.ACCENT_2


def test_financiacion_solo_la_linea(simple):
    e, r = simple
    g, _ = _financiacion_ppt(e, r, series=frozenset({"pagos", "ahorros"}))
    assert len(g.plots) == 1 and list(_series(g)) == ["Ahorro neto acumulado"]
    assert g._chartSpace.find(".//{*}barChart") is None


@pytest.mark.parametrize(
    "ocultos",
    [
        {"series": frozenset({"pagos", "ahorros", "neto"})},
        {"semestres": frozenset(range(1, 15))},
        {"puntos": frozenset((s, i) for s in ("pagos", "ahorros", "neto") for i in range(1, 15))},
    ],
)
def test_financiacion_sin_nada_visible_quita_el_grafico(simple, ocultos):
    e, r = simple
    g, prs = _financiacion_ppt(e, r, **ocultos)
    assert g is None and len(prs.slides) == 14  # la diapositiva queda
```

Imports nuevos: `OcultosFinanciacion` y `from pptx.enum.dml import MSO_THEME_COLOR`.

- [ ] **Step 2: Correr y ver que fallan**

Run: `.venv/Scripts/python -m pytest tests/test_exporte_ppt.py -q -p no:warnings`
Expected: error de import de `OcultosFinanciacion`.

- [ ] **Step 3: Implementar**

En `_grafico_financiacion(slide, d)`:
- categorías = semestres no ocultos, conservando su número (`S{i}`);
- series = solo las no ocultas, en el orden pagos, ahorros, neto, con los nombres actuales; un punto oculto va como `None` (queda hueco: la plantilla ya tiene `dispBlanksAs="gap"`);
- si no queda ningún valor distinto de `None`, `_eliminar_forma(f)` y salir;
- después de `replace_data`, fijar el relleno de cada barra por clave con `series.format.fill` (python-pptx le da a la serie el formato por posición, no por nombre);
- llamar a `_serie_a_linea` solo si `neto` está visible, con su índice real.

En `_serie_a_linea`: si al sacar la serie el `barChart` queda sin ninguna, quitar el `barChart` (después de copiar sus `c:axId` al `lineChart`).

- [ ] **Step 4: Correr y ver que pasan**

Run: `.venv/Scripts/python -m pytest tests/test_exporte_ppt.py -q -p no:warnings`
Expected: todo PASS, incluido `test_graficos_nativos` sin modificarlo.

- [ ] **Step 5: Mirar la diapositiva en PowerPoint**

Generar un PPT con `series={"pagos"}, semestres={4}, puntos={("neto", 6)}` y otro con solo la línea, exportar la diapositiva 10 a imagen por COM (como `frontend/scripts/exportar-miniaturas.ps1`) en el directorio scratchpad y revisarlas.
Expected: abre sin pedir reparación; colores correctos; S4 ausente; línea cortada en S6.

---

### Task 2: La API recibe lo oculto

**Files:**
- Modify: `backend/api/main.py` (`PedidoPpt`, `exportar_ppt`)
- Test: `backend/tests/test_api.py`

**Interfaces:**
- Consumes: `OcultosFinanciacion` y `DatosPpt.ocultos_financiacion` (Task 1).
- Produces: campo opcional del pedido `grafico_financiacion: {"series": [..], "semestres": [..], "puntos": [{"serie": .., "semestre": ..}]}`, las tres listas con default vacío; el campo entero default `None`.

- [ ] **Step 1: Escribir los tests**

```python
def _pedir_ppt(entradas, grafico):
    datos = json.dumps({"entradas": entradas, "incluir_opciones": False, "grafico_financiacion": grafico})
    return cliente.post("/api/exportes/ppt", data={"datos": datos})


def _grafico_fin(contenido):
    from pptx import Presentation

    prs = Presentation(io.BytesIO(contenido))
    return next((f.chart for s in prs.slides for f in s.shapes if f.name == "GRAFICO:financiacion"), None)


def test_exportar_ppt_con_datos_ocultos():
    punto = {"serie": "neto", "semestre": 1}
    grafico = {"series": ["neto"], "semestres": [1, 1], "puntos": [punto, punto]}  # solapados y repetidos
    r = _pedir_ppt(PLECOR["entradas"], grafico)
    assert r.status_code == 200
    g = _grafico_fin(r.content)
    assert len(g.plots) == 1 and len(g.plots[0].series) == 2 and list(g.plots[0].categories)[0] == "S2"


@pytest.mark.parametrize(
    "grafico",
    [{"series": ["otra"]}, {"semestres": [0]}, {"semestres": [15]}, {"puntos": [{"serie": "pagos", "semestre": 15}]}],
)
def test_exportar_ppt_rechaza_ocultos_inexistentes(grafico):
    assert _pedir_ppt(PLECOR["entradas"], grafico).status_code == 422


def test_exportar_ppt_con_ocultos_y_sin_financiacion():
    entradas = {**PLECOR["entradas"], "financiacion": {**PLECOR["entradas"]["financiacion"], "porcentaje": 0}}
    r = _pedir_ppt(entradas, {"series": ["pagos"]})
    assert r.status_code == 200 and _grafico_fin(r.content) is None
```

- [ ] **Step 2: Correr y ver que fallan**

Run: `.venv/Scripts/python -m pytest tests/test_api.py -q -p no:warnings`
Expected: FAIL en los dos primeros (el campo hoy se ignora); el de 0 % ya pasa.

- [ ] **Step 3: Implementar**

Modelos pydantic `PuntoOculto` y `OcultosPedido` junto a `KitsOpcion`: serie como `Literal["pagos", "ahorros", "neto"]`, semestre con `Field(ge=1, le=2 * ANIOS_FINANCIACION)` (constante de `motor.calculo`). Convertir a `OcultosFinanciacion` (frozensets) y pasarlo como último argumento de `DatosPpt`.

- [ ] **Step 4: Correr toda la suite**

Run: `.venv/Scripts/python -m pytest -q -p no:warnings`
Expected: todo PASS (los 2 omitidos de siempre).

---

### Task 3: La app: grilla, gráfico y exportación

**Files:**
- Create: `frontend/src/lib/graficoFinanciacion.ts` (lógica pura), `frontend/src/components/EditorGraficoFinanciacion.tsx` (grilla)
- Modify: `frontend/src/lib/tipos.ts`, `lib/estado.ts` (`Borrador`), `lib/api.ts` (`exportarPpt`), `app/page.tsx`, `components/PasoResultados.tsx`, `components/Graficos.tsx` (`Marco`, `GraficoFinanciacion`), `components/SeccionPresentacion.tsx`

**Interfaces:**
- Consumes: el campo `grafico_financiacion` (Task 2).
- Produces:
  - `type SerieFinanciacion = "pagos" | "ahorros" | "neto"`
  - `interface OcultosFinanciacion { series: SerieFinanciacion[]; semestres: number[]; puntos: { serie: SerieFinanciacion; semestre: number }[] }`
  - `SIN_OCULTOS: OcultosFinanciacion`, `estaVisible(o, serie, semestre): boolean`, `alternarSerie(o, serie)`, `alternarSemestre(o, semestre)`, `alternarPunto(o, serie, semestre)` (las tres devuelven un `OcultosFinanciacion` nuevo)
  - `Borrador.ocultosFinanciacion?: OcultosFinanciacion`
  - `exportarPpt(e, { ..., graficoFinanciacion: OcultosFinanciacion })`
  - `GraficoFinanciacion({ r, ocultos, alCambiar })`

El proyecto no tiene tests de frontend y no se agrega un framework: se verifica con tipos, lint y prueba manual (spec).

- [ ] **Step 1: Estado y envío**

`page.tsx` guarda `ocultosFin` junto a `opcionesPpt`: inicia en `borrador?.ocultosFinanciacion ?? SIN_OCULTOS`, entra en `guardarBorrador` y vuelve a `SIN_OCULTOS` en `empezarNueva` y en `alExtraer`. No se toca al cambiar kits ni financiación. Pasa por `PasoResultados` a `GraficoFinanciacion` y a `SeccionPresentacion`, que lo manda en `exportarPpt` como `grafico_financiacion`.

- [ ] **Step 2: Gráfico filtrado**

En `GraficoFinanciacion`: filtrar los semestres ocultos (conservando `S{n}`), poner `null` en los puntos ocultos (sin `connectNulls`) y no renderizar la `Bar`/`Line` de una serie oculta. Sin ningún valor visible, mostrar en lugar del gráfico: "No queda ningún dato visible: la diapositiva 10 va a salir sin el gráfico." El subtítulo dice "primeros 7 años" solo si no hay semestres ocultos.

- [ ] **Step 3: Grilla**

`Marco` suma props opcionales para un botón en el encabezado, contenido debajo del gráfico y clases de la tarjeta. Botón "Editar gráfico" (con `aria-expanded`; si hay algo oculto, "Editar gráfico · hay datos ocultos"); abierto, la tarjeta usa `lg:col-span-2`.

`EditorGraficoFinanciacion({ ocultos, alCambiar })`: tabla con columnas S1 a S14, con scroll horizontal en pantallas angostas.
- Fila "Todos": casilla por semestre (`alternarSemestre`).
- Filas "Pagos", "Ahorros", "Ahorro neto acumulado": la casilla junto al nombre usa `alternarSerie`; cada celda, `alternarPunto`.
- Una celda de una serie o semestre ocultos va destildada y deshabilitada; su punto suelto se conserva y reaparece como estaba.
- Cada casilla lleva `aria-label` ("Pagos en S3", "Todo S3", "Línea Pagos").
- Botón "Restaurar todo" (`SIN_OCULTOS`), deshabilitado si no hay nada oculto.

- [ ] **Step 4: Tipos, lint y build**

Run: `cd frontend; npx tsc --noEmit; npm run lint; npm run build`
Expected: los tres sin errores. Revisar con `git status` que el build no deje archivos nuevos versionables.

- [ ] **Step 5: Prueba manual en el navegador**

Con la app levantada: ocultar una serie, un semestre y un punto; recargar (se mantienen); un borrador sin `ocultosFinanciacion` carga completo; "Restaurar todo"; "Nueva propuesta" limpia; descargar el PPT y comparar la diapositiva 10 con la pantalla.
Expected: coinciden. Si no hay navegador automatizable disponible, decirlo y pedirle esta prueba al usuario; no darla por hecha.
