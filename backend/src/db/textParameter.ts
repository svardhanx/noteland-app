import { sql, type SQL } from "drizzle-orm";

/**
 * Uses a bound value for inputs the original text columns passed on to LibSQL.
 * @param value - The incoming value after the endpoint's required-field check.
 * @returns Text, or a bound parameter whose coercion or rejection is handled by LibSQL.
 */
export function textParameter(value: unknown): string | SQL {
  if (typeof value === "string") return value;
  return sql`${sql.param(value)}`;
}
