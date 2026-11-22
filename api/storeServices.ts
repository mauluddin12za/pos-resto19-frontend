import axiosInstance from "./axiosInstance";

export const DEFAULT_STORE_ID = "store-1";

export interface Store {
  storeId: string;
  name: string;
}

export async function fetchStores(): Promise<Store[]> {
  const response = await axiosInstance.get<{ data: Store[] }>("/stores");
  return response.data.data;
}

export async function createStore(name: string): Promise<Store> {
  const response = await axiosInstance.post<{ data: Store }>("/stores", { name });
  return response.data.data;
}

export async function renameStore(storeId: string, name: string): Promise<Store> {
  const response = await axiosInstance.patch<{ data: Store }>(`/stores/${encodeURIComponent(storeId)}`, { name });
  return response.data.data;
}

export async function deleteStore(storeId: string): Promise<void> {
  await axiosInstance.delete(`/stores/${encodeURIComponent(storeId)}`);
}
