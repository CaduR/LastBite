import { z } from "zod";

export const examples = {
  accepted: { label: "Marmitas lacradas", accepted: true, minutes: 120, reason: "Cenário sintético com lote disponível para distribuição." },
  rejected: { label: "Refeições com registro incompleto", accepted: false, minutes: 0, reason: "Cenário sintético sem informação suficiente para encaminhar o lote." },
} as const;

export const donationInput = z.object({
  example: z.enum(["accepted", "rejected"]),
  portions: z.number().int().min(1).max(120),
  delivery_mode: z.enum(["municipal_pickup", "self_delivery"]),
});

export type DonationInput = z.infer<typeof donationInput>;
export type Donation = DonationInput & { expiresAt: string };
export const donor = { name: "Cozinha Aurora", coordinates: [-46.657, -23.558] as [number, number] };
export const destinations = [
  { name: "Cozinha Comunitária Bela Vista", demand: 60, coordinates: [-46.649, -23.565] as [number, number] },
  { name: "Ponto Solidário Centro", demand: 120, coordinates: [-46.633, -23.551] as [number, number] },
];

export function canDeliver(expiresAt: string, dropoffAt: string) {
  return Date.parse(dropoffAt) <= Date.parse(expiresAt);
}
