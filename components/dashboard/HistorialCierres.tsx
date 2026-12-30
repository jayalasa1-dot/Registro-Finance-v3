"use client";

import { useState } from "react";
import { Download, FileImage } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { descargarCierreExcel } from "@/lib/excel";
import { etiquetaPeriodo } from "@/lib/periodo";
import type { CierreMensual, MovimientoCierre } from "@/lib/types";
import { formatSoles } from "@/lib/utils";

export function HistorialCierres({
  actual,
  cierres,
  onVerComprobante,
}: {
  actual: CierreMensual;
  cierres: CierreMensual[];
  onVerComprobante?: (path: string, titulo: string) => void;
}) {
  const [activo, setActivo] = useState<string | null>(cierres[0]?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const seleccionado = cierres.find((cierre) => cierre.id === activo) ?? null;

  async function descargar(cierre: CierreMensual) {
    setError(null);
    try {
      await descargarCierreExcel(cierre);
    } catch {
      setError("No se pudo generar el Excel.");
    }
  }

  return (
    <div className="space-y-4">
      <Card accent="warning">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">Resumen de {etiquetaPeriodo(actual)}</h3>
            <p className="mt-1 text-sm text-muted">Descarga el Excel cuando quieras. Siempre usa los ingresos, gastos y movimientos registrados hasta este momento.</p>
          </div>
          <Button onClick={() => void descargar(actual)}>
            <Download className="h-4 w-4" /> Descargar Excel
          </Button>
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <Dato label="Ingreso base" valor={formatSoles(actual.ingreso_base)} />
          <Dato label="Ingresos adicionales" valor={formatSoles(actual.ingresos_adicionales)} />
          <Dato label="Total gastado" valor={formatSoles(actual.total_gastado)} />
          <Dato label="Ahorro real" valor={formatSoles(actual.ahorro_real)} />
        </dl>
        <MovimientosAdicionales movimientos={actual.movimientos} onVerComprobante={onVerComprobante} />
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      </Card>
      <Card>
        <h3 className="text-base font-semibold">Historial de cierres</h3>
        <p className="mt-1 text-sm text-muted">Los meses ya cerrados conservan la foto de ese cierre y también se descargan en Excel.</p>
        {cierres.length === 0 && <p className="mt-4 text-sm text-muted">Todavía no hay meses cerrados.</p>}
        <ul className="mt-4 space-y-2">
          {cierres.map((cierre) => (
            <li key={cierre.id}>
              <button
                type="button"
                onClick={() => setActivo(cierre.id)}
                className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm transition-colors ${
                  cierre.id === activo
                    ? "bg-[#111111] text-white"
                    : "border border-[#111111]/10 bg-white/55 text-[#111111] hover:bg-white/80"
                }`}
              >
                <span className="font-medium">{etiquetaPeriodo(cierre)}</span>
                <span className="tabular-nums">Ahorro {formatSoles(cierre.ahorro_real)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
      {seleccionado && (
        <Card accent="success">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold">{etiquetaPeriodo(seleccionado)}</h3>
              <p className="mt-1 text-sm text-muted">Instantánea guardada al cerrar el mes.</p>
            </div>
            <Button variant="outline" onClick={() => void descargar(seleccionado)}>
              <Download className="h-4 w-4" /> Descargar Excel
            </Button>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <Dato label="Ingreso base" valor={formatSoles(seleccionado.ingreso_base)} />
            <Dato label="Ingresos adicionales" valor={formatSoles(seleccionado.ingresos_adicionales)} />
            <Dato label="Ajuste de cierre" valor={formatSoles(seleccionado.ajuste)} />
            <Dato label="Total de ingresos" valor={formatSoles(seleccionado.total_ingresos)} />
            <Dato label="Total gastado" valor={formatSoles(seleccionado.total_gastado)} />
            <Dato label="Ahorro real" valor={formatSoles(seleccionado.ahorro_real)} />
          </dl>
          <MovimientosAdicionales movimientos={seleccionado.movimientos} onVerComprobante={onVerComprobante} />
          {error && <p className="mt-3 text-sm text-danger">{error}</p>}
        </Card>
      )}
    </div>
  );
}

function MovimientosAdicionales({
  movimientos,
  onVerComprobante,
}: {
  movimientos: MovimientoCierre[];
  onVerComprobante?: (path: string, titulo: string) => void;
}) {
  const relevantes = movimientos.filter(
    (item) => item.tipo === "gasto" && (item.usa_ingreso_adicional || Boolean(item.imagen_url))
  );
  if (relevantes.length === 0) return null;
  return (
    <div className="mt-4 border-t border-border/70 pt-3">
      <p className="text-xs font-medium text-muted">Gastos con comprobante o ingreso adicional</p>
      <ul className="mt-2 space-y-2">
        {relevantes.map((item, idx) => {
          const delAdic = Number(item.del_adicional) || 0;
          const delSaldo = Number(item.del_saldo) || 0;
          return (
            <li
              key={`${item.fecha ?? ""}-${item.hora ?? ""}-${idx}`}
              className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#111111]/8 bg-white/60 px-3 py-2 text-xs"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-[#111111]">{item.detalle || item.destinatario || "Gasto"}</span>
                  {item.usa_ingreso_adicional && (
                    <Badge className="border border-[#FDE047] bg-[#FEF9C3] text-[#854D0E]">
                      Ingreso adicional
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-muted">
                  {item.imagen_url && onVerComprobante && (
                    <button
                      type="button"
                      aria-label="Ver comprobante"
                      title="Ver comprobante"
                      onClick={() => onVerComprobante(item.imagen_url!, item.detalle || item.destinatario || "Comprobante")}
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#00C2B5]/20 text-[#111111] hover:bg-[#00C2B5]/35"
                    >
                      <FileImage className="h-3 w-3" />
                    </button>
                  )}
                  <span>
                    {item.fecha ?? "—"}{item.categoria ? ` · ${item.categoria}` : ""}
                  </span>
                </div>
                {item.usa_ingreso_adicional && delAdic > 0 && delSaldo > 0 && (
                  <p className="text-muted tabular-nums">
                    {formatSoles(delAdic)} adicional · {formatSoles(delSaldo)} saldo
                  </p>
                )}
                {item.usa_ingreso_adicional && delAdic === 0 && delSaldo > 0 && (
                  <p className="text-muted tabular-nums">
                    Sin disponible · {formatSoles(delSaldo)} saldo
                  </p>
                )}
              </div>
              <span className="shrink-0 font-semibold tabular-nums">{formatSoles(item.monto)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="rounded-2xl border border-[#111111]/8 bg-white/55 px-4 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-base font-semibold tabular-nums text-[#111111]">{valor}</dd>
    </div>
  );
}
