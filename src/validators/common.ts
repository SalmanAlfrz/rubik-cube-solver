import { z } from "zod";

export const idSchema = z.uuid("Data ini tidak ditemukan.");

/** Required text without spaces around it. */
export const text = (label: string, max: number) =>
  z
    .string(`${label} belum diisi.`)
    .trim()
    .min(1, `${label} belum diisi.`)
    .max(max, `${label} paling panjang ${max} karakter.`);

export const wholeNumber = (label: string, min: number, max: number) =>
  z
    .int(`${label} harus berupa angka bulat.`)
    .min(min, `${label} paling kecil ${min}.`)
    .max(max, `${label} paling besar ${max}.`);

/** Accepts some of the fields, but at least one. */
export const someOf = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) =>
  schema
    .partial()
    .refine((value) => Object.keys(value).length > 0, "Tidak ada yang diubah.");
