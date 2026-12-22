import { registerOTel } from "@vercel/otel";
import { unfit } from "./lib/production";

// Next only logs an error thrown here and then answers every request with 500, so the process ends instead
function stop(error: unknown): never {
  console.error("This web does not start:", error instanceof Error ? error.message : error);
  if (process.env.NEXT_RUNTIME === "nodejs") process.exit(1);
  throw error;
}

export function register() {
  const wrong = unfit(process.env);
  if (wrong.length) stop(new Error(`Not fit for production, set: ${wrong.join(", ")}`));
  registerOTel({ serviceName: "vitrin-web" }); // exports OTLP to OTEL_EXPORTER_OTLP_ENDPOINT
}
