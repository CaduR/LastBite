import { z } from "zod";

export const examples = {
  accepted: { label: "Marmitas lacradas", accepted: true, minutes: 120, risk: "moderado", transport: "No cenário, usar embalagem lacrada e priorizar o transporte.", reason: "Cenário sintético com lote disponível para distribuição." },
  rejected: { label: "Refeições com registro incompleto", accepted: false, minutes: 0, risk: "alto", transport: "Bloquear encaminhamento no cenário.", reason: "Cenário sintético sem informação suficiente para encaminhar o lote." },
  express: { label: "Refeições quentes de demonstração", accepted: true, minutes: 50, risk: "alto", transport: "Encaminhar por rota expressa nesta simulação.", reason: "O cenário tem uma janela reduzida." },
  bakery: { label: "Pães embalados", accepted: true, minutes: 120, risk: "baixo", transport: "Usar embalagem fechada no cenário.", reason: "O cenário permite encaminhamento com janela maior." },
  produce: { label: "Hortifrúti em caixas", accepted: true, minutes: 110, risk: "baixo", transport: "Usar caixas separadas no cenário.", reason: "O lote está disponível para coleta programada na simulação." },
} as const;

export const donationInput = z.object({
  example: z.enum(["accepted", "rejected", "express", "bakery", "produce"]),
  portions: z.number().int().min(1).max(120),
  delivery_mode: z.enum(["municipal_pickup", "self_delivery"]),
  preferredDestination: z.number().int().min(0).max(3).optional(),
  donorIndex: z.number().int().min(0).max(5).optional(),
  scenarioId: z.uuid().optional(),
  description: z.string().trim().min(1).max(160).optional(),
  preparedAt: z.iso.datetime().optional(),
});

export type DonationInput = z.infer<typeof donationInput>;
export type Donation = DonationInput & { expiresAt: string };
export const donor = { name: "Cozinha Aurora", coordinates: [-46.657, -23.558] as [number, number] };
export const donors = [
  donor,
  { name: "Padaria Horizonte", coordinates: [-46.638, -23.544] as [number, number] },
  { name: "Mercado Primavera", coordinates: [-46.671, -23.553] as [number, number] },
  { name: "Restaurante Manjericão", coordinates: [-46.627, -23.561] as [number, number] },
  { name: "Hortifruti Ipê", coordinates: [-46.648, -23.576] as [number, number] },
  { name: "Cozinha Pinheiros", coordinates: [-46.69, -23.563] as [number, number] },
];
export const destinations = [
  { name: "Cozinha Comunitária Bela Vista", demand: 60, coordinates: [-46.649, -23.565] as [number, number] },
  { name: "Ponto Solidário Centro", demand: 120, coordinates: [-46.633, -23.551] as [number, number] },
  { name: "Rede Comunitária Oeste", demand: 90, coordinates: [-46.681, -23.57] as [number, number] },
  { name: "Cozinha Solidária Sul", demand: 75, coordinates: [-46.654, -23.585] as [number, number] },
];

export function canDeliver(expiresAt: string, dropoffAt: string) {
  return Date.parse(dropoffAt) <= Date.parse(expiresAt);
}
