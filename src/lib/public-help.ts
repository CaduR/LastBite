import { z } from "zod";

export type HelpArea = { name: string; lat: number; lon: number };
export type HelpPoint = { id: string; name: string; category: string; lat: number; lon: number; source: string; address?: string };
export const bauru: HelpArea = { name: "Bauru · São Paulo", lat: -22.3145, lon: -49.058 };

export const helpAreaCoordinates = z.object({
  lat: z.number().finite().min(-34).max(6),
  lon: z.number().finite().min(-74).max(-28),
});

export const bauruDirectory = "https://www2.bauru.sp.gov.br/smas/entidades.aspx";

const bauruHelpPoints: HelpPoint[] = [
  {
    id: "sesc-mesa-brasil-bauru",
    name: "Sesc Mesa Brasil Bauru",
    category: "Programa de doação de alimentos",
    lat: -22.32145,
    lon: -49.05422,
    address: "Av. Aureliano Cardia, 6-71 · Vila Cardia",
    source: "https://sescmesabrasil.sescsp.org.br/fale-conosco/",
  },
  // Endereços do cadastro municipal, cruzados com os pontos do OpenStreetMap.
  ...([
    ["way/382515107", "Sorri Bauru", "Av. Nações Unidas, 53-40 · Presidente Geisel", -22.3371264, -49.0297282],
    ["node/14369930101", "Legião Mirim de Bauru", "Av. Nuno de Assis, 13-50 · Jardim Santana", -22.311791, -49.0674488],
    ["way/1448322680", "Casa do Garoto dos Padres Rogacionistas", "Al. Cônego Aníbal Difrância, 10-04 · Parque Vista Alegre", -22.3000644, -49.0682959],
    ["way/1449331321", "Fundação Toledo – FUNDATO CITE", "Rua Lázaro Cleto, 1-43 · Parque Santa Cândida", -22.3270956, -49.1374879],
  ] as const).map(([id, name, address, lat, lon]) => ({
    id, name, address, lat, lon, category: "Organização social", source: bauruDirectory,
  })),
];

export function localHelpPoints(area: HelpArea): HelpPoint[] {
  return bauruHelpPoints.filter((point) => Math.abs(area.lat - point.lat) <= .14 && Math.abs(area.lon - point.lon) <= .16);
}

const feature = z.object({
  geometry: z.object({ coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]) }),
  properties: z.object({
    name: z.string().trim().min(1).max(160),
    osm_type: z.enum(["N", "W", "R"]),
    osm_id: z.number().int().positive(),
    osm_value: z.string().optional(),
    countrycode: z.string(),
    street: z.string().max(140).optional(),
    housenumber: z.string().max(20).optional(),
  }),
});
const types = { N: "node", W: "way", R: "relation" };

export function parseHelpPoints(payload: unknown, bounds: { south: number; west: number; north: number; east: number }): HelpPoint[] {
  const result = z.object({ features: z.array(z.unknown()) }).parse(payload);
  return result.features.flatMap((value) => {
    const place = feature.safeParse(value).data;
    if (!place) return [];
    const { name, osm_type, osm_id, osm_value, countrycode, street, housenumber } = place.properties;
    const [lon, lat] = place.geometry.coordinates;
    if (countrycode.toUpperCase() !== "BR" || lat < bounds.south || lat > bounds.north || lon < bounds.west || lon > bounds.east) return [];
    const category = /banco de alimentos/iu.test(name) ? "Banco de alimentos"
      : /cozinha (comunitária|solidária)/iu.test(name) ? "Cozinha comunitária"
        : /\b(CRAS|CREAS)\b/iu.test(name) ? "Assistência social"
          : (osm_value === "charity" || osm_value === "ngo") && !/abrigo|acolhimento/iu.test(name) ? "Organização social"
            : null;
    if (!category) return [];
    const path = `${types[osm_type]}/${osm_id}`;
    return [{ id: path, name, category, lat, lon, source: `https://www.openstreetmap.org/${path}`, address: [street, housenumber].filter(Boolean).join(", ") }];
  });
}
