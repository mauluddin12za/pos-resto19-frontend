"use client";

import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import { createStore, deleteStore, renameStore, type Store } from "@/api/storeServices";
import { useStore } from "@/context/StoreContext";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { FormInput } from "../ui/FormInput";
import Modal from "../ui/Modal";

export type StoreAction =
  | { mode: "create" }
  | { mode: "rename" | "delete"; store: Store };

const labels = {
  create: { title: "Tambah Toko", submit: "Simpan Toko", success: "Toko berhasil ditambahkan." },
  rename: { title: "Ubah Nama Toko", submit: "Simpan Nama", success: "Nama toko berhasil diubah." },
  delete: { title: "Hapus Toko", submit: "Hapus Toko", success: "Toko berhasil dihapus." },
};

export default function StoreDialog({ action, onClose }: { action: StoreAction; onClose: () => void }) {
  const { refreshStores } = useStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { mode } = action;
  const { title, submit, success } = labels[mode];

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    if (mode !== "delete" && name.length < 2) {
      setError("Nama toko harus berisi minimal 2 karakter.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (action.mode === "delete") {
        await deleteStore(action.store.storeId);
        await refreshStores(
          (stores) => stores?.filter(({ storeId }) => storeId !== action.store.storeId),
          { revalidate: false },
        );
      } else {
        const saved = action.mode === "rename"
          ? await renameStore(action.store.storeId, name)
          : await createStore(name);
        await refreshStores((stores = []) =>
          [...stores.filter(({ storeId }) => storeId !== saved.storeId), saved]
            .sort((a, b) => a.storeId.localeCompare(b.storeId)),
          { revalidate: false },
        );
      }
      onClose();
      toast.success(success);
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status === 403) {
        setError("Hanya superadmin yang dapat mengelola toko.");
      } else if (status === 404) {
        setError("Toko tidak ditemukan.");
      } else if (status === 409 && mode === "delete") {
        setError("Toko utama dan toko dengan data atau pengguna terhubung tetap disimpan.");
      } else {
        setError(mode === "delete" ? "Toko gagal dihapus." : "Toko gagal disimpan.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const close = () => {
    if (!isSubmitting) onClose();
  };

  return (
    <Modal
      isOpen
      onClose={close}
      title={title}
      size="sm"
      footer={
        <>
          <Button onClick={close} disabled={isSubmitting}>Batal</Button>
          <Button
            type="submit"
            form="store-form"
            variant={mode === "delete" ? "destructive" : "primary"}
            isLoading={isSubmitting}
          >
            {submit}
          </Button>
        </>
      }
    >
      <form id="store-form" onSubmit={handleSubmit} className="space-y-4">
        {action.mode === "delete" ? (
          <div className="space-y-2 text-sm">
            <p>Hapus toko <strong>{action.store.name}</strong> ({action.store.storeId})?</p>
            <p className="text-muted-foreground">Penghapusan hanya tersedia untuk toko kosong tanpa pengguna terhubung.</p>
          </div>
        ) : (
          <>
            <Field
              label="Nama toko"
              htmlFor="storeName"
              hint={action.mode === "create" ? "ID toko dibuat otomatis saat disimpan." : undefined}
              required
            >
              <FormInput
                id="storeName"
                name="name"
                defaultValue={action.mode === "rename" ? action.store.name : ""}
                minLength={2}
                maxLength={100}
                disabled={isSubmitting}
                required
              />
            </Field>
            {action.mode === "rename" && (
              <p className="text-sm text-muted-foreground">ID toko <strong>{action.store.storeId}</strong></p>
            )}
          </>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </form>
    </Modal>
  );
}
