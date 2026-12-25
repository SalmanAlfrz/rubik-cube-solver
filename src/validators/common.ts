import { z } from "zod";
import type { Messages } from "@/i18n/text";

/**
 * Schemas name the reason a value is refused. The API writes the message for it
 * in the reader's language, from `invalid` in src/i18n/messages.
 */
export const because = (reason: keyof Messages["invalid"]) => reason;

export const idSchema = z.uuid(because("data"));

/** Required text without spaces around it. */
export const text = (max: number) =>
  z
    .string(because("required"))
    .trim()
    .min(1, because("required"))
    .max(max, because("long"));

export const wholeNumber = (min: number, max: number) =>
  z.int(because("whole")).min(min, because("min")).max(max, because("max"));

/** Accepts some of the fields, but at least one. */
export const someOf = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) =>
  schema
    .partial()
    .refine((value) => Object.keys(value).length > 0, because("nothing"));
