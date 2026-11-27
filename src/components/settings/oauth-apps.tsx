"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Copy, PlugZap, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type App = {
  id: string;
  clientName: string;
  redirectHost: string;
  user: { name: string; email: string };
  scopes: ("read" | "operate" | "configure")[];
  createdAt: string;
  lastUsedAt: string | null;
  requestCount: number;
};

const SCOPE_KEY: Record<App["scopes"][number], string> = {
  read: "scopeRead",
  operate: "scopeOperate",
  configure: "scopeConfigure",
};

/**
 * 069 — Las apps conectadas por OAuth (claude.ai, ChatGPT, Claude Code sin
 * llave). Cada una actúa como quien la autorizó; desconectarla es inmediato.
 */
export function OAuthApps({ origen }: { origen: string }) {
  const t = useTranslations("settings.oauth");
  const tc = useTranslations("common");
  const [apps, setApps] = useState<App[] | null>(null);
  const mcp = `${origen}/api/v1/mcp`;
  const [copiado, setCopiado] = useState(false);
  const fecha = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : t("never");

  const cargar = useCallback(async () => {
    const res = await fetch("/api/settings/oauth-apps").catch(() => null);
    if (!res?.ok) return;
    setApps(((await res.json()) as { apps: App[] }).apps);
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  async function desconectar(a: App) {
    if (!window.confirm(t("confirmDisconnect", { name: a.clientName }))) return;
    const res = await fetch(`/api/settings/oauth-apps/${a.id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) void cargar();
  }

  return (
    <Card id="mcp" data-testid="apps-conectadas" className="scroll-mt-4">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>
          {t("description")}
        </CardDescription>
        <div className="flex items-center gap-2 pt-1">
          <code className="min-w-0 flex-1 break-all rounded bg-subtle px-2 py-1.5 font-mono text-[12.5px]">
            {mcp || "/api/v1/mcp"}
          </code>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(mcp).catch(() => null);
              setCopiado(true);
            }}
          >
            <Copy className="h-4 w-4" /> {copiado ? t("copied") : t("copy")}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {apps === null ? (
          <p className="text-sm text-muted-foreground">{tc("loading")}</p>
        ) : apps.length === 0 ? (
          <p className="text-sm text-text-2">{t("empty")}</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {apps.map((a) => (
              <li key={a.id} className="flex items-start gap-3 px-3 py-2.5">
                <PlugZap className="mt-0.5 h-4 w-4 shrink-0 text-text-3" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {a.clientName} <span className="font-mono text-xs font-normal text-text-3">{a.redirectHost}</span>
                  </p>
                  <p className="text-xs text-text-2">
                    {t("connectedBy", { who: a.user.name || a.user.email, email: a.user.email, date: fecha(a.createdAt) })}
                  </p>
                  <p className="text-xs text-text-3">
                    {t("usageLine", { scopes: a.scopes.map((s) => t(SCOPE_KEY[s])).join(" · "), last: fecha(a.lastUsedAt), count: a.requestCount })}
                  </p>
                </div>
                <Button variant="ghost" size="icon" aria-label={t("disconnect", { name: a.clientName })} onClick={() => void desconectar(a)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
