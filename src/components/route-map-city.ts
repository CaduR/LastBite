export type CityFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    city?: string;
    state?: string;
    country?: string;
    countrycode?: string;
    osm_value?: string;
  };
};

export function isCityFeature(value: unknown): value is CityFeature {
  if (!value || typeof value !== "object") return false;
  const feature = value as Partial<CityFeature>;
  const coordinates = feature.geometry?.coordinates;
  const properties = feature.properties;
  if (!properties || typeof properties !== "object" ||
    !["name", "city", "state", "country", "countrycode", "osm_value"].every((key) =>
      !(key in properties) || typeof properties[key as keyof typeof properties] === "string",
    )) return false;
  return Boolean(
    Array.isArray(coordinates) &&
      coordinates.length >= 2 &&
      typeof coordinates[0] === "number" &&
      Number.isFinite(coordinates[0]) &&
      coordinates[0] >= -180 &&
      coordinates[0] <= 180 &&
      typeof coordinates[1] === "number" &&
      Number.isFinite(coordinates[1]) &&
      coordinates[1] >= -90 &&
      coordinates[1] <= 90,
  );
}

export function cityLabel(feature: CityFeature) {
  const name = feature.properties.name ?? feature.properties.city ?? "Cidade";
  const country = feature.properties.countrycode?.toLowerCase() === "br" ? "Brasil" : feature.properties.country;
  const detail = [feature.properties.state, country]
    .filter((part): part is string => Boolean(part))
    .filter((part, index, parts) => parts.indexOf(part) === index && part !== name)
    .join(" · ");
  return detail ? `${name} · ${detail}` : name;
}
