import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api/v1",
  timeout: 90000,
  headers: { Accept: "application/json" },
});
export const tokenStore = {
  get: () => sessionStorage.getItem("gourdian.access-token"),
  set: (value) =>
    value
      ? sessionStorage.setItem("gourdian.access-token", value)
      : sessionStorage.removeItem("gourdian.access-token"),
};
api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !/auth\/(login|register)/.test(error.config?.url || "")
    ) {
      tokenStore.set(null);
      window.dispatchEvent(new Event("gourdian:unauthenticated"));
    }
    return Promise.reject(error);
  },
);
export const body = (response) => response.data;
export const entity = (response) => response.data?.data ?? response.data;
export const attrs = (record) => record?.attributes || record || {};
export const recordId = (record) =>
  String(
    record?.id ??
      record?.batch_id ??
      record?.population_record_id ??
      record?.replacement_id ??
      record?.plantation_id ??
      record?.observation_type_id ??
      record?.activity_type_id ??
      record?.variety_id ??
      record?.class_id ??
      "",
  );
export function rows(payload) {
  if (Array.isArray(payload)) return payload;
  return Array.isArray(payload?.data) ? payload.data : [];
}
export function message(error) {
  if (!error.response)
    return "Cannot reach the API. Check that Laravel is running and the API address is correct.";
  const payload = error.response.data;
  if (Array.isArray(payload?.errors))
    return payload.errors
      .map((item) =>
        typeof item === "string"
          ? item
          : item.detail || item.message || "Request failed.",
      )
      .join(" ");
  if (payload?.errors && typeof payload.errors === "object")
    return Object.values(payload.errors).flat().join(" ");
  return (
    payload?.message ||
    payload?.detail ||
    `Request failed (${error.response.status}).`
  );
}
export function jwtClaims(token) {
  try {
    const encoded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(
      atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "=")),
    );
  } catch {
    return {};
  }
}
export function label(record) {
  const a = attrs(record);
  return (
    a.plantationName ||
    a.name ||
    a.varietyName ||
    a.className ||
    a.observationName ||
    a.activityName ||
    a.variety_name ||
    a.class_name ||
    a.observation_name ||
    a.activity_name ||
    `Record ${recordId(record)}`
  );
}

export async function allPages(path, options = {}) {
  const result = [];

  for (let page = 1; page <= 1000; page += 1) {
    const payload = body(
      await api.get(path, {
        ...options,
        params: {
          ...options.params,
          page,
        },
      })
    );

    result.push(...rows(payload));

    // Supports JSON:API and plain Laravel pagination.
    const pagination = payload.meta ?? payload;
    const lastPage = Number(pagination.last_page ?? 1);

    if (page >= lastPage) {
      return result;
    }
  }

  throw new Error(
    "Too many reference records. Please narrow the request."
  );
}
