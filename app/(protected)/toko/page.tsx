"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { DEFAULT_STORE_ID } from "@/api/storeServices";
import MainLayout from "@/components/layout/MainLayout";
import StoreDialog, { type StoreAction } from "@/components/store/StoreDialog";
import { Button } from "@/components/ui/Button";
import { PageShell } from "@/components/ui/PageShell";
import Search from "@/components/ui/Search";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/context/StoreContext";

export default function Page() {
  const { user } = useAuth();
  const { stores } = useStore();
  const [search, setSearch] = useState("");
  const [action, setAction] = useState<StoreAction>();

  if (user?.role !== "superadmin") {
    return (
      <MainLayout>
        <PageShell title="Akses Ditolak">
          <p>Halaman ini tersedia untuk superadmin.</p>
        </PageShell>
      </MainLayout>
    );
  }

  const query = search.trim().toLowerCase();
  const visibleStores = stores.filter(({ name, storeId }) =>
    name.toLowerCase().includes(query) || storeId.includes(query),
  );

  return (
    <MainLayout>
      <PageShell
        title="Toko"
        description="Kelola data toko dan cabang"
        actions={
          <Button variant="primary" onClick={() => setAction({ mode: "create" })}>
            <span className="flex items-center gap-2">
              <Plus className="h-4 w-4" /> Tambah Toko
            </span>
          </Button>
        }
      >
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
          <div className="border-b border-border p-4">
            <Search
              searchQuery={search}
              setSearchQuery={setSearch}
              placeholder="Cari nama atau ID toko..."
              width="min-w-0 max-w-md"
            />
          </div>
          <Table aria-label="Daftar toko">
            <TableHeader className="bg-secondary/50">
              <TableRow>
                <TableHead scope="col" className="px-4">Nama Toko</TableHead>
                <TableHead scope="col" className="px-4">ID Toko</TableHead>
                <TableHead scope="col" className="px-4 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleStores.map((store) => (
                <TableRow key={store.storeId}>
                  <TableCell className="px-4 py-3 font-semibold">{store.name}</TableCell>
                  <TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {store.storeId}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex justify-end gap-2 whitespace-nowrap">
                      <Button aria-label={`Ubah nama ${store.name}`} onClick={() => setAction({ mode: "rename", store })}>
                        <span className="flex items-center gap-1.5">
                          <Pencil className="h-4 w-4" /> Edit
                        </span>
                      </Button>
                      {store.storeId !== DEFAULT_STORE_ID && (
                        <Button aria-label={`Hapus ${store.name}`} onClick={() => setAction({ mode: "delete", store })}>
                          <span className="flex items-center gap-1.5 text-destructive">
                            <Trash2 className="h-4 w-4" /> Hapus
                          </span>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {visibleStores.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="px-4 py-10 text-center text-muted-foreground">
                    {query ? "Toko yang dicari tidak ditemukan." : "Belum ada toko."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </PageShell>
      {action && <StoreDialog action={action} onClose={() => setAction(undefined)} />}
    </MainLayout>
  );
}
