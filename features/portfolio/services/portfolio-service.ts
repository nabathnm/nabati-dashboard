import { PORTFOLIO_RESOURCES } from "../resources";
import type { PortfolioItemMap, PortfolioKind, PortfolioPayload } from "../types";

async function request(
  path: string,
  errorMessage: string,
  init: { method?: string; body?: PortfolioPayload } = {}
): Promise<Response> {
  const token = window.localStorage.getItem("token");

  const response = await fetch(path, {
    method: init.method ?? "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });

  if (!response.ok) throw new Error(`${errorMessage} (kode ${response.status}).`);
  return response;
}

export async function listPortfolioItems<K extends PortfolioKind>(
  kind: K
): Promise<PortfolioItemMap[K][]> {
  const { endpoint, collectionKey, label } = PORTFOLIO_RESOURCES[kind];
  const response = await request(endpoint, `Gagal memuat data ${label.toLowerCase()}`);
  const data = await response.json();
  return Array.isArray(data) ? data : (data?.[collectionKey] ?? []);
}

export async function getPortfolioItem<K extends PortfolioKind>(
  kind: K,
  id: string
): Promise<PortfolioItemMap[K]> {
  const { endpoint, label } = PORTFOLIO_RESOURCES[kind];
  const response = await request(
    `${endpoint}/${encodeURIComponent(id)}`,
    `Gagal memuat ${label.toLowerCase()}`
  );
  return response.json();
}

export async function savePortfolioItem(
  kind: PortfolioKind,
  id: string | null,
  payload: PortfolioPayload
): Promise<void> {
  const { endpoint, label } = PORTFOLIO_RESOURCES[kind];
  await request(
    id ? `${endpoint}/${encodeURIComponent(id)}` : endpoint,
    `Gagal menyimpan ${label.toLowerCase()}`,
    { method: id ? "PUT" : "POST", body: payload }
  );
}

export async function deletePortfolioItem(
  kind: PortfolioKind,
  id: string
): Promise<void> {
  const { endpoint, label } = PORTFOLIO_RESOURCES[kind];
  await request(
    `${endpoint}/${encodeURIComponent(id)}`,
    `Gagal menghapus ${label.toLowerCase()}`,
    { method: "DELETE" }
  );
}
