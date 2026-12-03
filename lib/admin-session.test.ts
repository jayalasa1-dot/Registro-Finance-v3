import { describe, expect, it } from "vitest";
import {
  createAdminSessionToken,
  verifyAdminPassword,
  verifyAdminSessionToken,
} from "@/lib/admin-session";

describe("admin-session", () => {
  it("valida la contraseña clave por defecto ADMIN2027?", () => {
    expect(verifyAdminPassword("ADMIN2027?")).toBe(true);
    expect(verifyAdminPassword("ADMIN2027")).toBe(false);
    expect(verifyAdminPassword("")).toBe(false);
  });

  it("firma y verifica tokens de sesión con usuario o correo", async () => {
    const token = await createAdminSessionToken("Jeysson");
    const session = await verifyAdminSessionToken(token);
    expect(session?.usuario).toBe("Jeysson");

    const emailToken = await createAdminSessionToken("jeysson@gmail.com");
    const emailSession = await verifyAdminSessionToken(emailToken);
    expect(emailSession?.usuario).toBe("jeysson@gmail.com");
  });

  it("rechaza tokens alterados o vacíos", async () => {
    const token = await createAdminSessionToken("Jeysson");
    expect(await verifyAdminSessionToken(`${token}x`)).toBeNull();
    expect(await verifyAdminSessionToken(null)).toBeNull();
  });
});
