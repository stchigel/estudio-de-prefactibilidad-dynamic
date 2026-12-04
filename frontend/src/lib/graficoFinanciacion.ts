// Qué se muestra del gráfico de financiamiento. Solo oculta: los números nunca cambian.
import type { OcultosFinanciacion, SerieFinanciacion } from "./tipos";

export const SERIES_FINANCIACION: { clave: SerieFinanciacion; nombre: string; color: string }[] = [
  { clave: "pagos", nombre: "Pagos", color: "var(--serie-1)" },
  { clave: "ahorros", nombre: "Ahorros", color: "var(--serie-2)" },
  { clave: "neto", nombre: "Ahorro neto acumulado", color: "var(--tinta)" },
];

export const SIN_OCULTOS: OcultosFinanciacion = { series: [], semestres: [], puntos: [] };

const alternar = <T>(lista: T[], valor: T): T[] =>
  lista.includes(valor) ? lista.filter((x) => x !== valor) : [...lista, valor];

export function estaVisible(o: OcultosFinanciacion, serie: SerieFinanciacion, semestre: number): boolean {
  return (
    !o.series.includes(serie) &&
    !o.semestres.includes(semestre) &&
    !o.puntos.some((p) => p.serie === serie && p.semestre === semestre)
  );
}

export const hayOcultos = (o: OcultosFinanciacion): boolean => o.series.length + o.semestres.length + o.puntos.length > 0;

/** Casilla "Todos": gobierna las filas (series). Con alguna apagada las prende todas; si no, las apaga. */
export const alternarTodasLasSeries = (o: OcultosFinanciacion): OcultosFinanciacion => ({
  ...o,
  series: o.series.length ? [] : SERIES_FINANCIACION.map((s) => s.clave),
});

export const alternarSerie = (o: OcultosFinanciacion, serie: SerieFinanciacion): OcultosFinanciacion => ({
  ...o,
  series: alternar(o.series, serie),
});

export const alternarSemestre = (o: OcultosFinanciacion, semestre: number): OcultosFinanciacion => ({
  ...o,
  semestres: alternar(o.semestres, semestre),
});

export function alternarPunto(o: OcultosFinanciacion, serie: SerieFinanciacion, semestre: number): OcultosFinanciacion {
  const resto = o.puntos.filter((p) => p.serie !== serie || p.semestre !== semestre);
  return { ...o, puntos: resto.length < o.puntos.length ? resto : [...o.puntos, { serie, semestre }] };
}
