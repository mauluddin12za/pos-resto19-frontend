"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import useSWR, { type KeyedMutator } from "swr";
import toast from "react-hot-toast";
import axiosInstance from "@/api/axiosInstance";
import { DEFAULT_STORE_ID, fetchStores, type Store } from "@/api/storeServices";
import { useAuth } from "./AuthContext";
const StoreContext = createContext<{
  activeStore: Store;
  stores: Store[];
  switchStore: (storeId: string) => void;
  refreshStores: KeyedMutator<Store[]>;
} | null>(null);

function readStorePreference(key: string) {
  try {
    return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveStorePreference(key: string, storeId: string) {
  try {
    window.localStorage.setItem(key, storeId);
    return true;
  } catch {
    return false;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: loadingSession, handleLogout } = useAuth();
  const { data: stores, error, mutate } = useSWR(user ? ["stores", user.userId] : null, fetchStores);
  const [configuredStoreId, setConfiguredStoreId] = useState<string>();
  const storageKey = user ? `activeStore:${user.userId}` : null;
  const activeStore = stores?.find(({ storeId }) => storeId === configuredStoreId);

  useEffect(() => {
    if (!storageKey || !stores?.length) return;
    if (configuredStoreId) {
      if (!activeStore) window.location.reload();
      return;
    }

    const savedStoreId = readStorePreference(storageKey);
    const selected = stores.find(({ storeId }) => storeId === savedStoreId)
      ?? stores.find(({ storeId }) => storeId === DEFAULT_STORE_ID)
      ?? stores[0];

    if (savedStoreId !== null) saveStorePreference(storageKey, selected.storeId);
    axiosInstance.defaults.headers.common["X-Store-Id"] = selected.storeId;
    setConfiguredStoreId(selected.storeId);
  }, [activeStore, configuredStoreId, storageKey, stores]);

  if (loadingSession || (user && !error && !stores) || (stores?.length && !activeStore)) {
    return <div role="status" className="grid min-h-dvh place-items-center">Memuat toko…</div>;
  }

  if (!activeStore || !stores || !storageKey) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <p role="alert">
          {error ? "Daftar toko gagal dimuat." : "Akun ini belum memiliki akses toko."}
        </p>
        <div className="flex gap-4">
          {error && <button type="button" className="underline" onClick={() => void mutate()}>Coba lagi</button>}
          <button type="button" className="underline" onClick={handleLogout}>Keluar</button>
        </div>
      </div>
    );
  }

  const switchStore = (storeId: string) => {
    if (storeId === activeStore.storeId || !stores.some((store) => store.storeId === storeId)) return;
    if (!saveStorePreference(storageKey, storeId)) {
      toast.error("Pilihan toko gagal disimpan. Izinkan penyimpanan situs dan coba lagi.");
      return;
    }
    // Keep in-flight requests tied to this document's store until navigation.
    window.location.reload();
  };

  return (
    <StoreContext.Provider value={{ activeStore, stores, switchStore, refreshStores: mutate }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within a StoreProvider");
  return context;
}
