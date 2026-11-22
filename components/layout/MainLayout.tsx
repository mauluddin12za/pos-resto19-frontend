"use client";
import type { ReactNode } from "react";
import Sidebar from "./Sidebar";
import { useStore } from "@/context/StoreContext";

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const { activeStore, stores, switchStore } = useStore();

  return (
    <div className="flex h-dvh bg-white text-gray-900">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background text-foreground">
        <div className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-4 py-2 md:px-6">
          <label className="flex min-w-0 items-center gap-3 text-sm font-medium">
            <span className="shrink-0">Toko aktif</span>
            <select
              value={activeStore.storeId}
              onChange={(event) => switchStore(event.target.value)}
              disabled={stores.length === 1}
              className="min-w-0 max-w-full rounded-lg border border-border bg-background px-2 py-1 font-semibold disabled:opacity-75"
            >
              {stores.map(({ storeId, name }) => (
                <option key={storeId} value={storeId}>
                  {stores.some((store) => store.storeId !== storeId && store.name === name)
                    ? `${name} (${storeId})`
                    : name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {children}
        </div>
      </main>
    </div>
  );
}
