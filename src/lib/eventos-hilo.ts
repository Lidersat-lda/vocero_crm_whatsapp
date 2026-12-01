/**
 * 054 — Los eventos que se pintan en el hilo (cambios de etapa y el traspaso a
 * una persona): el DTO y su texto. Puro, para probarlo sin servidor.
 */
import { LOSS_REASON_LABEL, type LossReason, type StageChangeSource } from "./types";

export type EventoHiloDto = {
  id: string;
  tipo: "etapa" | "traspaso";
  texto: string;
  createdAt: string;
};

/**
 * El texto de un evento se arma con el idioma del negocio: estos componedores
 * reciben un traductor (de `next-intl`, con claves completas) para que el hilo
 * salga en el idioma de la instancia. Puros y probables con un traductor falso.
 */
export type Traductor = (key: string, values?: Record<string, string | number>) => string;

/** Los motivos de traspaso que el panel del contacto sabe nombrar. */
const MOTIVOS_TRASPASO = ["cliente", "modelo", "error", "ventana", "hostilidad", "manual_reply"];

/** D1 — «Pasó a Interesado · por Ana», «Entró al embudo en Nuevo»… */
export function textoEventoEtapa(
  e: {
    fromStageName: string | null;
    toStageName: string;
    lossReason: LossReason | string | null;
    source: StageChangeSource | string;
    actorNombre: string | null;
  },
  t: Traductor
): string {
  const base =
    e.fromStageName === null
      ? t("threadEvents.enteredFunnel", { stage: e.toStageName })
      : t("threadEvents.movedTo", { stage: e.toStageName });
  const motivo =
    e.lossReason && e.lossReason in LOSS_REASON_LABEL
      ? ` · ${t(`pipeline.loss.reason.${e.lossReason}`)}`
      : "";
  const quien = e.actorNombre
    ? t("threadEvents.byActor", { actor: e.actorNombre })
    : e.source === "bot"
      ? t("threadEvents.byAgent")
      : "";
  return `${base}${motivo}${quien}`;
}

/** D1 — «La IA se pausó: el cliente pidió un humano». */
export function textoTraspaso(motivo: string | null, t: Traductor): string {
  if (!motivo || !MOTIVOS_TRASPASO.includes(motivo)) return t("threadEvents.aiPaused");
  const etiqueta = t(`inbox.contactPanel.handoff.${motivo}`);
  const minuscula = `${etiqueta.charAt(0).toLowerCase()}${etiqueta.slice(1)}`;
  return t("threadEvents.aiPausedReason", { reason: minuscula });
}
