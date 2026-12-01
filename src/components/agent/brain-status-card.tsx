"use client";

import { useTranslations } from "next-intl";
import { AlertTriangle, ArrowUpRight, Cable, Info, Power, Send, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  despachoFallando,
  externalBrainName,
  externalDown,
  haceCuanto,
  type BrainDispatchDto,
  type BrainHealthDto,
  type BrainRelayDto,
  type BrainStatusDto,
} from "@/lib/brain-status";
import { GUIA_DEL_PAR_URL } from "@/lib/guia-del-par";
import { cn } from "@/lib/utils";

/**
 * «Quién responde a tus clientes»: arriba de la pantalla del Agente.
 *
 * 036 — Vocero no trae agente: contesta el cerebro que se conecta al lado
 * (Nea u otro) y solo si el interruptor de esta página está encendido (el CRM
 * le despacha). Sin cerebro, Vocero es una bandeja manual: el aviso
 * `sin_cerebro` informa, no alarma. Con cerebro y el interruptor apagado,
 * `apagado` sí avisa: nadie contesta en automático.
 */

type Tone = "ok" | "warn" | "off";
type RowView = { tone: Tone; headline: string; detail: string | null };
type BrainT = (key: string, values?: Record<string, string | number>) => string;

const DOT: Record<Tone, string> = {
  ok: "bg-success",
  warn: "bg-warning",
  off: "bg-border-strong",
};

