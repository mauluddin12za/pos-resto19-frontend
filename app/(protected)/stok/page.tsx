"use client";

import { useState } from "react";
import { History, Package, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { useSWRConfig } from "swr";
import {
  stockError, useStockQuery, type StockEntry, type StockMovement, type StockPage, type StockSummary,
} from "@/api/stockServices";
import MainLayout from "@/components/layout/MainLayout";
import StockDialog, { type StockDialogState } from "@/components/stock/StockDialog";
import { MovementTable, StockTable } from "@/components/stock/StockTables";
import { Button } from "@/components/ui/Button";
import { PageShell } from "@/components/ui/PageShell";
import Pagination from "@/components/ui/Pagination";
import Search from "@/components/ui/Search";
import { useStore } from "@/context/StoreContext";
import { useDebounce } from "@/hooks/useDebounce";

type Tab = "stock" | "history";
type StockStatus = "active" | "low" | "out" | "archived";
const tabs = [
  { key: "stock", label: "Daftar stok" },
  { key: "history", label: "Riwayat mutasi" },
] as const;
const summaryCards = [
  { key: "active", label: "Catatan aktif", color: "text-foreground" },
  { key: "low", label: "Stok menipis", color: "text-amber-700" },
  { key: "out", label: "Stok habis", color: "text-destructive" },
] as const;

export default function StockPageView() {
  const { activeStore: { storeId } } = useStore();
  const { mutate } = useSWRConfig();
  const [tab, setTab] = useState<Tab>("stock");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StockStatus>("active");
  const [direction, setDirection] = useState<"in" | "out" | "">("");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<StockDialogState | null>(null);
  const query = useDebounce(search.trim(), 300);
  const history = tab === "history";
  const summary = useStockQuery<{ data: StockSummary }>(
    history ? null : "/stock/summary", storeId, {},
  );
  const inventory = useStockQuery<StockPage<StockEntry>>(
    history ? null : "/stock/items", storeId, { page, search: query, status },
  );
  const movements = useStockQuery<StockPage<StockMovement>>(
    history ? "/stock/movements" : null, storeId,
    { page, search: query, kind: direction || undefined },
  );
  const result = history ? movements : inventory;
  const loading = result.isLoading || query !== search.trim();
  const pagination = result.data?.pagination;
  const error = result.error;

  function changeTab(next: Tab) {
    if (next === tab) return;
    setTab(next);
    setSearch("");
    setStatus("active");
    setPage(1);
  }

  function changeStatus(value: StockStatus) {
    setStatus(value);
    setPage(1);
  }

  function save(message: string) {
    setDialog(null);
    setPage(1);
    toast.success(message);
    void mutate((key) => Array.isArray(key) && typeof key[0] === "string" &&
      key[0].startsWith("/stock/") && key[1] === storeId);
  }

  return (
    <MainLayout>
      <PageShell
        title="Manajemen Stok"
        description="Kelola catatan stok dan mutasi untuk toko aktif."
        actions={!history && (
          <Button variant="primary" onClick={() => setDialog({ kind: "item" })}>
            <span className="flex items-center gap-2"><Plus size={16} /> Tambah stok</span>
          </Button>
        )}
      >
        <div className="mx-auto max-w-7xl space-y-5">
          <div role="group" aria-label="Tampilan stok" className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
            {tabs.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                onClick={() => changeTab(key)}
                className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold ${tab === key ? "bg-primary-soft text-primary" : "text-muted-foreground hover:bg-secondary"}`}
              >
                {label}
              </button>
            ))}
          </div>

          {!history && (
            <div className="grid gap-3 sm:grid-cols-3" aria-label="Ringkasan stok">
              {summaryCards.map(({ key, label, color }) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => { setSearch(""); changeStatus(key); }}
                  className="flex cursor-pointer flex-col rounded-xl border border-border bg-card px-4 py-3 text-left shadow-[var(--shadow-card)] hover:border-primary/40"
                >
                  <span className="text-sm text-muted-foreground">{label}</span>
                  <span className={`text-2xl font-bold tabular-nums ${color}`}>{summary.data?.data[key]?.toLocaleString("id-ID") ?? "—"}</span>
                </button>
              ))}
              {summary.error && <p role="alert" className="text-sm text-destructive sm:col-span-3">Ringkasan stok gagal dimuat.</p>}
            </div>
          )}

          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center gap-2 border-b border-border p-3 sm:p-4">
              <Search
                searchQuery={search}
                setSearchQuery={(value) => { setSearch(value); setPage(1); }}
                placeholder={history ? "Cari nama, kode, atau catatan" : "Cari nama stok, kode, kategori, atau lokasi"}
                width="min-w-[12rem] max-w-md"
              />
              {history ? (
                <select aria-label="Jenis mutasi" value={direction} onChange={(event) => { setDirection(event.target.value as typeof direction); setPage(1); }} className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm">
                  <option value="">Semua mutasi</option>
                  <option value="in">Stok masuk</option>
                  <option value="out">Stok keluar</option>
                </select>
              ) : (
                <select aria-label="Status stok" value={status} onChange={(event) => changeStatus(event.target.value as StockStatus)} className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm">
                  <option value="active">Semua catatan aktif</option>
                  <option value="low">Stok menipis</option>
                  <option value="out">Stok habis</option>
                  <option value="archived">Diarsipkan</option>
                </select>
              )}
            </div>
            {loading && <p role="status" className="py-12 text-center text-sm text-muted-foreground">Memuat data stok…</p>}
            {!loading && error && (
              <div className="flex flex-col items-center gap-3 px-4 py-10 text-sm">
                <p role="alert" className="text-destructive">{stockError(error, "Data stok gagal dimuat.")}</p>
                <Button onClick={() => void result.mutate()}>Coba lagi</Button>
              </div>
            )}
            {!loading && !error && (
              <>
                {history && movements.data && movements.data.data.length > 0 && <MovementTable entries={movements.data.data} />}
                {!history && inventory.data && inventory.data.data.length > 0 && <StockTable items={inventory.data.data} onAction={setDialog} />}
                {result.data?.data.length === 0 && (
                  <div className="flex flex-col items-center gap-2 px-4 py-12 text-center text-sm text-muted-foreground">
                    {history ? <History size={26} /> : <Package size={26} />}
                    <p>{history ? "Belum ada mutasi yang sesuai." : "Belum ada catatan stok yang sesuai."}</p>
                  </div>
                )}
              </>
            )}
            {!loading && !error && pagination && pagination.totalPages > 1 && (
              <div className="border-t border-border p-3">
                <Pagination {...pagination} isLoading={false} onPageChange={setPage} />
              </div>
            )}
          </section>
        </div>
      </PageShell>
      {dialog && <StockDialog state={dialog} storeId={storeId} onClose={() => setDialog(null)} onSaved={save} />}
    </MainLayout>
  );
}
