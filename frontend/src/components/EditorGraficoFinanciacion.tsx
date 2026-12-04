"use client";

import { RotateCcw } from "lucide-react";
import {
  alternarPunto,
  alternarSemestre,
  alternarSerie,
  alternarTodasLasSeries,
  estaVisible,
  hayOcultos,
  SERIES_FINANCIACION,
  SIN_OCULTOS,
} from "@/lib/graficoFinanciacion";
import type { OcultosFinanciacion } from "@/lib/tipos";
import { Boton } from "./ui";

/** Grilla series × semestres: el título de la columna oculta un semestre, la fila una serie y la celda un punto. */
export function EditorGraficoFinanciacion({
  id,
  cantidad,
  ocultos,
  alCambiar,
}: {
  id: string;
  /** Cantidad de semestres del gráfico. */
  cantidad: number;
  ocultos: OcultosFinanciacion;
  alCambiar: (o: OcultosFinanciacion) => void;
}) {
  const semestres = Array.from({ length: cantidad }, (_, i) => i + 1);
  const algunasSeries = ocultos.series.length > 0 && ocultos.series.length < SERIES_FINANCIACION.length;
  const fila = "border-t border-borde";
  const rotulo = "whitespace-nowrap py-2 pr-3 text-left text-[13px] font-medium text-tinta-2";
  return (
    <div id={id} className="border-t border-borde px-5 py-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-tenue">Destildá lo que no quieras mostrar. Los números no cambian y el PowerPoint sale igual.</p>
        <Boton variante="fantasma" onClick={() => alCambiar(SIN_OCULTOS)} deshabilitado={!hayOcultos(ocultos)} icono={<RotateCcw aria-hidden />}>
          Restaurar todo
        </Boton>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr>
              <td />
              {semestres.map((s) => (
                <th key={s} scope="col" className="px-1.5 pb-2 text-center text-xs font-medium text-tinta-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={!ocultos.semestres.includes(s)}
                      onChange={() => alCambiar(alternarSemestre(ocultos, s))}
                      aria-label={`Semestre S${s}`}
                    />
                    S{s}
                  </label>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className={fila}>
              <th scope="row" className={rotulo}>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ocultos.series.length === 0}
                    ref={(el) => {
                      if (el) el.indeterminate = algunasSeries;
                    }}
                    onChange={() => alCambiar(alternarTodasLasSeries(ocultos))}
                    aria-label="Todas las series"
                  />
                  Todos
                </label>
              </th>
              <td colSpan={cantidad} />
            </tr>
            {SERIES_FINANCIACION.map(({ clave, nombre }) => (
              <tr key={clave} className={fila}>
                <th scope="row" className={rotulo}>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={!ocultos.series.includes(clave)}
                      onChange={() => alCambiar(alternarSerie(ocultos, clave))}
                      aria-label={`Línea ${nombre}`}
                    />
                    {nombre}
                  </label>
                </th>
                {semestres.map((s) => (
                  <td key={s} className="px-1.5 text-center">
                    <input
                      type="checkbox"
                      checked={estaVisible(ocultos, clave, s)}
                      disabled={ocultos.series.includes(clave) || ocultos.semestres.includes(s)}
                      onChange={() => alCambiar(alternarPunto(ocultos, clave, s))}
                      aria-label={`${nombre} en S${s}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
