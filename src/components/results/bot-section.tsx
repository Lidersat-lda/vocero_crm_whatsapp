"use client";

import { useTranslations } from "next-intl";
import type { BotBlockDto } from "@/lib/analytics";
import { BarChart } from "./bar-chart";
import { Rate, Section, Subhead } from "./section";
import { RateCard, StatCard } from "./stat-card";

/**
 * 019 — El trabajo del agente: si contesta, qué tan rápido, cuándo pasa a un
 * humano y —con la agenda encendida— cómo salen las citas. Todo sobre las
 * conversaciones que empezaron en el periodo, sin las del Laboratorio.
 */
export function BotSection({
  data,
  loading,
  error,
  agenda,
}: {
  data: BotBlockDto | null;
  loading: boolean;
  error: string | null;
  /** 015 — Sin la bandera AGENDA no se habla de citas en ningún lado. */
  agenda: boolean;
}) {
  const t = useTranslations("results.bot");
  return (
    <Section
      id="agente"
      title={t("title")}
      hint={agenda ? t("hintAgenda") : t("hintNoAgenda")}
      loading={loading}
      error={error}
      hasData={!!data}
      empty={!!data?.empty}
      emptyText={t("empty")}
    >
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
            <StatCard label={t("statNew")} value={String(data.conversations)} />
            <RateCard
              label={t("rateReplied")}
              rate={data.aiReplyRate}
              unit={t("unitWithClientMsg")}
            />
            <StatCard
              label={t("statFirstResponse")}
              value={
                data.firstResponseSeconds === null
                  ? "—"
                  : formatSegundos(data.firstResponseSeconds)
              }
              hint={
                data.firstResponseSample === 0
                  ? t("firstNone")
                  : t("firstMedian", { n: data.firstResponseSample })
              }
            />
            <RateCard
              label={t("rateHandoff")}
              rate={data.handoffRate}
              unit={t("unitConversations")}
            />
          </div>

          {agenda && data.sessions && (
            <div>
              <Subhead>{t("appointments")}</Subhead>
              {data.sessions.booked === 0 ? (
                <p className="text-sm text-text-3">{t("noAppointments")}</p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5">
                  <StatCard
                    label={t("statAppointments")}
                    value={String(data.sessions.booked)}
                    hint={pendientes(data.sessions, t)}
                  />
                  <StatCard label={t("statDone")} value={String(data.sessions.done)} />
                  <StatCard label={t("statNoShow")} value={String(data.sessions.noShow)} />
                  <StatCard label={t("statCancelled")} value={String(data.sessions.cancelled)} />
                  <RateCard
                    label={t("rateAttendance")}
                    rate={data.sessions.showRate}
                    unit={t("unitWithOutcome")}
                  />
                </div>
              )}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <Subhead>{t("whyHandoff")}</Subhead>
              <BarChart items={data.handoffs} emptyText={t("handoffEmpty")} />
            </div>

            <div>
              <Subhead>{t("ficha")}</Subhead>
              {data.fichaCoverage === null ? (
                // `null` NO es 0 %: es que el agente de esta instancia no escribe
                // ficha. Enseñar 0 % sería acusarlo de no hacer algo que nunca se
                // le pidió.
                <p className="text-sm text-text-3">
                  {t.rich("fichaNull", {
                    code: (chunks) => <code className="font-mono text-xs">{chunks}</code>,
                  })}
                </p>
              ) : (
                <>
                  <p className="text-sm">
                    <Rate rate={data.fichaCoverage} unit={t("unitNewContacts")} />
                  </p>
                  <p className="mt-1 text-xs text-text-3">{t("fichaHint")}</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

/** Las citas del periodo que todavía no tienen desenlace (siguen agendadas). */
function pendientes(
  s: NonNullable<BotBlockDto["sessions"]>,
  t: ReturnType<typeof useTranslations<"results.bot">>
): string | undefined {
  const n = s.booked - s.done - s.noShow - s.cancelled;
  if (n <= 0) return undefined;
  return t("pending", { n });
}

/** Segundos en algo que se lee de un vistazo. */
export function formatSegundos(s: number): string {
  if (s < 60) return `${Math.round(s)} s`;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  return `${Math.round((s / 3600) * 10) / 10} h`;
}
