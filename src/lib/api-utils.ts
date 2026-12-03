import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function handleApiError(err: unknown, fallbackMessage = "Internal server error."): NextResponse {
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || "Validation failed.",
        issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
      { status: 400 }
    );
  }

  if (typeof err === "object" && err !== null) {
    const record = err as { code?: number; name?: string; message?: string; keyPattern?: Record<string, unknown> };
    if (record.code === 11000) {
      const duplicateKey = record.keyPattern ? Object.keys(record.keyPattern)[0] : "field";
      return NextResponse.json(
        { error: `A record with this ${duplicateKey} already exists.` },
        { status: 409 }
      );
    }
    if (record.name === "MongooseServerSelectionError" || record.message?.includes("ECONNREFUSED")) {
      return NextResponse.json(
        {
          error:
            "Unable to connect to MongoDB. Please ensure MongoDB is running and MONGODB_URI in .env.local is valid.",
        },
        { status: 503 }
      );
    }
    if (err instanceof Error) {
      return NextResponse.json({ error: err.message || fallbackMessage }, { status: 400 });
    }
  }

  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

export function sanitizeUser<T extends { passwordHash?: unknown }>(user: T): Omit<T, "passwordHash"> {
  const clone = { ...user };
  delete clone.passwordHash;
  return clone;
}

export function getGroupIdString(
  gosthiGroup: unknown
): string | null {
  if (!gosthiGroup) return null;
  if (typeof gosthiGroup === "string") return gosthiGroup;
  if (typeof gosthiGroup === "object" && "_id" in gosthiGroup) {
    const rawId = (gosthiGroup as { _id?: { toString(): string } })._id;
    return rawId ? rawId.toString() : null;
  }
  if (typeof (gosthiGroup as { toString?: () => string }).toString === "function") {
    return (gosthiGroup as { toString: () => string }).toString();
  }
  return null;
}
