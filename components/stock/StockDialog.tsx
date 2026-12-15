"use client";

import { useState, type FormEvent } from "react";
import {
  adjustStock, createStockItem, stockError, updateStockItem, type StockEntry,
} from "@/api/stockServices";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { FormInput } from "@/components/ui/FormInput";
import { FormTextarea } from "@/components/ui/FormTextarea";
import Modal from "@/components/ui/Modal";

export type StockDialogState =
  | { kind: "movement"; item: StockEntry }
  | { kind: "item"; item?: StockEntry };

const MAX_STOCK = 2_147_483_647;
const titles = {
  movement: "Catat mutasi",
  item: "Tambah stok",
};

export default function StockDialog({ state, storeId, onClose, onSaved }: {
  state: StockDialogState;
  storeId: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { item, kind } = state;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      if (state.kind === "movement") {
        await adjustStock(storeId, {
          itemId: state.item.itemId,
          kind: data.get("direction") === "out" ? "out" : "in",
          amount: Number(data.get("amount")),
          note: String(data.get("note")).trim(),
        });
        onSaved("Mutasi stok berhasil dicatat.");
      } else {
        const details = {
          name: String(data.get("name")).trim(),
          sku: String(data.get("sku")).trim(),
          unit: String(data.get("unit")).trim(),
          category: String(data.get("category")).trim(),
          location: String(data.get("location")).trim(),
          reorderLevel: Number(data.get("reorderLevel")),
        };
        if (item) {
          await updateStockItem(storeId, item.itemId, { ...details, archived: data.get("archived") === "on" });
        } else {
          await createStockItem(storeId, { ...details, openingQuantity: Number(data.get("openingQuantity")) });
        }
        onSaved(item ? "Catatan stok berhasil disimpan." : "Catatan stok berhasil ditambahkan.");
      }
    } catch (error) {
      setError(stockError(error, "Data stok gagal disimpan."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen
      onClose={() => { if (!saving) onClose(); }}
      title={kind === "item" && item ? "Ubah stok" : titles[kind]}
      description={kind === "item" ? undefined : item?.itemName}
      size={kind === "item" ? "md" : "sm"}
      footer={
        <>
          <Button disabled={saving} onClick={onClose}>Batal</Button>
          <Button variant="primary" type="submit" form="stock-form" isLoading={saving} loadingText="Menyimpan…">Simpan</Button>
        </>
      }
    >
      <form id="stock-form" onSubmit={submit}>
        <fieldset className="space-y-4" disabled={saving}>
          {state.kind === "movement" && (
            <>
              <p className="text-sm text-muted-foreground">Stok tersedia {state.item.stock.toLocaleString("id-ID")} {state.item.unit}</p>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold text-foreground">Jenis mutasi</legend>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: "in", label: "Stok masuk" },
                    { value: "out", label: "Stok keluar" },
                  ].map(({ value, label }) => (
                    <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium hover:bg-secondary has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary has-disabled:cursor-not-allowed">
                      <input type="radio" name="direction" value={value} defaultChecked={value === "in"} className="size-4 shrink-0 accent-primary" />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field label="Jumlah" htmlFor="stock-amount" required>
                <FormInput id="stock-amount" name="amount" type="number" min={1} max={MAX_STOCK} required />
              </Field>
              <Field label="Catatan" htmlFor="stock-note">
                <FormTextarea id="stock-note" name="note" maxLength={240} rows={2} placeholder="Pemasok atau alasan penyesuaian" />
              </Field>
            </>
          )}
          {state.kind === "item" && <ItemFields item={item} />}
          {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        </fieldset>
      </form>
    </Modal>
  );
}

function Threshold({ level }: { level: number }) {
  return (
    <Field label="Batas stok menipis" htmlFor="stock-threshold" hint="Stok dianggap menipis saat jumlahnya positif dan mencapai batas ini." required>
      <FormInput id="stock-threshold" name="reorderLevel" type="number" min={0} max={MAX_STOCK} defaultValue={level} required />
    </Field>
  );
}

function ItemFields({ item }: { item?: StockEntry }) {
  return (
    <>
      <Field label="Nama stok" htmlFor="stock-name" required>
        <FormInput id="stock-name" name="name" maxLength={120} defaultValue={item?.itemName} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kode stok" htmlFor="stock-sku" hint="Opsional, untuk memudahkan pencarian.">
          <FormInput id="stock-sku" name="sku" maxLength={48} defaultValue={item?.sku ?? ""} placeholder="STK-001" />
        </Field>
        <Field label="Satuan" htmlFor="stock-unit" required>
          <FormInput id="stock-unit" name="unit" maxLength={32} defaultValue={item?.unit ?? "buah"} required />
        </Field>
        <Field label="Kategori" htmlFor="stock-category">
          <FormInput id="stock-category" name="category" maxLength={64} defaultValue={item?.category} />
        </Field>
        <Field label="Lokasi" htmlFor="stock-location">
          <FormInput id="stock-location" name="location" maxLength={64} defaultValue={item?.location} />
        </Field>
        <Threshold level={item?.reorderLevel ?? 0} />
        {!item && (
          <Field label="Stok awal" htmlFor="stock-opening" required>
            <FormInput id="stock-opening" name="openingQuantity" type="number" min={0} max={MAX_STOCK} defaultValue={0} required />
          </Field>
        )}
      </div>
      {item && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="archived" defaultChecked={Boolean(item.archivedAt)} disabled={item.stock > 0} className="mt-1 accent-primary" />
          <span>
            Arsipkan catatan stok
            {item.stock > 0 && <small className="block text-muted-foreground">Catatan dapat diarsipkan setelah stok habis.</small>}
          </span>
        </label>
      )}
    </>
  );
}
