import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { connectDB } from "@/lib/db";
import { User, type IUserDocument } from "@/models/User";
import type { UserRole } from "@/lib/constants";

export const SESSION_COOKIE_NAME = "sarvagnya_session";
export const ONBOARDING_COOKIE_NAME = "sarvagnya_onboarding";

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "sarvagnya-dev-jwt-secret-key-2026-change-in-production";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  sub: string;
  ytkId: string;
  role: UserRole;
  purpose: "session" | "first_login";
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function signToken(
  payload: SessionPayload,
  expiresIn = "7d"
): Promise<string> {
  return new SignJWT({
    ytkId: payload.ytkId,
    role: payload.role,
    purpose: payload.purpose,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getJwtSecret());
}

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || typeof payload.ytkId !== "string" || typeof payload.role !== "string") {
      return null;
    }
    const purpose = payload.purpose === "first_login" ? "first_login" : "session";
    return {
      sub: payload.sub,
      ytkId: payload.ytkId,
      role: payload.role as UserRole,
      purpose,
    };
  } catch {
    return null;
  }
}

export function attachSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  response.cookies.delete(ONBOARDING_COOKIE_NAME);
}

export function attachOnboardingCookie(response: NextResponse, token: string): void {
  response.cookies.set(ONBOARDING_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.delete(SESSION_COOKIE_NAME);
  response.cookies.delete(ONBOARDING_COOKIE_NAME);
}

export async function getSessionPayload(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const verified = await verifyToken(token);
  if (!verified || verified.purpose !== "session") return null;
  return verified;
}

export async function getOnboardingPayload(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(ONBOARDING_COOKIE_NAME)?.value;
  if (!token) return null;
  const verified = await verifyToken(token);
  if (!verified || verified.purpose !== "first_login") return null;
  return verified;
}

export async function getCurrentUser(): Promise<IUserDocument | null> {
  const session = await getSessionPayload();
  if (!session) return null;

  await connectDB();
  const user = await User.findById(session.sub)
    .select("-passwordHash")
    .populate("gosthiGroup", "name code city zone")
    .lean<IUserDocument | null>();

  if (!user || !user.isActive || user.mustChangePassword) {
    return null;
  }

  return user;
}

export async function requireApiUser(allowedRoles?: UserRole[]): Promise<
  | { user: IUserDocument; errorResponse: null }
  | { user: null; errorResponse: NextResponse }
> {
  const session = await getSessionPayload();
  if (!session) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 }),
    };
  }

  await connectDB();
  const user = await User.findById(session.sub)
    .select("-passwordHash")
    .populate("gosthiGroup", "name code city zone")
    .lean<IUserDocument | null>();

  if (!user || !user.isActive) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Account not found or inactive." }, { status: 401 }),
    };
  }

  if (user.mustChangePassword) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Password setup required on first login." },
        { status: 403 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: you do not have access to this resource." },
        { status: 403 }
      ),
    };
  }

  return { user, errorResponse: null };
}
