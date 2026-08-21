import { z } from "zod";

export const filterConditionEnum = z.enum([
  "equals",
  "notEquals",
  "contains",
  "greaterThan",
  "lessThan",
  "before",
  "after",
  "is",
]);

export const fieldTypeEnum = z.enum([
  "string",
  "number",
  "boolean",
  "date",
]);

export const filterSchema = z.object({
  fieldId: z.string().min(1),

  fieldType: fieldTypeEnum,

  condition: filterConditionEnum,

  value: z.any(),
});

export const leadQueryBodySchema = z.object({
  q: z.string().optional(),

  logic: z.enum(["AND", "OR"]).default("AND"),

  filters: z.array(filterSchema).default([]),
});

export const leadQueryParamsSchema = z.object({
  page: z.coerce.number().min(1).default(1),

  limit: z.coerce.number().min(1).max(100).default(20),

  sortBy: z
    .enum([
      "createdAt",
      "followUpDate",
    ])
    .default("createdAt"),

  sortDirection: z
    .enum(["asc", "desc"])
    .default("desc"),
});