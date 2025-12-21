import IORedis from "ioredis";

// Prefer REDIS_URL when provided (supports redis:// and rediss://)
// Fallback to discrete host/port/user/password envs
const {
  REDIS_URL,
  REDIS_HOST = "127.0.0.1",
  REDIS_PORT = 6379,
  REDIS_USERNAME,
  REDIS_PASSWORD,
  REDIS_TLS,
} = process.env;

let connectionOptions;
if (REDIS_URL) {
  // ioredis supports passing a URL string
  connectionOptions = REDIS_URL;
} else {
  connectionOptions = {
    host: REDIS_HOST,
    port: Number(REDIS_PORT),
    username: REDIS_USERNAME,
    password: REDIS_PASSWORD,
    tls: REDIS_TLS === "true" ? {} : undefined,
  };
}

const redis = new IORedis(connectionOptions, {
  // Allow BullMQ to handle retries; avoid breaking pipelines
  maxRetriesPerRequest: null,
  // Reasonable reconnect/backoff
  retryStrategy(times) {
    return Math.min(times * 200, 2000);
  },
  reconnectOnError(err) {
    const targetErrors = ["READONLY", "ECONNRESET"];
    return targetErrors.some((e) => err.message.includes(e));
  },
});

redis.on("connect", () => {
  console.log("✅ Redis connected");
});

redis.on("error", (err) => {
  console.error("❌ Redis error", err?.message || err);
});

export default redis;
