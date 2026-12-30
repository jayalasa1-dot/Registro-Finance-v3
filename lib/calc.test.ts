import { describe, expect, it } from "vitest";
import { calcularDesgloseGasto, calcularResumen, detectarFugas, diasRestantesDelMes, distribucionDelIngreso, presupuestoDelDia, recalcularMeses, serieDiaria, serieSemanal, sumarPorCategoria } from "@/lib/calc";
import { periodoInicial } from "@/lib/periodo";
import { normalizarCategoria, totalesVacios, type Expense } from "@/lib/types";

describe("calcularResumen", () => {
  const fecha = new Date(2026, 9, 16); // 16 oct 2026 → 16 días restantes (31-16+1)

  it("calcula saldo, diario y semanal", () => {
    const r = calcularResumen({
      ingreso: 5000,
      gastosFijos: 1500,
      objetivoAhorroPct: 30,
      gastadoMes: 400,
      fecha,
    });
    expect(r.ahorroObjetivo).toBe(1500);
    expect(r.saldoDisponible).toBe(1600);
    expect(r.diasRestantes).toBe(16);
    expect(r.diario).toBeCloseTo(100);
    expect(r.semanal).toBeCloseTo(700);
    expect(r.sePaso).toBe(false);
    expect(r.nivel).toBe("verde");
    expect(r.ingresoBase).toBe(5000);
    expect(r.ingresosAdicionales).toBe(0);
  });

  it("suma los ingresos adicionales y recalcula el ahorro sobre el total", () => {
    const r = calcularResumen({
      ingreso: 5000,
      ingresosAdicionales: 500,
      gastosFijos: 1500,
      objetivoAhorroPct: 30,
      gastadoMes: 400,
      fecha,
    });
    expect(r.ingreso).toBe(5500);
    expect(r.ahorroObjetivo).toBe(1650);
    expect(r.saldoDisponible).toBe(1950);
    expect(r.diario).toBeCloseTo(1950 / 16);
  });

  it("marca presupuesto excedido y deja el diario en cero", () => {
    const r = calcularResumen({
      ingreso: 3000,
      gastosFijos: 1200,
      objetivoAhorroPct: 30,
      gastadoMes: 2000,
      fecha,
    });
    expect(r.saldoDisponible).toBeLessThan(0);
    expect(r.diario).toBe(0);
    expect(r.semanal).toBe(0);
    expect(r.sePaso).toBe(true);
    expect(r.nivel).toBe("rojo");
  });

  it("baja a ámbar cuando queda entre 20% y 50% del ritmo diario", () => {
    // Presupuesto variable = 5000 - 1000 - 1500 = 2500. Diario base = 2500/31 ≈ 80.65
    // Saldo = 2500 - 2100 = 400. Diario actual = 400/16 = 25. Ratio ≈ 0.31 → ámbar
    const r = calcularResumen({
      ingreso: 5000,
      gastosFijos: 1000,
      objetivoAhorroPct: 30,
      gastadoMes: 2100,
      fecha,
    });
    expect(r.nivel).toBe("ambar");
  });

  it("nunca divide entre cero el último día del mes", () => {
    expect(diasRestantesDelMes(new Date(2026, 9, 31))).toBe(1);
  });
});

