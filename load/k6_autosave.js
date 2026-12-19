import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "30s", target: 50 },  // Ramp-up to 50 concurrent editors
    { duration: "1m", target: 50 },   // Steady state
    { duration: "15s", target: 0 },   // Ramp-down
  ],
  thresholds: {
    // Autosave SLA requirement: p95 latency < 300ms
    http_req_duration: ["p(95)<300"],
    http_req_failed: ["rate<0.01"],
  },
};

// API_BASE_URL, ACCESS_TOKEN (Sign in with Resana, scopes vitrin.resumes:read and :write) and RESUME_ID
const BASE_URL = __ENV.API_BASE_URL || "http://localhost:9320";
const HEADERS = {
  "Content-Type": "application/json-patch+json",
  Authorization: `Bearer ${__ENV.ACCESS_TOKEN}`,
};

export default function () {
  const url = `${BASE_URL}/v1/resumes/${__ENV.RESUME_ID}`;

  const payload = JSON.stringify([
    {
      op: "replace",
      path: "/basics/headline/fa",
      value: `توسعه‌دهنده لود تست ${Math.random()}`,
    },
  ]);

  const current = http.get(url, { headers: HEADERS });
  const params = {
    headers: { ...HEADERS, "If-Match": current.headers["Etag"] || '"0"' },
  };

  const res = http.patch(url, payload, params);

  // Status can be 200 or 412 (concurrency conflict is expected under heavy concurrency)
  check(res, {
    "status is 200 or 412": (r) => r.status === 200 || r.status === 412,
  });

  // 300ms typing debounce simulation
  sleep(0.3);
}
