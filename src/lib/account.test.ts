import { beforeEach, describe, expect, it, vi } from "vitest";
import { cardBrand, getAccountUser, isAdmin, loginUser, logoutUser, registerUser, toSavedCard, updateProfile } from "./account";
import { fake } from "@/test/fake-supabase";

describe("Tarjeta: solo datos seguros", () => {
  it("conserva únicamente titular, vencimiento, marca y últimos 4 dígitos", () => {
    const saved = toSavedCard("4242 4242 4242 4242", "JUAN PEREZ", "08/30");
    expect(saved).toEqual({ holder: "JUAN PEREZ", last4: "4242", expiry: "08/30", brand: "Visa" });
    expect(JSON.stringify(saved)).not.toContain("4242 4242");
    expect(toSavedCard("1234", "X", "01/30")).toBeNull();
  });
  it("detecta la marca", () => {
    expect(cardBrand("5555 5555 5555 4444")).toBe("Mastercard");
    expect(cardBrand("3782 822463 10005")).toBe("American Express");
  });
});

describe("Cuentas (Supabase Auth)", () => {
  beforeEach(() => logoutUser());
  const base = { nombre: "Ana Gómez", telefono: "(809) 555-1234", password: "claveSegura1" };
  it("exige aceptar el aviso de responsabilidad, nombre y apellido, correo y contraseña de 8+", async () => {
    expect((await registerUser({ ...base, correo: "sin-aviso@ejemplo.com", consent: false })).ok).toBe(false);
    expect((await registerUser({ ...base, nombre: "Ana", correo: "a@ejemplo.com", consent: true })).ok).toBe(false);
    expect((await registerUser({ ...base, correo: "no-es-correo", consent: true })).ok).toBe(false);
    expect((await registerUser({ ...base, password: "corta", correo: "b@ejemplo.com", consent: true })).ok).toBe(false);
    expect(fake.users.some(u => u.email === "sin-aviso@ejemplo.com")).toBe(false);
  });
  it("registra (la contraseña solo la ve Supabase Auth), crea el perfil y permite iniciar sesión", async () => {
    const r = await registerUser({ ...base, correo: "Ana@Ejemplo.com", consent: true });
    expect(r).toMatchObject({ ok: true });
    expect(getAccountUser()).toMatchObject({ correo: "ana@ejemplo.com", role: "user", profile: { nombre: "Ana Gómez", telefono: "(809) 555-1234" } });
    expect(JSON.stringify(fake.tables)).not.toContain("claveSegura1"); // ninguna tabla guarda la contraseña
    expect(fake.t("profiles").find(p => p["correo"] === "ana@ejemplo.com")).toBeTruthy();
    updateProfile({ direccion: "Calle 1" });
    await vi.waitFor(() => expect(fake.t("profiles").find(p => p["correo"] === "ana@ejemplo.com")!["direccion"]).toBe("Calle 1"));
    logoutUser();
    expect(getAccountUser()).toBeNull();
    expect((await loginUser("ana@ejemplo.com", "mala-clave")).ok).toBe(false);
    expect((await loginUser("ANA@ejemplo.com", "claveSegura1")).ok).toBe(true);
    expect(getAccountUser()!.profile.direccion).toBe("Calle 1");
  });
  it("no permite duplicar el correo", async () => {
    await registerUser({ ...base, correo: "ana@ejemplo.com", consent: true });
    const r = await registerUser({ ...base, correo: "ana@ejemplo.com", consent: true });
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("Ya existe") });
  });
  it("con confirmación de correo: no inicia sesión hasta confirmar", async () => {
    fake.confirmEmails = true;
    const r = await registerUser({ ...base, correo: "nuevo@ejemplo.com", consent: true });
    expect(r).toEqual({ ok: true, confirm: true });
    expect(getAccountUser()).toBeNull();
    expect(await loginUser("nuevo@ejemplo.com", "claveSegura1")).toMatchObject({ ok: false, error: expect.stringContaining("Confirma tu correo") });
    fake.confirm("nuevo@ejemplo.com");
    expect((await loginUser("nuevo@ejemplo.com", "claveSegura1")).ok).toBe(true);
  });
  it("el correo del dueño entra como administrador y los demás no", async () => {
    expect((await loginUser("rogersavinon@gmail.com", "roger250")).ok).toBe(true);
    expect(isAdmin(getAccountUser())).toBe(true);
    logoutUser();
    await registerUser({ ...base, correo: "cliente@ejemplo.com", consent: true });
    expect(isAdmin(getAccountUser())).toBe(false);
  });
  it("eliminar la cuenta borra el perfil y cierra la sesión", async () => {
    const { deleteAccount } = await import("./account");
    await registerUser({ ...base, correo: "borrar@ejemplo.com", consent: true });
    await deleteAccount();
    expect(fake.t("profiles").some(p => p["correo"] === "borrar@ejemplo.com")).toBe(false);
    expect(getAccountUser()).toBeNull();
  });
});
