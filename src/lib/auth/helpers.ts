import { getServerSession } from "next-auth";
import { authOptions } from "./config";
import { NextResponse } from "next/server";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireAuth(requiredRole?: string | string[]) {
  const session = await getSession();
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }), session: null };
  }
  if (requiredRole) {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!roles.includes(session.user.role as string)) {
      return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }), session: null };
    }
  }
  return { error: null, session };
}

export function hashPassword(password: string) {
  return require("bcryptjs").hash(password, 12);
}

export function verifyPassword(password: string, hash: string) {
  return require("bcryptjs").compare(password, hash);
}