describe("fugas y series", () => {
  const ref = new Date(2026, 9, 16);

  it("agrupa microgastos repetidos bajo S/ 15", () => {
    const base = { tipo: "gasto" as const, moneda: "PEN" as const, estado_comprobante: "exitoso" as const, destinatario: null };
    const fugas = detectarFugas(
      [
        { ...base, monto: 8, fecha: "2026-10-01", detalle: "Café" },
        { ...base, monto: 7.5, fecha: "2026-10-03", detalle: "Café" },
        { ...base, monto: 9, fecha: "2026-10-10", detalle: "café" },
        { ...base, monto: 40, fecha: "2026-10-02", detalle: "Supermercado" },
        { ...base, monto: 5, fecha: "2026-10-04", detalle: "Propina" },
      ],
      ref
    );
    expect(fugas).toHaveLength(1);
    expect(fugas[0].clave).toBe("café");
    expect(fugas[0].veces).toBe(3);
    expect(fugas[0].total).toBeCloseTo(24.5);
  });

  it("arma 7 puntos diarios y semanales", () => {
    const dias = serieDiaria(
      [{ fecha: "2026-10-16", monto: 25, tipo: "gasto", estado_comprobante: "exitoso" }],
      ref
    );
    expect(dias).toHaveLength(7);
    expect(dias[6].monto).toBe(25);
    expect(dias[6].fecha).toBe("16-oct.");

    const semanas = serieSemanal(
      [{ fecha: "2026-10-16", monto: 40, tipo: "gasto", estado_comprobante: "exitoso" }],
      ref
    );
    expect(semanas).toHaveLength(7);
    expect(semanas[6].monto).toBe(40);
    expect(semanas[6].semana).toBe("12-oct. - 18-oct.");
  });

  it("cierra cada semana en domingo, empezando en lunes", () => {
    const semanas = serieSemanal(
      [
        { fecha: "2026-11-23", monto: 10, tipo: "gasto", estado_comprobante: "exitoso" },
        { fecha: "2026-11-29", monto: 5, tipo: "gasto", estado_comprobante: "exitoso" },
        { fecha: "2026-11-30", monto: 100, tipo: "gasto", estado_comprobante: "exitoso" },
        { fecha: "2026-11-16", monto: 7, tipo: "gasto", estado_comprobante: "exitoso" },
      ],
      new Date(2026, 10, 27)
    );
    expect(semanas.map((semana) => semana.semana)).toEqual([
      "12-oct. - 18-oct.",
      "19-oct. - 25-oct.",
      "26-oct. - 01-nov.",
      "02-nov. - 08-nov.",
      "09-nov. - 15-nov.",
      "16-nov. - 22-nov.",
      "23-nov. - 29-nov.",
    ]);
    expect(semanas[6].monto).toBe(15);
    expect(semanas[5].monto).toBe(7);
    expect(semanas[6].inicio).toBe("2026-11-23");
    expect(semanas[6].fin).toBe("2026-11-29");
  });
});

describe("anillo y ciclo", () => {
  it("usa el monto de la tarjeta de gastos fijos y deja fuera el ahorro", () => {
    const porCategoria = totalesVacios();
    porCategoria["Gastos fijos"] = 10;
    porCategoria["Ahorro / Inversión"] = 25;
    porCategoria["Variables necesarios"] = 86;
    const dist = distribucionDelIngreso({ ingreso: 5000, gastosFijos: 1320, porCategoria });
    expect(dist.segmentos.map((item) => item.nombre)).not.toContain("Ahorro / Inversión");
    expect(dist.segmentos.find((item) => item.nombre === "Gastos fijos")?.monto).toBe(1320);
    expect(dist.segmentos.find((item) => item.nombre === "Ingreso adicional")?.monto).toBe(0);
    expect(dist.saldo).toBe(5000 - 1320 - 86);

    const conExtra = distribucionDelIngreso({
      ingreso: 5200,
      gastosFijos: 1320,
      ingresosAdicionales: 200,
      porCategoria,
    });
    expect(conExtra.segmentos.find((item) => item.nombre === "Ingreso adicional")?.monto).toBe(200);
    expect(conExtra.saldo).toBe(5200 - 1320 - 86 - 200);
  });

  it("abre el mes anterior solo cuando todavía no hay movimientos del mes actual", () => {
    expect(periodoInicial(["2026-11-02"], { anio: 2026, mes: 11 })).toEqual({ anio: 2026, mes: 11 });
    expect(periodoInicial(["2026-11-20"], { anio: 2026, mes: 12 })).toEqual({ anio: 2026, mes: 11 });
    expect(periodoInicial(["2026-11-20", "2026-12-02"], { anio: 2026, mes: 12 })).toEqual({ anio: 2026, mes: 12 });
  });
});

describe("categorías y presupuesto diario", () => {
  it("mapea Caprichos y Fondo emergencia a las categorías nuevas", () => {
    expect(normalizarCategoria("Caprichos")).toBe("Discrecionales (Ocio)");
    expect(normalizarCategoria("Fondo emergencia")).toBe("Ahorro / Inversión");
    expect(normalizarCategoria("Gastos fijos")).toBe("Gastos fijos");
  });

  it("suma los registros antiguos en la categoría nueva", () => {
    const ref = new Date(2026, 9, 16);
    const totales = sumarPorCategoria(
      [
        { monto: 10, fecha: "2026-10-02", tipo: "gasto", categoria: "Caprichos", estado_comprobante: "exitoso" },
        { monto: 25, fecha: "2026-10-03", tipo: "gasto", categoria: "Fondo emergencia", estado_comprobante: "exitoso" },
        { monto: 5, fecha: "2026-10-04", tipo: "gasto", categoria: "Variables necesarios", estado_comprobante: "exitoso" },
      ],
      ref
    );
    expect(totales["Discrecionales (Ocio)"]).toBe(10);
    expect(totales["Ahorro / Inversión"]).toBe(25);
    expect(totales["Variables necesarios"]).toBe(5);
  });

  it("mantiene fijo el límite del día aunque suba el gasto de hoy", () => {
    const fecha = new Date(2026, 9, 16);
    const base = {
      ingreso: 5000,
      gastosFijos: 1500,
      objetivoAhorroPct: 30,
      fecha,
    };
    const antes = presupuestoDelDia({ ...base, gastadoMes: 400, gastadoHoy: 0 });
    const despues = presupuestoDelDia({ ...base, gastadoMes: 500, gastadoHoy: 100 });
    expect(antes.limiteFijo).toBeCloseTo(100);
    expect(despues.limiteFijo).toBeCloseTo(100);
    expect(despues.restante).toBeLessThan(antes.restante);
    expect(despues.gastadoHoy).toBe(100);
    expect(despues.superoLimite).toBe(false);

    const pasado = presupuestoDelDia({ ...base, gastadoMes: 400 + 200, gastadoHoy: 200 });
    expect(pasado.limiteFijo).toBeCloseTo(100);
    expect(pasado.superoLimite).toBe(true);
  });
});

