export type AuthRole = "seller" | "customer" | "admin" | "staff";

const ROLE_HOME_PATHS: Record<AuthRole, string> = {
  seller: "/seller",
  customer: "/account",
  admin: "/admin",
  staff: "/admin",
};

export function getRoleHomePath(role: string): string | null {
  return Object.hasOwn(ROLE_HOME_PATHS, role)
    ? ROLE_HOME_PATHS[role as AuthRole]
    : null;
}
