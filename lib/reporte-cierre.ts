import { claveMes, distribucionDelIngreso, esDelMes, recalcularMeses, sumarGastosDelMes, sumarIngresosDelMes, sumarPorCategoria } from "@/lib/calc";
import { etiquetaPeriodo, type Periodo } from "@/lib/periodo";
import type { CierreMensual, Expense, GastoFijo, IngresoAdicional, MovimientoCierre } from "@/lib/types";
import { formatSoles } from "@/lib/utils";

export type BorradorCierre = Omit<CierreMensual, "id" | "created_at">;

function esGastoDelPeriodo(expense: Pick<Expense, "tipo" | "estado_comprobante" | "fecha">, ref: Date) {
  return expense.tipo !== "ingreso" && expense.estado_comprobante !== "fallido" && esDelMes(expense.fecha, ref);
}

export function armarCierre(input: {
  userId: string;
  cicloId: string;
  periodo: Periodo;
  ingresoBase: number;
  ajuste: number;
  objetivoAhorroPct: number;
  gastosFijos: GastoFijo[];
  expenses: Expense[];
  ingresos: IngresoAdicional[];
}): BorradorCierre {
  const ref = new Date(input.periodo.anio, input.periodo.mes - 1, 1);
  const mesKey = `${input.periodo.anio}-${String(input.periodo.mes).padStart(2, "0")}`;
  const calculado = recalcularMeses(input.expenses, input.ingresos);
  const expensesPeriodo = calculado.expenses;
  const adicionalRestante = calculado.resumenPorMes[mesKey]?.adicionalDisponible ?? 0;
  const ingresoBase = Number(input.ingresoBase) || 0;
  const ajuste = Number(input.ajuste) || 0;
  const ingresosAdicionales = sumarIngresosDelMes(input.ingresos, ref);
  const gastosFijos = input.gastosFijos.reduce((sum, item) => sum + (Number(item.monto) || 0), 0);
  const gastadoVariable = sumarGastosDelMes(expensesPeriodo, ref);
  const totalIngresos = ingresoBase + ingresosAdicionales + ajuste;
  const totalGastado = gastosFijos + gastadoVariable;
  const pct = Number(input.objetivoAhorroPct) || 0;
  const dist = distribucionDelIngreso({
    ingreso: totalIngresos,
    gastosFijos,
    ingresosAdicionales: adicionalRestante,
    porCategoria: sumarPorCategoria(expensesPeriodo, ref),
  });

  const movimientos: MovimientoCierre[] = [
    ...expensesPeriodo.filter((expense) => esGastoDelPeriodo(expense, ref) && claveMes(expense.fecha) === mesKey).map((expense) => ({
      fecha: expense.fecha,
      hora: expense.hora,
      tipo: "gasto" as const,
      categoria: expense.categoria,
      detalle: expense.detalle,
      banco: expense.banco,
      monto: Number(expense.monto) || 0,
      destinatario: expense.destinatario,
      usa_ingreso_adicional: Boolean(expense.usa_ingreso_adicional),
      del_adicional: Number(expense.del_adicional) || 0,
      del_saldo: Number(expense.del_saldo) || 0,
      imagen_url: expense.imagen_url ?? null,
    })),
    ...input.ingresos.filter((ingreso) => esDelMes(ingreso.fecha, ref)).map((ingreso) => ({
      fecha: ingreso.fecha,
      hora: ingreso.hora,
      tipo: "ingreso" as const,
      categoria: "Ingreso adicional",
      detalle: ingreso.detalle,
      banco: ingreso.origen,
      monto: Number(ingreso.monto) || 0,
      destinatario: null,
    })),
  ].sort((a, b) => `${a.fecha ?? ""} ${a.hora ?? ""}`.localeCompare(`${b.fecha ?? ""} ${b.hora ?? ""}`));

  return {
    user_id: input.userId,
    ciclo_id: input.cicloId,
    anio: input.periodo.anio,
    mes: input.periodo.mes,
    ajuste,
    ingreso_base: ingresoBase,
    ingresos_adicionales: ingresosAdicionales,
    total_ingresos: totalIngresos,
    gastos_fijos: gastosFijos,
    total_gastado: totalGastado,
    ahorro_real: totalIngresos - totalGastado,
    ahorro_objetivo: Math.max(0, totalIngresos) * (pct / 100),
    objetivo_ahorro_pct: pct,
    distribucion: [...dist.segmentos, { nombre: "Saldo disponible", monto: dist.saldo }],
    movimientos,
  };
}

export function nombreReporte(cierre: Pick<CierreMensual, "anio" | "mes">) {
  return `Reporte_Financiero_${etiquetaPeriodo({ anio: cierre.anio, mes: cierre.mes }).replace(" ", "_")}.xlsx`;
}

export function hojasDelCierre(cierre: Pick<
  CierreMensual,
  | "anio"
  | "mes"
  | "ajuste"
  | "ingreso_base"
  | "ingresos_adicionales"
  | "total_ingresos"
  | "gastos_fijos"
  | "total_gastado"
  | "ahorro_real"
  | "ahorro_objetivo"
  | "objetivo_ahorro_pct"
  | "distribucion"
  | "movimientos"
>) {
  const base = cierre.total_ingresos > 0 ? cierre.total_ingresos : 1;
  const resumen = [
    ["Concepto", "Monto (S/)"],
    ["Mes", etiquetaPeriodo(cierre)],
    ["Ingreso base", cierre.ingreso_base],
    ["Ingresos adicionales", cierre.ingresos_adicionales],
    ["Ajuste final de cierre", cierre.ajuste],
    ["Total de ingresos", cierre.total_ingresos],
    ["Gastos fijos", cierre.gastos_fijos],
    ["Total gastado", cierre.total_gastado],
    ["Ahorro real", cierre.ahorro_real],
    ["Ahorro objetivo", cierre.ahorro_objetivo],
    ["Objetivo de ahorro (%)", cierre.objetivo_ahorro_pct],
  ];
  const distribucion = [
    ["Categoría", "Monto (S/)", "Porcentaje"],
    ...cierre.distribucion.map((item) => [item.nombre, item.monto, `${((item.monto / base) * 100).toFixed(1)}%`]),
  ];
  const detalle = [
    ["Fecha", "Hora", "Tipo", "Categoría", "Detalle", "Origen", "Monto (S/)", "Destinatario", "Fuente del pago"],
    ...cierre.movimientos.map((item) => {
      let fuente = "";
      if (item.tipo === "gasto") {
        if (item.usa_ingreso_adicional) {
          const delAdic = Number(item.del_adicional) || 0;
          const delSaldo = Number(item.del_saldo) || 0;
          if (delAdic > 0 && delSaldo > 0) {
            fuente = `Ingreso adicional (${formatSoles(delAdic)} adicional · ${formatSoles(delSaldo)} saldo)`;
          } else if (delAdic === 0 && delSaldo > 0) {
            fuente = `Ingreso adicional (sin disponible · ${formatSoles(delSaldo)} saldo)`;
          } else {
            fuente = "Ingreso adicional";
          }
        } else {
          fuente = "Saldo disponible";
        }
      }
      return [
        item.fecha ?? "",
        item.hora ? String(item.hora).slice(0, 5) : "",
        item.tipo,
        item.categoria ?? "",
        item.detalle ?? "",
        item.banco ?? "",
        item.monto,
        item.destinatario ?? "",
        fuente,
      ];
    }),
  ];
  return { resumen, distribucion, detalle };
}
