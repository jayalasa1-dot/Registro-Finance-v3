import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  verifyAdminPassword,
} from "@/lib/admin-session";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { usuario?: string; password?: string };
    const usuario = (body.usuario ?? "").trim();
    const password = body.password ?? "";

    if (!usuario) {
      return NextResponse.json(
        { error: "Ingresa tu nombre de usuario o correo." },
        { status: 400 }
      );
    }

    if (!verifyAdminPassword(password)) {
      return NextResponse.json(
        { error: "Contraseña clave incorrecta." },
        { status: 401 }
      );
    }

    const token = await createAdminSessionToken(usuario);
    const response = NextResponse.json({ ok: true, usuario });
    response.cookies.set({
      name: ADMIN_SESSION_COOKIE,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "No se pudo validar el acceso." },
      { status: 400 }
    );
  }
}
