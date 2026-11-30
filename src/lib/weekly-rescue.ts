import { z } from "zod";
import { destinations, donationInput, donors } from "./demo";

export const weeklyTemplate = z.object({
  weekday: z.coerce.number().int().min(0).max(6),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  donorIndex: z.coerce.number().int().min(0).max(donors.length - 1),
  preferredDestination: z.coerce.number().int().min(0).max(destinations.length - 1),
  portions: donationInput.shape.portions,
  example: z.enum(["accepted", "bakery", "produce"]),
});

export type WeeklyTemplate = z.infer<typeof weeklyTemplate>;

export const weekdays = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

const localDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo", dateStyle: "short" });

export function occurrenceFor(template: WeeklyTemplate, now: number) {
  const date = localDate.format(now);
  return new Date(`${date}T00:00:00Z`).getUTCDay() === template.weekday ? date : undefined;
}
