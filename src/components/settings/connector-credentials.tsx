"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CONNECTOR_META, type ConnectorId } from "@/lib/agenda-connectors";

/**
 * 015 — Las credenciales de un conector externo.
 *
 * Se guardan por su cuenta, no con el botón de la pantalla: primero se validan
 * CONTRA EL PROVEEDOR y solo entonces tocan la base. Unas credenciales que no
 * sirven no llegan a guardarse — el mismo trato que el wizard de WhatsApp.
 *
 * Hacia fuera nunca vuelve un secreto: solo sus últimos 4 y el estado.
 */

type ExternalConnector = Exclude<ConnectorId, "enlace-fijo">;

type Field = {
  name: string;
  labelKey: string;
  placeholder?: string;
  secret?: boolean;
  helpKey?: string;
};

const FIELDS: Record<ExternalConnector, Field[]> = {
  zoom: [
    { name: "accountId", labelKey: "fieldAccountId", placeholder: "abc123..." },
    { name: "clientId", labelKey: "fieldClientId" },
    { name: "clientSecret", labelKey: "fieldClientSecret", secret: true },
  ],
  google: [
    { name: "clientId", labelKey: "fieldClientId", placeholder: "…apps.googleusercontent.com" },
    { name: "clientSecret", labelKey: "fieldClientSecret", secret: true },
    { name: "refreshToken", labelKey: "fieldRefreshToken", secret: true, helpKey: "helpRefreshToken" },
    { name: "calendarId", labelKey: "fieldCalendar", placeholder: "primary", helpKey: "helpCalendar" },
  ],
};

/** Las claves i18n de la ayuda por conector (título y pasos). */
const HELP_KEYS: Record<ExternalConnector, { titleKey: string; itemsKey: string }> = {
  zoom: { titleKey: "zoomTitle", itemsKey: "zoomItems" },
  google: { titleKey: "googleTitle", itemsKey: "googleItems" },
};

type Connection = {
  status: "connected" | "error";
  secretLast4: string | null;
  fields: Record<string, string>;
};

export function ConnectorCredentials({
  connector,
}: {
  connector: ExternalConnector;
}) {
  const t = useTranslations("settings.connector");
  const meta = CONNECTOR_META[connector];
  const fields = FIELDS[connector];
  const helpKeys = HELP_KEYS[connector];
  const helpItems = t.raw(helpKeys.itemsKey) as string[];

  const [connection, setConnection] = useState<Connection | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setConnection(null);
    setValues({});
    setMessage(null);
    void (async () => {
      const res = await fetch(`/api/settings/${connector}`).catch(() => null);
      if (!res?.ok) return;
      const data = (await res.json()) as { connection: Connection | null };
      setConnection(data.connection);
      if (data.connection) setValues({ ...data.connection.fields });
    })();
  }, [connector]);

  async function submit(mode: "test" | "save") {
    setBusy(true);
    setMessage(null);
    const url =
      mode === "test"
        ? `/api/settings/${connector}/test`
        : `/api/settings/${connector}`;
    const res = await fetch(url, {
      method: mode === "test" ? "POST" : "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(values),
    }).catch(() => null);
    setBusy(false);

    if (!res?.ok) {
      const data = (await res?.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setMessage({
        kind: "error",
        text: data?.error?.message ?? t("connectError", { label: meta.label }),
      });
      return;
    }
    if (mode === "test") {
      setMessage({ kind: "ok", text: t("testOk") });
      return;
    }
    const data = (await res.json()) as { connection: Connection };
    setConnection(data.connection);
    setMessage({ kind: "ok", text: t("connected", { label: meta.label }) });
  }

  async function disconnect() {
    setBusy(true);
    await fetch(`/api/settings/${connector}`, { method: "DELETE" }).catch(
      () => null
    );
    setBusy(false);
    setConnection(null);
    setValues({});
    setMessage(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title", { label: meta.label })}</CardTitle>
        <CardDescription>{t(helpKeys.titleKey)}.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="list-disc space-y-1 pl-5 text-xs text-text-2">
          {helpItems.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>

        {connection?.status === "error" && (
          <p className="rounded-sm border border-danger-soft bg-danger-tint px-3 py-2 text-sm text-danger-text">
            {t("errorRejected", { label: meta.label })}
          </p>
        )}

        <div className="space-y-3">
          {fields.map((f) => (
            <div key={f.name} className="space-y-1.5">
              <Label htmlFor={`${connector}-${f.name}`}>{t(f.labelKey)}</Label>
              <Input
                id={`${connector}-${f.name}`}
                type={f.secret ? "password" : "text"}
                value={values[f.name] ?? ""}
                placeholder={
                  f.secret && connection?.secretLast4
                    ? `•••• ${connection.secretLast4}`
                    : f.placeholder
                }
                onChange={(e) =>
                  setValues((v) => ({ ...v, [f.name]: e.target.value }))
                }
              />
              {f.helpKey && <p className="text-xs text-text-3">{t(f.helpKey)}</p>}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={() => submit("test")} disabled={busy}>
            {t("test")}
          </Button>
          <Button onClick={() => submit("save")} disabled={busy}>
            {connection ? t("update") : t("connect")}
          </Button>
          {connection && (
            <button
              type="button"
              onClick={disconnect}
              disabled={busy}
              className="text-sm text-text-3 hover:text-foreground"
            >
              {t("disconnect")}
            </button>
          )}
          {message && (
            <span
              className={
                message.kind === "ok"
                  ? "text-sm text-brand-text"
                  : "text-sm text-destructive"
              }
            >
              {message.text}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
