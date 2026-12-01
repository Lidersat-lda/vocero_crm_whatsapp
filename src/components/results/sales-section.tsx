"use client";

import { useLocale, useTranslations } from "next-intl";
import type { SalesBlockDto } from "@/lib/analytics";
import { formatMoneyCents } from "@/lib/money";
import { Funnel } from "./funnel";
import { Section, Subhead } from "./section";
import { RateCard, StatCard } from "./stat-card";
import { TimeBars } from "./time-bars";

/** 019 — Ventas: los indicadores, la serie, el embudo y las pérdidas. */
export function SalesSection({
  data,
  loading,
  error,
  currency,
}: {
  data: SalesBlockDto | null;
  loading: boolean;
  error: string | null;
  currency: string;
}) {
  const t = useTranslations("results.sales");
  const tLoss = useTranslations("pipeline.loss");
  const locale = useLocale();
  const money = (c: number | null) => formatMoneyCents(c, currency) ?? "—";
  return (
    <Section
      id="ventas"
      title={t("title")}
      hint={t("hint")}
      loading={loading}
      error={error}
      hasData={!!data}
      empty={!!data?.empty}
      emptyText={t("empty")}
    >
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard
              label={t("statNewLeads")}
              value={String(data.kpis.newLeads.current)}
              compare={data.kpis.newLeads}
            />
            <StatCard
              label={t("statWon")}
              value={String(data.kpis.won.current)}
              compare={data.kpis.won}
            />
            <StatCard
              label={t("statWonMoney")}
              value={money(data.kpis.wonCents.current)}
              compare={data.kpis.wonCents}
            />
            <StatCard
              label={t("statLost")}
              value={String(data.kpis.lost.current)}
              compare={data.kpis.lost}
              inverted
            />
            <RateCard
              label={t("rateWin")}
              rate={data.kpis.winRate}
              unit={t("unitClosed")}
            />
            <StatCard
              label={t("statAvgTicket")}
              value={money(data.kpis.avgTicketCents)}
              hint={data.kpis.avgTicketCents === null ? t("avgTicketNone") : undefined}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <TimeBars
              title={t("seriesLeads")}
              unit={t("unitProspects")}
              points={data.series.map((s) => ({ bucket: s.bucket, value: s.newLeads }))}
              format={(v) => String(v)}
            />
            <TimeBars
              title={t("seriesWon")}
              unit={t("unitWonDeals")}
              points={data.series.map((s) => ({
                bucket: s.bucket,
                value: s.won,
                detail: s.wonCents > 0 ? money(s.wonCents) : undefined,
              }))}
              format={(v) => String(v)}
              emptyText={t("wonEmpty")}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <Subhead>{t("funnelTitle")}</Subhead>
              <Funnel steps={data.funnel} />
            </div>

            <div className="space-y-6">
              <div>
                <Subhead>{t("whereStuck")}</Subhead>
                {data.timing.length === 0 ? (
                  <p className="text-sm text-text-3">{t("notEnough")}</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="sr-only">
                      <tr>
                        <th scope="col">{t("colStage")}</th>
                        <th scope="col">{t("colAvgDays")}</th>
                        <th scope="col">{t("colMoves")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.timing.map((tm) => (
                        <tr key={tm.stageId ?? tm.name} className="border-b last:border-0">
                          <td className="py-1.5 pr-2">{tm.name}</td>
                          <td className="py-1.5 text-right tabular-nums">
                            {tm.avgDays === null ? "—" : t("days", { n: tm.avgDays })}
                          </td>
                          <td className="w-24 py-1.5 text-right text-xs text-text-3 tabular-nums">
                            {t("movAbbrev", { n: tm.sample })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {data.timeToWinDays !== null && (
                  <p className="mt-2 text-xs text-text-3">
                    {t.rich("timeToWin", {
                      days: data.timeToWinDays,
                      b: (chunks) => (
                        <strong className="font-semibold text-foreground">{chunks}</strong>
                      ),
                    })}
                  </p>
                )}
              </div>

              <div>
                <Subhead>{t("whyLost")}</Subhead>
                {data.lossReasons.length === 0 ? (
                  <p className="text-sm text-text-3">{t("lossEmpty")}</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="sr-only">
                      <tr>
                        <th scope="col">{t("colReason")}</th>
                        <th scope="col">{t("colDeals")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.lossReasons.map((r) => (
                        <tr key={r.reason} className="border-b last:border-0">
                          <td className="py-1.5 pr-2">
                            {r.reason === "sin_registro"
                              ? t("noLossReason")
                              : tLoss(`reason.${r.reason}`)}
                          </td>
                          <td className="py-1.5 text-right tabular-nums">{r.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>

          <div>
            <Subhead>{t("todayFunnel")}</Subhead>
            <p className="-mt-1 mb-2 text-xs text-text-3">{t("todayFunnelHint")}</p>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:max-w-xl">
              <StatCard label={t("statOpenMoney")} value={money(data.pipeline.openCents)} />
              <StatCard
                label={t("statWithoutAmount")}
                value={String(data.pipeline.withoutAmount)}
                hint={data.pipeline.withoutAmount > 0 ? t("withoutAmountHint") : undefined}
              />
            </div>
            {data.pipeline.otherCurrency > 0 && (
              <p className="mt-3 rounded-md border border-warning-soft bg-warning-tint px-3 py-2 text-xs text-warning-text">
                {t("otherCurrency", { n: data.pipeline.otherCurrency })}
              </p>
            )}
          </div>

          {data.completeFrom && (
            <p className="text-[11px] text-text-3">
              {t("completeFrom", {
                date: new Date(data.completeFrom).toLocaleDateString(locale, {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }),
              })}
            </p>
          )}
        </div>
      )}
    </Section>
  );
}
