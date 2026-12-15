import type { StockEntry, StockMovement } from "@/api/stockServices";
import { Button } from "@/components/ui/Button";
import type { StockDialogState } from "./StockDialog";

const count = new Intl.NumberFormat("id-ID");
const signed = new Intl.NumberFormat("id-ID", { signDisplay: "exceptZero" });
const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const heading = "px-4 py-3 text-left font-medium text-muted-foreground";
const cell = "px-4 py-3";
const sources: Record<StockMovement["source"], string> = {
  opening: "Stok awal",
  manual: "Mutasi manual",
};

function Status({ item }: { item: StockEntry }) {
  const status = item.archivedAt ? "Diarsipkan" : item.stock <= 0 ? "Stok habis"
    : item.stock <= item.reorderLevel ? "Stok menipis" : "Tersedia";
  const tone = {
    Diarsipkan: "bg-muted text-muted-foreground",
    "Stok habis": "bg-destructive/10 text-destructive",
    "Stok menipis": "bg-amber-100 text-amber-900",
    Tersedia: "bg-emerald-100 text-emerald-900",
  }[status];
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{status}</span>;
}

export function StockTable({ items, onAction }: { items: StockEntry[]; onAction: (dialog: StockDialogState) => void }) {
  return (
    <div className="overflow-x-auto">
      <table aria-label="Daftar stok" className="w-full min-w-[620px] text-sm">
        <thead className="bg-muted/60">
          <tr>
            <th scope="col" className={heading}>Nama stok</th>
            <th scope="col" className={heading}>Kategori / Lokasi</th>
            <th scope="col" className={heading}>Jumlah stok</th>
            <th scope="col" className={heading}>Status</th>
            <th scope="col" className={heading}>Tindakan</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => (
            <tr key={item.itemId}>
              <td className={cell}>
                <p className="font-semibold">{item.itemName}</p>
                {item.sku && <p className="text-xs text-muted-foreground">{item.sku}</p>}
              </td>
              <td className={`${cell} text-muted-foreground`}>
                <p>{item.category || "—"}</p>
                {item.location && <p className="text-xs">{item.location}</p>}
              </td>
              <td className={cell}>
                <p className="whitespace-nowrap font-semibold tabular-nums">{count.format(item.stock)} {item.unit}</p>
                <p className="text-xs text-muted-foreground">Batas {count.format(item.reorderLevel)}</p>
              </td>
              <td className={cell}><Status item={item} /></td>
              <td className={cell}>
                <div className="flex flex-wrap items-center gap-2">
                  {!item.archivedAt && (
                    <Button className="!px-2.5 !py-1.5" onClick={() => onAction({ kind: "movement", item })} aria-label={`Catat mutasi untuk ${item.itemName}`}>
                      Catat mutasi
                    </Button>
                  )}
                  <Button
                    className="!px-2.5 !py-1.5"
                    onClick={() => onAction({ kind: "item", item })}
                    aria-label={`Ubah stok ${item.itemName}`}
                  >
                    Ubah
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MovementTable({ entries }: { entries: StockMovement[] }) {
  return (
    <div className="overflow-x-auto">
      <table aria-label="Riwayat mutasi stok" className="w-full min-w-[680px] text-sm">
        <thead className="bg-muted/60">
          <tr>
            <th scope="col" className={heading}>Tanggal / Petugas</th>
            <th scope="col" className={heading}>Nama stok</th>
            <th scope="col" className={heading}>Mutasi</th>
            <th scope="col" className={heading}>Sisa stok</th>
            <th scope="col" className={heading}>Sumber / Catatan</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {entries.map((entry) => {
            const change = Number(entry.quantityChange);
            return (
              <tr key={entry.movementId}>
                <td className={cell}>
                  <p className="whitespace-nowrap">{date.format(new Date(entry.createdAt))}</p>
                  <p className="text-xs text-muted-foreground">{entry.actor?.name ?? `Pengguna #${entry.userId}`}</p>
                </td>
                <td className={cell}>
                  <p className="font-semibold">{entry.itemName}</p>
                  {entry.sku && <p className="text-xs text-muted-foreground">{entry.sku}</p>}
                </td>
                <td className={`${cell} whitespace-nowrap font-semibold tabular-nums ${change > 0 ? "text-emerald-700" : "text-destructive"}`}>
                  {signed.format(change)} {entry.unit}
                </td>
                <td className={`${cell} whitespace-nowrap tabular-nums`}>{count.format(entry.balance)} {entry.unit}</td>
                <td className={cell}>
                  <p>{sources[entry.source]}</p>
                  {entry.note && <p className="break-words text-xs text-muted-foreground">{entry.note}</p>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
