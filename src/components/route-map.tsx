"use client";

import { useEffect, useRef } from "react";

export default function RouteMap({ points }: { points: [number, number][] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context || points.length < 2) return;
    const { width, height } = element;
    const lons = points.map(([lon]) => lon);
    const lats = points.map(([, lat]) => lat);
    const west = Math.min(...lons);
    const south = Math.min(...lats);
    const horizontal = Math.max(...lons) - west;
    const vertical = Math.max(...lats) - south;
    const scale = Math.min((width - 100) / Math.max(horizontal, 0.00001), (height - 90) / Math.max(vertical, 0.00001));
    const project = ([lon, lat]: [number, number]): [number, number] => [
      width / 2 + (lon - west - horizontal / 2) * scale,
      height / 2 - (lat - south - vertical / 2) * scale,
    ];
    context.clearRect(0, 0, width, height);
    context.beginPath();
    const [start, ...rest] = points.map(project);
    context.moveTo(...start);
    for (const point of rest) context.lineTo(...point);
    context.strokeStyle = "#047857";
    context.lineWidth = 5;
    context.lineJoin = "round";
    context.stroke();
    for (const [label, point] of [["Origem", start], ["Destino", rest[rest.length - 1]]] as const) {
      context.beginPath();
      context.arc(...point, 7, 0, 2 * Math.PI);
      context.fillStyle = "#064e3b";
      context.fill();
      context.font = "bold 16px sans-serif";
      context.textAlign = "center";
      context.fillText(label, point[0], point[1] - 13);
    }
  }, [points]);
  return <figure>
    <canvas ref={canvas} width={640} height={300} role="img" aria-label="Traçado da origem até o ponto de entrega" className="w-full max-w-2xl rounded-xl bg-emerald-50" />
    <figcaption className="mt-1 text-sm">Traçado da rota entre os pontos sintéticos.</figcaption>
  </figure>;
}
