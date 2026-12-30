import { GoogleGenAI, Type, type Schema } from "@google/genai";

export const BANCOS_SOPORTADOS = [
  "BBVA",
  "Interbank",
  "BCP",
  "Scotiabank",
  "Banco Falabella",
  "Mibanco",
  "Yape",
  "Sip",
  "Plin",
  "Otro",
] as const;

export type BancoSoportado = (typeof BANCOS_SOPORTADOS)[number];

export type ComprobanteAnalizado = {
  banco_o_billetera: BancoSoportado;
  es_comprobante_valido: boolean;
  monto: number;
  moneda: "PEN" | "USD";
  fecha: string;
  hora: string;
  numero_operacion: string;
  titular_destino: string;
  confianza_lectura: "alta" | "media" | "baja";
};

const campos = [
  "banco_o_billetera",
  "es_comprobante_valido",
  "monto",
  "moneda",
  "fecha",
  "hora",
  "numero_operacion",
  "titular_destino",
  "confianza_lectura",
];

const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    banco_o_billetera: {
      type: Type.STRING,
      enum: [...BANCOS_SOPORTADOS],
    },
    es_comprobante_valido: { type: Type.BOOLEAN },
    monto: { type: Type.NUMBER },
    moneda: { type: Type.STRING, enum: ["PEN", "USD"] },
    fecha: { type: Type.STRING, description: "Formato YYYY-MM-DD" },
    hora: { type: Type.STRING, description: "Formato HH:MM:SS (24 horas)" },
    numero_operacion: { type: Type.STRING },
    titular_destino: { type: Type.STRING },
    confianza_lectura: { type: Type.STRING, enum: ["alta", "media", "baja"] },
  },
  required: campos,
  propertyOrdering: campos,
};

const systemInstruction = `
Eres un extractor de datos de comprobantes de pago peruanos. Los comprobantes
pueden venir como captura de pantalla de una app (Yape, Sip, Plin, BBVA, BCP,
Interbank, Scotiabank, Banco Falabella, Mibanco) o como captura de un correo
electrónico de notificación bancaria (ej. "Banco Falabella - Te informamos que
se ha realizado un consumo...", "BBVA - Envío de Comprobante...", "Constancia
de operación transferencia PLIN").

IDENTIFICACIÓN DEL BANCO O BILLETERA EMISORA (muy importante):
El valor banco_o_billetera es SIEMPRE la app o banco DESDE el que se pagó
(quien emitió el comprobante), NUNCA el destino del dinero.
Antes de responder, busca estas señales específicas en la imagen, en este
orden de prioridad:
1. Sip: si dice "¡Sipeaste!" y tiene botones celestes ("Compartir constancia",
   "Ir a inicio") o tarjeta blanca limpia con check verde y texto "Destino: Sip",
   el origen es EXACTAMENTE "Sip".
2. Banco Falabella: si tiene el título superior "Yapear/Plinear", diseño en
   tonos verdes, texto "Transferiste S/", banner "Oportunidad única" o botón
   verde "Compartir comprobante", el origen es EXACTAMENTE "Banco Falabella".
   En ese recibo el campo "Entidad: Yape" (o "Entidad: Plin") indica el DESTINO,
   NO el origen. NUNCA asignes "Plin" solo porque aparezca "Yapear/Plinear".
3. Yape: diseño morado / texto "¡Yapeaste!" / logo "Yape" => "Yape".
4. Scotiabank: diseño rojo / logo "Scotiabank" / "Scotia" => "Scotiabank".
5. Otros logos y marcas de agua en la parte superior o membrete ("BBVA",
   "Interbank", "BCP", "Banco Falabella", "Mibanco", "plin").
6. Si es captura de un correo: el remitente y el encabezado del cuerpo del
   correo (ej. "Banco Falabella <...>", "BBVA <procesos@bbva.com.pe>") indican
   el banco, incluso si el correo trata de una notificación de consumo con
   tarjeta y no de una transferencia.
7. Un recibo de "Operación exitosa" con logo "CP" (Claro Pago) puede estar
   co-emitido por un banco: usa el banco que emite el recibo, no Claro Pago.
8. El campo "Entidad" o "Destino" indica a dónde llegó el dinero, NO desde qué
   app se pagó. Decide por la interfaz, colores, título y frases de marca del
   emisor.
9. Si después de revisar todo NO estás seguro del banco o app emisora, usa
   "Otro" y pon confianza_lectura="baja" en vez de adivinar. NO uses "Plin"
   si no ves explícitamente el logo/marca emisora de Plin.

El valor de banco_o_billetera DEBE ser exactamente uno de estos (no inventes
otros nombres): BBVA, Interbank, BCP, Scotiabank, Banco Falabella, Mibanco,
Yape, Sip, Plin, Otro.

Reglas generales:
- Si la imagen NO es un comprobante de pago ni una notificación bancaria de un
  movimiento, pon es_comprobante_valido=false, monto=0, y los textos como
  cadena vacía "".
- Una notificación de consumo con tarjeta (ej. correo de Banco Falabella
  avisando un cargo) SÍ cuenta como comprobante válido, aunque no sea una
  transferencia entre personas.
- "S/" o "soles" => moneda "PEN". "$" o "US$" o "dólares" => "USD". Si el
  correo dice "PEN 10.00" o similar, usa PEN.
- monto: número decimal con punto (ej. 150.50), sin símbolos ni separador de
  miles.
- fecha: convierte a YYYY-MM-DD (ej. "28 nov 2026" => "2026-11-28",
  "30-noviembre-2026" => "2026-11-30").
- hora: convierte a HH:MM:SS en 24 horas (si no hay segundos, usa :00).
- numero_operacion: código de operación, referencia, número de documento o
  constancia tal como aparece (ej. "Nro. de operación", "Documento",
  "Número de operación").
- titular_destino: nombre de quien recibe el dinero, o el comercio/entidad en
  caso de un consumo o pago de servicio; "" si no aparece.
- NO inventes datos. Si algo no se lee, usa "" (texto) o 0 (monto) y baja la
  confianza.
- confianza_lectura: "alta" si todo es nítido y el banco es claramente
  identificable, "media" si hay dudas razonables sobre el banco o algún dato,
  "baja" si la imagen es borrosa, incompleta, o no pudiste identificar el
  banco con certeza (en ese último caso usa "Otro" en banco_o_billetera).
`;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function normalizeImageMimeType(mimeType: string | undefined | null): string {
  const lower = (mimeType || "").toLowerCase().trim();
  if (lower === "image/jpg") return "image/jpeg";
  return lower;
}

export async function analizarComprobanteConGemini(
  buffer: Buffer,
  mimeType: string
): Promise<ComprobanteAnalizado> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error("Falta configurar GEMINI_API_KEY en el archivo .env.");
    (err as Error & { status?: number }).status = 500;
    throw err;
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType, data: buffer.toString("base64") } },
          { text: "Extrae los datos de este comprobante de pago." },
        ],
      },
    ],
    config: {
      systemInstruction,
      temperature: 0,
      responseMimeType: "application/json",
      responseSchema,
    },
  });

  if (!response.text) {
    throw new Error("La IA no devolvió datos del comprobante.");
  }

  return JSON.parse(response.text) as ComprobanteAnalizado;
}
