"use client";

import { useEffect, useMemo, useState } from "react";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Geometry } from "geojson";

// Lightweight choropleth: world topology served from /geo/countries-110m.json (world-atlas,
// 110m resolution), no map library — d3-geo projects, we render plain SVG paths.
// `values` is keyed by the topology's English country names (world-atlas naming).
type CountryProps = { name: string };

const W = 960;
const H = 470;

export function WorldMap({ values, unit }: { values: Record<string, number>; unit: string }) {
  const [world, setWorld] = useState<FeatureCollection<Geometry, CountryProps> | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/geo/countries-110m.json")
      .then((r) => r.json())
      .then((topo: Topology<{ countries: GeometryCollection<CountryProps> }>) => {
        if (alive) setWorld(feature(topo, topo.objects.countries) as FeatureCollection<Geometry, CountryProps>);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const path = useMemo(() => {
    if (!world) return null;
    const projection = geoNaturalEarth1().fitSize([W, H], world);
    return geoPath(projection);
  }, [world]);

  const max = Math.max(1, ...Object.values(values));

  if (!world || !path) return <div className="h-64 w-full animate-pulse rounded-lg bg-muted" />;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Estimated web3 users by country">
      {world.features.map((f, i) => {
        const v = values[f.properties.name] ?? 0;
        // sqrt scale so mid-size countries stay visible next to the leader
        const t = v > 0 ? 0.15 + 0.85 * Math.sqrt(v / max) : 0;
        return (
          <path key={f.properties.name + i} d={path(f) ?? undefined}
            fill={v > 0 ? `rgba(51, 115, 246, ${t.toFixed(3)})` : "var(--muted)"}
            stroke="var(--border)" strokeWidth={0.5}>
            <title>{f.properties.name}: {v > 0 ? `${v.toLocaleString()} ${unit}` : "no data"}</title>
          </path>
        );
      })}
    </svg>
  );
}
