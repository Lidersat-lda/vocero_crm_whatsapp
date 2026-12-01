import { describe, expect, it } from "vitest";
import es from "../../messages/es.json";
import en from "../../messages/en.json";
import ptPT from "../../messages/pt-PT.json";
import { LOCALES, DEFAULT_LOCALE } from "@/i18n/routing";

/**
 * 069 — Paridad de catálogos i18n. `es` es la fuente de verdad: todo idioma
 * soportado debe tener EXACTAMENTE el mismo conjunto de claves. Una clave que
 * falte en un locale haría que next-intl pinte la clave cruda (p.ej.
 * `inbox.title`) en la UI de ese idioma. Este test rompe CI antes de llegar ahí.
 */

/** Aplana un objeto anidado a claves con puntos: { a: { b: 1 } } → ["a.b"]. */
function claves(obj: unknown, prefijo = ""): string[] {
  if (obj === null || typeof obj !== "object") return [prefijo];
  const o = obj as Record<string, unknown>;
  const salida: string[] = [];
  for (const k of Object.keys(o)) {
    const ruta = prefijo ? `${prefijo}.${k}` : k;
    salida.push(...claves(o[k], ruta));
  }
  return salida;
}

const catalogos: Record<string, unknown> = { es, en, "pt-PT": ptPT };
const clavesEs = new Set(claves(es));

describe("069 — paridad de catálogos i18n", () => {
  it("todos los locales soportados tienen archivo de catálogo", () => {
    for (const locale of LOCALES) {
      expect(catalogos[locale], `falta messages/${locale}.json`).toBeDefined();
    }
  });

  it("es es un catálogo no vacío (fuente de verdad)", () => {
    expect(clavesEs.size).toBeGreaterThan(0);
  });

  it("el locale por defecto existe como catálogo", () => {
    expect(catalogos[DEFAULT_LOCALE]).toBeDefined();
  });

  for (const locale of LOCALES) {
    if (locale === "es") continue;
    it(`${locale} tiene exactamente las mismas claves que es`, () => {
      const clavesLocale = new Set(claves(catalogos[locale]));
      const faltan = [...clavesEs].filter((k) => !clavesLocale.has(k));
      const sobran = [...clavesLocale].filter((k) => !clavesEs.has(k));
      expect(faltan, `claves que faltan en ${locale}`).toEqual([]);
      expect(sobran, `claves de más en ${locale} (no están en es)`).toEqual([]);
    });
  }
});
