import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  // Thrown at request-time, not at import-time in build environments without env vars.
  console.warn(
    "[db] MONGODB_URI is not set. API routes that touch the database will fail until it is configured."
  );
}

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// Reuse the connection across hot reloads in dev and across serverless invocations.
declare global {
  // eslint-disable-next-line no-var
  var __careerosMongooseCache: MongooseCache | undefined;
}

const cache: MongooseCache = global.__careerosMongooseCache ?? {
  conn: null,
  promise: null,
};
global.__careerosMongooseCache = cache;

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;

  if (!MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not configured. Set it in .env.local (see .env.example)."
    );
  }

  if (!cache.promise) {
    cache.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }

  return cache.conn;
}
