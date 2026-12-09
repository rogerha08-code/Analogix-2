/*
 * MONEDA — Pesos dominicanos (RD$)
 * --------------------------------
 * La tienda trabaja en pesos dominicanos. Los catálogos base guardan sus precios en una unidad interna (USD)
 * que aquí se convierte a RD$ con una tasa fija; los precios que el administrador escribe en el panel ya van
 * directamente en RD$ y no dependen de esta tasa.
 *
 * Si algún día quieres cambiar TODOS los precios base de los catálogos de golpe, cambia este número.
 * (Referencia: tasa de venta del Banco Central ≈ RD$ 59.6 por US$ 1 a finales de sept. 2026.)
 */
export const USD_TO_DOP = 60;

/** Convierte un precio base del catálogo a pesos dominicanos (entero). */
export const toDop = (base: number) => Math.round(base * USD_TO_DOP);

/** Convierte pesos dominicanos a la unidad base que usan los catálogos. */
export const fromDop = (dop: number) => dop / USD_TO_DOP;

/** Formatea un monto que YA está en pesos dominicanos. */
export const formatDop = (dop: number, fractionDigits = 0) =>
  `RD$ ${dop.toLocaleString("es-DO", { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })}`;

/** Recibe el precio base del catálogo y lo muestra en pesos dominicanos. */
export const formatPrice = (base: number) => formatDop(toDop(base));