describe("gastos con ingreso adicional", () => {
  function makeExpense(overrides: Partial<Expense> & Pick<Expense, "id" | "fecha" | "hora" | "monto">): Expense {
    return {
      user_id: "u1",
      categoria: "Discrecionales (Ocio)",
      detalle: "Gasto",
      banco: "Yape",
      moneda: "PEN",
      numero_operacion: null,
      destinatario: null,
      remitente: null,
      imagen_url: null,
      estado_revision: "confirmado",
      confianza: 1,
      tipo: "gasto",
      estado_comprobante: "exitoso",
      aplicado_a_ingreso: false,
      usa_ingreso_adicional: false,
      del_adicional: 0,
      del_saldo: Number(overrides.monto) || 0,
      created_at: "2026-12-28T02:00:00Z",
      ...overrides,
    };
  }

  // Escenario base de la captura:
  // Gastos fijos 280 + Variables 44 + Ocasionales 24.50 + Discrecionales 862.48 + Adicional 320 + Saldo 239.02 = 1770
  function escenarioBase(extras: Expense[]) {
    const baseExpenses: Expense[] = [
      makeExpense({ id: "v1", fecha: "2026-12-01", hora: "10:00:00", categoria: "Variables necesarios", monto: 44 }),
      makeExpense({ id: "o1", fecha: "2026-12-02", hora: "10:00:00", categoria: "Ocasionales", monto: 24.5 }),
      makeExpense({ id: "d1", fecha: "2026-12-03", hora: "10:00:00", categoria: "Discrecionales (Ocio)", monto: 862.48 }),
      ...extras,
    ];
    const ingresos = [{ fecha: "2026-12-01", monto: 320 }];
    const calc = recalcularMeses(baseExpenses, ingresos);
    const ref = new Date(2026, 11, 15);
    const porCategoria = sumarPorCategoria(calc.expenses, ref);
    const adicionalRestante = calc.resumenPorMes["2026-12"].adicionalDisponible;
    const dist = distribucionDelIngreso({
      ingreso: 1770,
      gastosFijos: 280,
      ingresosAdicionales: adicionalRestante,
      porCategoria,
    });
    return { calc, porCategoria, adicionalRestante, dist };
  }

  it("ejemplo 1: gasto 15 opción A -> adicional 305.00, saldo 239.02", () => {
    const nuevo = makeExpense({ id: "g1", fecha: "2026-12-28", hora: "02:08:00", monto: 15, usa_ingreso_adicional: true });
    const { calc, porCategoria, adicionalRestante, dist } = escenarioBase([nuevo]);
    const saved = calc.expenses.find((e) => e.id === "g1")!;
    expect(saved.del_adicional).toBe(15);
    expect(saved.del_saldo).toBe(0);
    expect(adicionalRestante).toBe(305);
    expect(dist.saldoRaw).toBe(239.02);
    expect(porCategoria["Discrecionales (Ocio)"]).toBeCloseTo(877.48, 2);
    const sumaAnillo = dist.segmentos.reduce((s, x) => s + x.monto, 0) + dist.saldo;
    expect(sumaAnillo).toBeCloseTo(1770, 2);
  });

  it("ejemplo 2: gasto 15 opción B -> adicional 320.00, saldo 224.02", () => {
    const nuevo = makeExpense({ id: "g2", fecha: "2026-12-28", hora: "02:08:00", monto: 15, usa_ingreso_adicional: false });
    const { calc, porCategoria, adicionalRestante, dist } = escenarioBase([nuevo]);
    const saved = calc.expenses.find((e) => e.id === "g2")!;
    expect(saved.del_adicional).toBe(0);
    expect(saved.del_saldo).toBe(15);
    expect(adicionalRestante).toBe(320);
    expect(dist.saldoRaw).toBe(224.02);
    expect(porCategoria["Discrecionales (Ocio)"]).toBeCloseTo(877.48, 2);
    const sumaAnillo = dist.segmentos.reduce((s, x) => s + x.monto, 0) + dist.saldo;
    expect(sumaAnillo).toBeCloseTo(1770, 2);
  });

  it("ejemplo 3: gasto 350 opción A -> adicional 0.00, saldo 209.02", () => {
    const nuevo = makeExpense({ id: "g3", fecha: "2026-12-28", hora: "02:08:00", monto: 350, usa_ingreso_adicional: true });
    const { calc, porCategoria, adicionalRestante, dist } = escenarioBase([nuevo]);
    const saved = calc.expenses.find((e) => e.id === "g3")!;
    expect(saved.del_adicional).toBe(320);
    expect(saved.del_saldo).toBe(30);
    expect(adicionalRestante).toBe(0);
    expect(dist.saldoRaw).toBe(209.02);
    expect(porCategoria["Discrecionales (Ocio)"]).toBeCloseTo(1212.48, 2);
    const sumaAnillo = dist.segmentos.reduce((s, x) => s + x.monto, 0) + dist.saldo;
    expect(sumaAnillo).toBeCloseTo(1770, 2);
  });

  it("elimina un gasto y devuelve el dinero a donde salió, recalculando el mes en orden cronológico", () => {
    const primero = makeExpense({ id: "g1", fecha: "2026-12-20", hora: "09:00:00", monto: 350, usa_ingreso_adicional: true });
    const segundo = makeExpense({ id: "g2", fecha: "2026-12-25", hora: "20:42:00", monto: 30, usa_ingreso_adicional: true });

    const conAmbos = escenarioBase([segundo, primero]); // orden invertido a propósito
    expect(conAmbos.calc.expenses.find((e) => e.id === "g1")?.del_adicional).toBe(320);
    expect(conAmbos.calc.expenses.find((e) => e.id === "g1")?.del_saldo).toBe(30);
    expect(conAmbos.calc.expenses.find((e) => e.id === "g2")?.del_adicional).toBe(0);
    expect(conAmbos.calc.expenses.find((e) => e.id === "g2")?.del_saldo).toBe(30);
    expect(conAmbos.adicionalRestante).toBe(0);

    // Al eliminar el primero, el segundo pasa a cubrirse completo del adicional y devuelve S/ 30 al saldo
    const trasEliminar = escenarioBase([segundo]);
    expect(trasEliminar.calc.expenses.find((e) => e.id === "g2")?.del_adicional).toBe(30);
    expect(trasEliminar.calc.expenses.find((e) => e.id === "g2")?.del_saldo).toBe(0);
    expect(trasEliminar.adicionalRestante).toBe(290);
    expect(trasEliminar.dist.saldoRaw).toBe(239.02);
  });

  it("permite saldo negativo sin hacer negativo el ingreso adicional y aísla cada mes", () => {
    expect(calcularDesgloseGasto({ monto: 50, usaIngresoAdicional: true, adicionalDisponible: 0 })).toEqual({
      delAdicional: 0,
      delSaldo: 50,
    });
    const grande = makeExpense({ id: "g-big", fecha: "2026-12-28", hora: "12:00:00", monto: 600, usa_ingreso_adicional: true });
    const { calc, adicionalRestante, dist } = escenarioBase([grande]);
    expect(calc.expenses.find((e) => e.id === "g-big")?.del_adicional).toBe(320);
    expect(calc.expenses.find((e) => e.id === "g-big")?.del_saldo).toBe(280);
    expect(adicionalRestante).toBe(0);
    expect(dist.saldoRaw).toBe(-40.98);
    expect(dist.saldo).toBe(0);

    // Otro mes no comparte el disponible de diciembre
    const nov = makeExpense({ id: "nov1", fecha: "2026-11-10", hora: "10:00:00", monto: 100, usa_ingreso_adicional: true });
    const calcMeses = recalcularMeses([nov], [{ fecha: "2026-12-01", monto: 320 }]);
    expect(calcMeses.expenses[0].del_adicional).toBe(0);
    expect(calcMeses.expenses[0].del_saldo).toBe(100);
    expect(calcMeses.resumenPorMes["2026-12"].adicionalDisponible).toBe(320);
    expect(calcMeses.resumenPorMes["2026-11"].adicionalDisponible).toBe(0);
  });
});
