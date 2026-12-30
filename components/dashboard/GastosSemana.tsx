"use client";

import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { formatSoles } from "@/lib/utils";
import type { PuntoSemana } from "@/lib/calc";

export function GastosSemana({ data }: { data: PuntoSemana[] }) {
  return (
    <Card accent="info">
      <h3 className="text-base font-semibold">Gastos por semana</h3>
      <p className="mt-1 text-sm text-muted">Monto gastado en las últimas 7 semanas. Cada semana empieza el lunes y termina el domingo.</p>
      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(17,17,17,0.12)" />
            <XAxis dataKey="semana" tick={{ fontSize: 10, fill: "#57534A" }} interval={0} angle={-28} textAnchor="end" height={58} axisLine={false} tickLine={false} />
            <YAxis width={84} tick={{ fontSize: 11, fill: "#57534A" }} axisLine={false} tickLine={false} tickFormatter={(value) => formatSoles(Number(value))} />
            <Tooltip formatter={(value) => formatSoles(Number(value))} />
            <Legend formatter={(value) => (value === "monto" ? "Monto (S/)" : "Tendencia")} wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="monto" name="monto" fill="#111111" radius={[4, 4, 0, 0]} barSize={22} isAnimationActive animationDuration={500} />
            <Line dataKey="monto" name="tendencia" stroke="#00C2B5" strokeWidth={2} dot={{ r: 3, fill: "#00C2B5" }} isAnimationActive animationDuration={500} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
