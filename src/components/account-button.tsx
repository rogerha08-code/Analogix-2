import { Link } from "@tanstack/react-router";
import { ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isAdmin, useAccount } from "@/lib/account";

/** Botón de la cabecera: "Iniciar sesión" si no hay sesión, o el nombre del usuario si ya inició sesión. */
export function AccountButton() {
  const { user } = useAccount();
  const first = user?.profile.nombre.split(" ")[0] || user?.correo.split("@")[0];
  const account = <Button asChild variant="ghost" aria-label={user ? `Mi cuenta (${first})` : "Iniciar sesión o registrarse"}><Link to="/cuenta"><UserRound className="size-4" /><span className="hidden max-w-32 truncate sm:inline">{user ? first : "Iniciar sesión"}</span></Link></Button>;
  // El acceso al panel solo aparece para cuentas con rol de administrador.
  if (!isAdmin(user)) return account;
  return <>{account}<Button asChild variant="ghost" aria-label="Panel de administrador"><Link to="/admin"><ShieldCheck className="size-4" /><span className="hidden sm:inline">Admin</span></Link></Button></>;
}
