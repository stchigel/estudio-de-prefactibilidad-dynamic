"use client";

import { SlidersHorizontal } from "lucide-react";
import { useId, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt } from "@/lib/estado";
import { estaVisible, hayOcultos, SERIES_FINANCIACION } from "@/lib/graficoFinanciacion";
import type { OcultosFinanciacion, Resultado } from "@/lib/tipos";
import { EditorGraficoFinanciacion } from "./EditorGraficoFinanciacion";
import { Boton } from "./ui";

const EJE = { stroke: "var(--eje)", tick: { fill: "var(--tenue)", fontSize: 12 }, tickLine: false };
const GRILLA = <CartesianGrid stroke="var(--borde)" strokeWidth={1} vertical={false} />;
const TOOLTIP = {
  contentStyle: {
    background: "var(--superficie)",
    border: "1px solid var(--borde)",
    borderRadius: 8,
    color: "var(--tinta)",
    fontSize: 13,
    boxShadow: "0 4px 12px rgb(0 0 0 / 0.12)",
    padding: "8px 10px",
  },
  labelStyle: { color: "var(--tinta)", fontWeight: 600 },
  itemStyle: { color: "var(--tinta-2)" },
  cursor: { fill: "var(--borde)", opacity: 0.4 },
};
// El texto de la leyenda va en tinta neutra; el color lo lleva solo el marcador.
const LEYENDA = {
  wrapperStyle: { fontSize: 13 },
  iconType: "square" as const,
  iconSize: 10,
  itemSorter: null,
  formatter: (valor: string) => <span style={{ color: "var(--tinta-2)" }}>{valor}</span>,
};
const miles = (v: number) => (Math.abs(v) >= 1000 ? `${fmt.n(v / 1000)} k` : fmt.n(v));

function Marco({
  titulo,
  descripcion,
  accion,
  pie,
  clase = "",
  children,
}: {
  titulo: string;
  descripcion: string;
  accion?: React.ReactNode;
  pie?: React.ReactNode;
  clase?: string;
  children: React.ReactNode;
}) {
  return (
    <figure className={`flex min-w-0 flex-col rounded-xl border border-borde bg-superficie ${clase}`}>
      <figcaption className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-borde px-5 py-2.5">
        <span className="flex min-w-0 flex-1 basis-56 flex-col">
          <span className="text-[15px] font-semibold text-tinta">{titulo}</span>
          <span className="text-xs text-tenue">{descripcion}</span>
        </span>
        {accion}
      </figcaption>
      <div className="h-72 px-3 pb-3 pt-4">{children}</div>
      {pie}
    </figure>
  );
}

