import type { Metadata } from "next";
import Link from "next/link";
import RouteMap from "@/components/route-map";

export const metadata: Metadata = {
  title: "Rede pública de ajuda | LastBite",
  description: "Pesquise locais públicos de ajuda por cidade e consulte as fontes de cada instituição.",
};

export default function PublicNetworkPage() {
  return (
    <main className="operations-entry" id="main-content" tabIndex={-1}>
      <Link className="btn btn-secondary mb-5" href="/">LastBite</Link>
      <h1>Rede pública de ajuda</h1>
      <p className="mb-5">Pesquise qualquer cidade brasileira ou mova o mapa. Use os filtros para mostrar só os locais de ajuda que você procura.</p>
      <RouteMap publicOnly />
    </main>
  );
}
