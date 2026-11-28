"use client";

import { useTranslations } from "next-intl";
import { addDaysISO } from "@/lib/time/slots";
import { cn } from "@/lib/utils";

export type Range = { from: string; to: string };

/**
 * 019 — Selector de rango. Los atajos cubren casi todas las consultas reales;
 * las fechas sueltas están para la excepción. Todo se interpreta en la zona
 * del negocio del lado del servidor: aquí solo viajan fechas de calendario.
 */
export function RangePicker({
  value,
  onChange,
  today,
  timezone,
}: {
  value: Range;
  onChange: (r: Range) => void;
  /** `YYYY-MM-DD` de hoy en la zona del negocio. */
  today: string;
  timezone: string;
}) {
  const t = useTranslations("results.range");
  const atajos = shortcuts(today);
  const activo = atajos.find(
    (a) => a.range.from === value.from && a.range.to === value.to
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1" role="group" aria-label={t("period")}>
        {atajos.map((a) => (
          <button
            key={a.key}
            type="button"
            aria-pressed={activo?.key === a.key}
            onClick={() => onChange(a.range)}
            className={cn(
              "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              activo?.key === a.key
                ? "border-brand bg-brand-tint text-brand-text"
                : "text-text-2 hover:bg-accent hover:text-foreground"
            )}
          >
            {t(a.key)}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1.5 text-xs text-text-3">
        <input
          type="date"
          value={value.from}
          max={value.to}
          onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value })}
          className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
          aria-label={t("from")}
        />
        <span aria-hidden>{t("toSep")}</span>
        <input
          type="date"
          value={value.to}
          min={value.from}
          onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })}
          className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
          aria-label={t("to")}
        />
      </div>
      <span className="text-[11px] text-text-3">{t("daysOf", { tz: timezone })}</span>
    </div>
  );
}

/**
 * Los atajos se calculan sobre el "hoy" del NEGOCIO, que llega resuelto del
 * servidor: con la fecha del navegador, un dueño revisando de noche desde
 * otra zona pediría un rango que no es el suyo, y el servidor y el cliente
 * pintarían atajos distintos en el primer render.
 */
export function shortcuts(hoy: string): { key: string; range: Range }[] {
  const menos = (n: number) => addDaysISO(hoy, -n);
  const primeroDeMes = `${hoy.slice(0, 8)}01`;
  const finMesPasado = addDaysISO(primeroDeMes, -1);
  const iniMesPasado = `${finMesPasado.slice(0, 8)}01`;

  return [
    { key: "d7", range: { from: menos(6), to: hoy } },
    { key: "d30", range: { from: menos(29), to: hoy } },
    { key: "thisMonth", range: { from: primeroDeMes, to: hoy } },
    { key: "lastMonth", range: { from: iniMesPasado, to: finMesPasado } },
    { key: "d90", range: { from: menos(89), to: hoy } },
  ];
}

/** El rango por defecto: últimos 30 días. */
export function defaultRange(hoy: string): Range {
  return shortcuts(hoy)[1]!.range;
}