export function BrainStatusCard({
  status,
  now = Date.now(),
}: {
  status: BrainStatusDto;
  now?: number;
}) {
  const t = useTranslations("agent.brain");
  const lastSeenAt = status.external.lastSeenAt;

  return (
    <Card data-brain-card data-warning={status.warning ?? "ninguno"}>
      <CardHeader className="pb-4">
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>
          {t("description")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {status.warning === "sin_cerebro" && (
          <Callout tone="info" icon={Info} title={t("noBrainTitle")}>
            {t.rich("noBrainBody", { e: (chunks) => <Env>{chunks}</Env> })}
            <a
              href={GUIA_DEL_PAR_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 whitespace-nowrap font-medium text-brand-text underline underline-offset-2 hover:text-brand"
            >
              {t("howToConnect")}
              <ArrowUpRight aria-hidden className="h-3.5 w-3.5" strokeWidth={1.8} />
            </a>
          </Callout>
        )}
        {status.warning === "apagado" && (
          <Callout tone="warning" icon={AlertTriangle} title={t("offTitle")}>
            {t("offBody")}
          </Callout>
        )}

        <dl className="divide-y rounded-md border">
          <BrainRow
            id="external"
            icon={Cable}
            label={t("rowExternalLabel")}
            hint={t("rowExternalHint")}
            view={externalView(status, now, t)}
          />
          {(status.dispatch.host !== null || status.dispatch.problem !== null) && (
            <BrainRow
              id="dispatch"
              icon={Send}
              label={t("rowDispatchLabel")}
              hint={t("rowDispatchHint")}
              view={dispatchView(status.dispatch, now, t)}
            />
          )}
          <BrainRow
            id="switch"
            icon={Power}
            label={t("rowSwitchLabel")}
            hint={t("rowSwitchHint")}
            view={switchView(status, t)}
          />
        </dl>

        {lastSeenAt && (
          <p className="text-[11px] text-text-3">
            {t("lastCallNote")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function switchView(s: BrainStatusDto, t: BrainT): RowView {
  const headline = s.enabled ? t("on") : t("off");
  if (!s.dispatch.active) {
    return { tone: "off", headline, detail: t("switchNoBrain") };
  }
  if (!s.enabled) {
    return { tone: "warn", headline, detail: t("switchOff") };
  }
  if (externalDown(s)) {
    return { tone: "warn", headline, detail: t("switchDown") };
  }
  return { tone: "ok", headline, detail: t("switchOk") };
}

function externalView(s: BrainStatusDto, now: number, t: BrainT): RowView {
  const { keyConfigured, lastSeenAt, active, health } = s.external;
  const llamada = lastSeenAt
    ? t("lastCall", { ago: haceCuanto(lastSeenAt, now) })
    : t("noCalls");

  if (health?.reachable) {
    const name = externalBrainName(s);
    const parts = [
      name,
      t("online"),
      health.version && versionLabel(health.version),
      health.mode && t("modeLabel", { mode: health.mode }),
      health.relay && relayLabel(health.relay, t),
    ].filter(Boolean);
    return keyConfigured
      ? { tone: "ok", headline: capitalize(parts.join(" · ")), detail: `${capitalize(llamada)}.` }
      : {
          tone: "warn",
          headline: capitalize(parts.join(" · ")),
          detail: t("missingKey"),
        };
  }
  if (health?.problem === "config") {
    return {
      tone: "warn",
      headline: t("cantCheckStatus"),
      detail: `${t("configBadUrl")}${keyConfigured ? ` ${capitalize(llamada)}.` : ""}`,
    };
  }
  if (health) {
    const name = externalBrainName(s);
    return {
      tone: "warn",
      headline: capitalize(`${name ? `${name} · ` : ""}${t("notOnline")}`),
      detail: `${health.host} ${problemLabel(health, t)}.${
        keyConfigured ? ` ${capitalize(llamada)}.` : ""
      }`,
    };
  }
  if (keyConfigured) {
    return { tone: active ? "ok" : "off", headline: t("keyConfigured", { llamada }), detail: null };
  }
  return { tone: "off", headline: t("noBrainTitle"), detail: null };
}

function dispatchView(d: BrainDispatchDto, now: number, t: BrainT): RowView {
  const mientras = t("meanwhile");
  if (d.problem === "url") {
    return { tone: "warn", headline: t("cantDispatch"), detail: `${t("dispatchUrlBad")} ${mientras}` };
  }
  if (d.problem === "sin_llave") {
    return { tone: "warn", headline: t("cantDispatch"), detail: `${t("dispatchNoKey")} ${mientras}` };
  }
  const espera = d.pending > 0 ? ` ${t("waiting", { n: d.pending })}.` : "";
  if (d.lastFailure && despachoFallando(d)) {
    return {
      tone: "warn",
      headline: t("activeFailed", { host: d.host ?? "" }),
      detail: `${t("failedDetail", { detail: capitalize(d.lastFailure.detail), ago: haceCuanto(d.lastFailure.at, now) })}${espera}`,
    };
  }
  return {
    tone: "ok",
    headline: t("activeHost", { host: d.host ?? "" }),
    detail: d.lastDeliveredAt
      ? `${t("lastDelivered", { ago: haceCuanto(d.lastDeliveredAt, now) })}${espera}`
      : `${t("noneDispatched")}${espera}`,
  };
}

function versionLabel(v: string): string {
  return /^v/i.test(v) ? v : `v${v}`;
}

function relayLabel(r: BrainRelayDto, t: BrainT): string | null {
  if (r.pendientes === null) return null;
  const base = t("relay", { n: r.pendientes });
  if (r.pendientes > 0 && r.masViejoSegundos !== null && r.masViejoSegundos >= 60) {
    return t("relayOldest", { base, min: Math.floor(r.masViejoSegundos / 60) });
  }
  return base;
}

function problemLabel(h: BrainHealthDto, t: BrainT): string {
  switch (h.problem) {
    case "timeout":
      return t("probTimeout");
    case "status":
      return t("probStatus", { status: h.httpStatus ?? t("probStatusErr") });
    case "redirect":
      return t("probRedirect");
    case "invalid":
      return t("probInvalid");
    default:
      return t("probDefault");
  }
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function BrainRow({
  id,
  icon: Icon,
  label,
  hint,
  view,
}: {
  id: string;
  icon: LucideIcon;
  label: string;
  hint: string;
  view: RowView;
}) {
  return (
    <div
      data-brain-row={id}
      data-tone={view.tone}
      className="grid gap-1.5 p-3 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-4 sm:p-4"
    >
      <dt className="flex items-start gap-2.5">
        <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-text-3" strokeWidth={1.7} />
        <div className="min-w-0">
          <p className="text-sm font-medium">{label}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
      </dt>
      <dd className="flex min-w-0 items-start gap-2 pl-[26px] sm:pl-0">
        <span aria-hidden className={cn("mt-[7px] h-2 w-2 shrink-0 rounded-full", DOT[view.tone])} />
        <div className="min-w-0">
          <p className="break-words text-sm">{view.headline}</p>
          {view.detail && (
            <p className="mt-0.5 break-words text-xs text-muted-foreground">{view.detail}</p>
          )}
        </div>
      </dd>
    </div>
  );
}

function Callout({
  tone,
  icon: Icon,
  title,
  children,
}: {
  tone: "info" | "warning";
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="status"
      data-callout={tone}
      className={cn(
        "flex items-start gap-2.5 rounded-md border p-3",
        // Informativo en gris: una bandeja manual es un producto válido, no
        // un error que haya que corregir.
        tone === "info"
          ? "bg-subtle text-foreground"
          : "border-warning-soft bg-warning-tint text-warning-text"
      )}
    >
      <Icon
        aria-hidden
        className={cn("mt-0.5 h-4 w-4 shrink-0", tone === "info" && "text-text-3")}
        strokeWidth={1.8}
      />
      <div className="min-w-0 text-sm">
        <p className="font-semibold">{title}</p>
        <p className={cn("mt-0.5 leading-relaxed", tone === "info" && "text-text-2")}>{children}</p>
      </div>
    </div>
  );
}

/** El nombre de una variable, entero: partido a media palabra en el móvil no
 *  se puede copiar ni reconocer. */
function Env({ children }: { children: React.ReactNode }) {
  return <code className="whitespace-nowrap font-mono text-[0.92em]">{children}</code>;
}
