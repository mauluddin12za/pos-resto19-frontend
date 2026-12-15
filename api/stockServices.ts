import { isAxiosError } from "axios";
import useSWR from "swr";
import axiosInstance from "./axiosInstance";

export type StockEntry = {
  itemId: number;
  itemName: string;
  sku: string | null;
  unit: string;
  stock: number;
  reorderLevel: number;
  category: string;
  location: string;
  archivedAt: string | null;
};

export type StockMovement = {
  movementId: number;
  itemName: string;
  sku: string | null;
  unit: string;
  quantityChange: number | string;
  balance: number;
  source: "opening" | "manual";
  note: string;
  userId: number;
  actor: { name: string } | null;
  createdAt: string;
};

export type StockSummary = { active: number; low: number; out: number };
export type StockPage<T> = {
  data: T[];
  pagination: {
    currentPage: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
  };
};

type Query = Record<string, string | number | undefined>;
type ItemDetails = Pick<StockEntry, "unit" | "category" | "location" | "reorderLevel"> & { name: string; sku: string };
type Adjustment = { itemId: number; kind: "in" | "out"; amount: number; note: string };

const headersFor = (storeId: string) => ({ "X-Store-Id": storeId });

export function useStockQuery<T>(path: string | null, storeId: string, params: Query) {
  return useSWR(path ? [path, storeId, params] as const : null, async ([url, selectedStore, query]) => {
    const response = await axiosInstance.get<T>(url, { headers: headersFor(selectedStore), params: query });
    return response.data;
  });
}

export const createStockItem = (storeId: string, data: ItemDetails & { openingQuantity: number }) =>
  axiosInstance.post("/stock/items", data, { headers: headersFor(storeId) });

export const updateStockItem = (storeId: string, id: number, data: ItemDetails & { archived: boolean }) =>
  axiosInstance.patch(`/stock/items/${id}`, data, { headers: headersFor(storeId) });

export const adjustStock = (storeId: string, data: Adjustment) =>
  axiosInstance.post("/stock/movements", data, { headers: headersFor(storeId) });

export function stockError(error: unknown, fallback: string) {
  if (!isAxiosError(error)) return fallback;
  if (Array.isArray(error.response?.data?.errors)) {
    return "Periksa kembali data yang diisi.";
  }
  return error.response?.data?.message || fallback;
}