export function GraficoMensual({ r }: { r: Resultado }) {
  const datos = r.mensual.map((m) => ({ mes: m.mes, Consumo: m.consumo_kwh, Generación: m.generacion_kwh }));
  return (
    <Marco titulo="Consumo vs. generación" descripcion="kWh por mes">
      <ResponsiveContainer>
        <BarChart data={datos} barGap={2} barCategoryGap="20%">
          {GRILLA}
          <XAxis dataKey="mes" {...EJE} />
          <YAxis {...EJE} axisLine={false} tickFormatter={miles} width={48} />
          <Tooltip {...TOOLTIP} formatter={(v) => `${fmt.entero(Number(v))} kWh`} />
          <Legend {...LEYENDA} />
          <Bar dataKey="Consumo" fill="var(--serie-1)" radius={[4, 4, 0, 0]} maxBarSize={18} />
          <Bar dataKey="Generación" fill="var(--serie-2)" radius={[4, 4, 0, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </Marco>
  );
}

export function GraficoRoi({ r }: { r: Resultado }) {
  // El eje llega unos años más allá del repago de cada caso, no a un 25 fijo.
  const anios = r.anios_curva_roi;
  const datos = r.curva_roi.slice(0, anios).map((capital, i) => ({ anio: i + 1, capital }));
  const paso = anios <= 10 ? 1 : anios <= 16 ? 2 : 5;
  const marcas = Array.from({ length: Math.floor((anios - 1) / paso) + 1 }, (_, i) => 1 + i * paso);
  return (
    <Marco
      titulo="Retorno de la inversión"
      descripcion={`Capital acumulado en U$D · recupera en ${fmt.anios(r.roi_anios)}`}
    >
      <ResponsiveContainer>
        <LineChart data={datos}>
          {GRILLA}
          <XAxis dataKey="anio" type="number" domain={[1, anios]} ticks={marcas} {...EJE} />
          <YAxis {...EJE} axisLine={false} tickFormatter={miles} width={56} />
          <Tooltip
            {...TOOLTIP}
            cursor={{ stroke: "var(--eje)" }}
            labelFormatter={(v) => `Año ${v}`}
            formatter={(v) => [fmt.usd(Number(v)), "Capital"]}
          />
          <ReferenceLine y={0} stroke="var(--tinta-2)" />
          {r.roi_anios != null && r.roi_anios <= anios && (
            <ReferenceLine
              x={r.roi_anios}
              stroke="var(--tenue)"
              strokeDasharray="4 4"
              label={{ value: "repago", position: "insideTopRight", fill: "var(--tinta-2)", fontSize: 12 }}
            />
          )}
          <Line dataKey="capital" stroke="var(--serie-1)" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </Marco>
  );
}

export function GraficoFinanciacion({
  r,
  ocultos,
  alCambiar,
}: {
  r: Resultado;
  ocultos: OcultosFinanciacion;
  alCambiar: (o: OcultosFinanciacion) => void;
}) {
  const [editando, setEditando] = useState(false);
  const idEditor = useId();
  const f = r.financiacion;
  const valores = { pagos: f.pagos_semestrales, ahorros: f.ahorros_semestrales, neto: f.ahorro_neto_acumulado_semestral };
  const semestres = f.pagos_semestrales.map((_, i) => i + 1).filter((s) => !ocultos.semestres.includes(s));
  const series = SERIES_FINANCIACION.filter((x) => !ocultos.series.includes(x.clave));
  // Por semestre: pagos y ahorros en barras, ahorro neto acumulado en línea. Un punto oculto queda como hueco.
  const datos = semestres.map((s) => ({
    semestre: `S${s}`,
    ...Object.fromEntries(series.map((x) => [x.nombre, estaVisible(ocultos, x.clave, s) ? valores[x.clave][s - 1] : null])),
  }));
  const hayDatos = series.some((x) => semestres.some((s) => estaVisible(ocultos, x.clave, s)));
  const periodo = ocultos.semestres.length ? "U$D por semestre" : "U$D por semestre, primeros 7 años";
  return (
    <Marco
      titulo="Financiamiento: pagos vs. ahorros"
      descripcion={`${periodo} · el ahorro neto (ahorros − pagos) acumulado va en línea`}
      clase={editando ? "lg:col-span-2" : ""}
      accion={
        <Boton
          variante="secundario"
          onClick={() => setEditando(!editando)}
          expandido={editando}
          controla={editando ? idEditor : undefined}
          icono={<SlidersHorizontal aria-hidden />}
          titulo={hayOcultos(ocultos) ? "Hay datos ocultos" : undefined}
        >
          Editar gráfico{hayOcultos(ocultos) ? " · hay ocultos" : ""}
        </Boton>
      }
      pie={editando && <EditorGraficoFinanciacion id={idEditor} cantidad={f.pagos_semestrales.length} ocultos={ocultos} alCambiar={alCambiar} />}
    >
      {hayDatos ? (
        <ResponsiveContainer>
          {/* La clave rearma el gráfico al cambiar las series: así barras y leyenda conservan su orden. */}
          <ComposedChart key={series.map((x) => x.clave).join()} data={datos} barGap={2} barCategoryGap="25%">
            {GRILLA}
            <XAxis dataKey="semestre" {...EJE} />
            <YAxis {...EJE} axisLine={false} tickFormatter={miles} width={48} />
            <Tooltip {...TOOLTIP} formatter={(v) => fmt.usd(Number(v))} />
            <Legend {...LEYENDA} />
            {series.map((x) =>
              x.clave === "neto" ? (
                <Line key={x.clave} dataKey={x.nombre} stroke={x.color} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              ) : (
                <Bar key={x.clave} dataKey={x.nombre} fill={x.color} radius={[4, 4, 0, 0]} maxBarSize={20} />
              ),
            )}
          </ComposedChart>
        </ResponsiveContainer>
      ) : (
        <p className="flex h-full items-center justify-center px-6 text-center text-sm text-tinta-2">
          No queda ningún dato visible: la diapositiva 10 va a salir sin el gráfico.
        </p>
      )}
    </Marco>
  );
}
