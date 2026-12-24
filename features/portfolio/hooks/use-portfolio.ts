import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deletePortfolioItem,
  getPortfolioItem,
  listPortfolioItems,
  savePortfolioItem,
} from "../services/portfolio-service";
import type { PortfolioKind, PortfolioPayload } from "../types";

const portfolioKeys = {
  kind: (kind: PortfolioKind) => ["portfolio", kind] as const,
  list: (kind: PortfolioKind) => ["portfolio", kind, "list"] as const,
  detail: (kind: PortfolioKind, id: string | null) =>
    ["portfolio", kind, "detail", id] as const,
};

export function usePortfolioList<K extends PortfolioKind>(kind: K) {
  return useQuery({
    queryKey: portfolioKeys.list(kind),
    queryFn: () => listPortfolioItems(kind),
  });
}

export function usePortfolioItem<K extends PortfolioKind>(kind: K, id: string | null) {
  return useQuery({
    queryKey: portfolioKeys.detail(kind, id),
    queryFn: () => getPortfolioItem(kind, id ?? ""),
    enabled: id !== null,
    // Form edit harus selalu berangkat dari data terbaru di server.
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}

export function useSavePortfolioItem(kind: PortfolioKind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string | null; payload: PortfolioPayload }) =>
      savePortfolioItem(kind, id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: portfolioKeys.kind(kind) }),
  });
}

export function useDeletePortfolioItem(kind: PortfolioKind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePortfolioItem(kind, id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: portfolioKeys.list(kind) }),
  });
}
