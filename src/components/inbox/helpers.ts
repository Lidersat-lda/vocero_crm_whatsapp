/** Utilidades de presentación de la bandeja. */
import type { MessageDto, QuotedMessageDto } from "@/lib/types";

/** Traductor de `next-intl` (claves de un namespace), inyectado desde la UI. */
export type Traductor = (key: string, values?: Record<string, string | number>) => string;

export function formatTime(iso: string | null, locale: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString(locale, { day: "numeric", month: "short" });
}

/**
 * 024 — Plazos de días: «5 días», «1 día 3h», «7h 20m». `t` traduce la palabra
 * «día(s)» (namespace `duration`); las letras h/m son neutrales entre idiomas.
 */
export function formatRemainingLong(ms: number, t: Traductor): string {
  const totalH = Math.floor(ms / 3_600_000);
  const d = Math.floor(totalH / 24);
  if (d >= 2) return t("days", { n: d });
  if (d === 1) return t("dayWithHours", { h: totalH - 24 });
  return formatRemaining(ms);
}

export function formatRemaining(ms: number): string {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/** Los tipos de adjunto con etiqueta propia (namespace `media`). */
const MEDIA_KINDS = new Set([
  "image",
  "audio",
  "video",
  "document",
  "sticker",
  "location",
  "contacts",
  "template",
]);

/** La etiqueta de un adjunto; `t` es el traductor del namespace `media`. */
export function mediaLabel(type: string, t: Traductor): string {
  return t(MEDIA_KINDS.has(type) ? type : "other");
}

/** 008 — Tamaño humano de un adjunto. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * 028 — Los canales en una frase: «WhatsApp», «WhatsApp o Instagram»,
 * «WhatsApp, Instagram o Messenger». `o` es la conjunción del idioma.
 */
export function channelList(labels: readonly string[], o: string): string {
  if (labels.length <= 1) return labels[0] ?? "";
  return `${labels.slice(0, -1).join(", ")} ${o} ${labels[labels.length - 1]}`;
}

/**
 * 028 — El texto de la bandeja vacía, con los canales encendidos. `t` es el
 * traductor del namespace `inbox.list`.
 */
export function emptyInboxDescription(labels: readonly string[], t: Traductor): string {
  if (labels.length <= 1) return t("emptyDescOne");
  return t("emptyDescMany", { list: channelList(labels, t("channelOr")) });
}

/** `t` es el traductor del namespace `media`. */
export function previewText(preview: string | null, t: Traductor): string {
  if (!preview) return "";
  return MEDIA_KINDS.has(preview) ? `📎 ${t(preview)}` : preview;
}

/** 039 — La cita de un mensaje del hilo, para el compositor y la burbuja provisional. */
export function citaDe(m: MessageDto): QuotedMessageDto {
  return {
    id: m.id,
    direction: m.direction,
    type: m.type,
    text: m.text ?? m.media?.caption ?? null,
    mediaKind: m.media?.kind ?? null,
  };
}

/**
 * 039 — El renglón de texto de una cita: su texto, el tipo de adjunto, o que no
 * está. `t` es el traductor del namespace `media` (incluye `quotedMessage` y
 * `quotedUnavailable`).
 */
export function textoDeCita(cita: QuotedMessageDto, t: Traductor): string {
  if (cita.text) return cita.text;
  if (cita.mediaKind) return mediaLabel(cita.mediaKind, t);
  if (cita.type && cita.type !== "text") return mediaLabel(cita.type, t);
  return cita.id ? t("quotedMessage") : t("quotedUnavailable");
}
