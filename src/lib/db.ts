import mongoose from "mongoose";
import "@/models";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache ?? {
  conn: null,
  promise: null,
};

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

/**
 * Safely encodes unescaped '@' characters in MongoDB URI passwords and
 * ensures a target database name ('sarvagnya') when none is specified.
 */
export function normalizeMongoUri(rawUri: string): string {
  const trimmed = rawUri.trim();
  const schemeMatch = trimmed.match(/^(mongodb(?:\+srv)?:\/\/)(.+)$/i);
  if (!schemeMatch) return trimmed;

  const [, scheme, rest] = schemeMatch;
  const slashIdx = rest.indexOf("/");
  const authority = slashIdx === -1 ? rest : rest.slice(0, slashIdx);
  const pathAndQuery = slashIdx === -1 ? "" : rest.slice(slashIdx);

  const lastAtIdx = authority.lastIndexOf("@");
  let normalizedAuthority = authority;
  if (lastAtIdx !== -1) {
    const creds = authority.slice(0, lastAtIdx);
    const host = authority.slice(lastAtIdx + 1);
    const colonIdx = creds.indexOf(":");
    if (colonIdx !== -1) {
      const user = creds.slice(0, colonIdx);
      const pass = creds.slice(colonIdx + 1).replace(/@/g, "%40");
      normalizedAuthority = `${user}:${pass}@${host}`;
    }
  }

  let normalizedPath = pathAndQuery;
  if (!normalizedPath || normalizedPath === "/") {
    normalizedPath = "/sarvagnya?retryWrites=true&w=majority";
  } else if (normalizedPath.startsWith("/?")) {
    normalizedPath = `/sarvagnya${normalizedPath.slice(1)}`;
  }

  return `${scheme}${normalizedAuthority}${normalizedPath}`;
}

export async function connectDB(): Promise<typeof mongoose> {
  const rawUri = process.env.MONGODB_URI;
  if (!rawUri) {
    throw new Error("MONGODB_URI environment variable is not defined.");
  }

  const uri = normalizeMongoUri(rawUri);

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 8000,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}
