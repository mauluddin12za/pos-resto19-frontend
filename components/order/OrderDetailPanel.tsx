"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { OrderInterface, UserInterface } from "@/types";
import { priceFormat } from "@/utils/priceFormat";
import PaymentStatus from "../payment/PaymentStatus";
import usePayment from "@/hooks/usePayment";
import PaymentSuccessful from "../payment/PaymentSuccessful";
import ActionButtons from "./ActionButtons";
import EditOrderModal from "./EditOrderModal";
import useOrderActions from "@/hooks/useOrderActions";
import Invoice from "../invoice/Invoice";
import { useReactToPrint } from "react-to-print";
import moment from "moment";
import Modal from "../ui/Modal";
import { CreditCard, ReceiptText, Trash2 } from "lucide-react";
import PaymentMethod from "../payment/PaymentMethod";
import { Button } from "../ui/Button";
import momentInstance from "@/utils/momentConfig";

interface Props {
  order: OrderInterface & { user: UserInterface };
  mutate: () => void;
}

/** Quick-select denominations (IDR) */
const DENOMINATIONS = [2000, 5000, 10000, 20000, 50000, 100000];

const CashCalculator = ({ total }: { total: number }) => {
  const [cashReceived, setCashReceived] = useState<string>("");

  useEffect(() => {
    setCashReceived("");
  }, [total]);

  const cashNumber = Number(cashReceived.replace(/\D/g, "")) || 0;
  const change = cashNumber - total;
  const isEnough = cashNumber >= total;

  const handleInput = (value: string) => {
    const digits = value.replace(/\D/g, "");
    setCashReceived(digits ? Number(digits).toLocaleString("id-ID") : "");
  };

  const addDenomination = (denom: number) => {
    const current = Number(cashReceived.replace(/\D/g, "")) || 0;
    setCashReceived((current + denom).toLocaleString("id-ID"));
  };

  return (
    <div className="rounded-2xl border border-border bg-muted/40 p-4 flex flex-col gap-3">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
        Kalkulator Kembalian (Tunai)
      </p>

      {/* Quick denomination buttons */}
      <div className="grid grid-cols-3 gap-1.5">
        {DENOMINATIONS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => addDenomination(d)}
            className="text-xs border border-border rounded-lg px-2 py-1.5 bg-background hover:bg-primary/10 hover:border-primary transition-colors cursor-pointer text-foreground"
          >
            +{priceFormat(d)}
          </button>
        ))}
      </div>

      {/* Cash received input */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground shrink-0">Rp</span>
        <input
          type="text"
          inputMode="numeric"
          value={cashReceived}
          onChange={(e) => handleInput(e.target.value)}
          placeholder="0"
          className="flex-1 border border-border rounded-lg px-3 py-1.5 text-sm text-right bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        <button
          type="button"
          onClick={() => setCashReceived(total.toLocaleString("id-ID"))}
          className="text-xs border border-border rounded-lg px-2.5 py-1.5 bg-background hover:bg-green-50 hover:border-green-400 hover:text-green-700 text-muted-foreground transition-colors cursor-pointer shrink-0"
          title="Uang pas"
        >
          Pas
        </button>
        <button
          type="button"
          onClick={() => setCashReceived("")}
          className="text-xs border border-border rounded-lg px-2.5 py-1.5 bg-background hover:bg-destructive/10 hover:border-destructive hover:text-destructive text-muted-foreground transition-colors cursor-pointer shrink-0"
          title="Reset"
        >
          ✕
        </button>
      </div>

      {/* Change result */}
      <div
        className={`flex justify-between items-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
          cashNumber === 0
            ? "bg-muted text-muted-foreground"
            : isEnough
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-destructive/10 text-destructive border border-destructive/25"
        }`}
      >
        <span>Kembalian</span>
        <span>
          {cashNumber === 0
            ? "—"
            : isEnough
              ? `Rp ${priceFormat(change)}`
              : `Kurang Rp ${priceFormat(Math.abs(change))}`}
        </span>
      </div>
    </div>
  );
};

const OrderDetailPanel = ({ order, mutate }: Props) => {
  const [modalState, setModalState] = useState<{
    type: "payment" | "edit" | "delete";
    isOpen: boolean;
  } | null>(null);

  const {
    handlePayment,
    paymentOptions,
    paymentMethod,
    setPaymentMethod,
    paymentSuccess,
    onClosePaymentSuccessAlert,
  } = usePayment({ orderId: order.orderId, mutate });

  const { handleDeleteOrder } = useOrderActions();

  const closeModal = useCallback(() => setModalState(null), []);

  const openPayment = () => setModalState({ type: "payment", isOpen: true });

  const openEdit = () => setModalState({ type: "edit", isOpen: true });

  const openDelete = () => setModalState({ type: "delete", isOpen: true });
  const [isDeleting, setIsDeleting] = useState(false);

  const confirmDelete = async () => {
    setIsDeleting(true);
    await handleDeleteOrder(order.orderId, mutate, closeModal);
    setIsDeleting(false);
  };

  const contentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef });

  return (
    <>
      {/* ================= DETAIL UI (YOUR STYLE) ================= */}
      <aside className="rounded-2xl border border-border bg-card p-5 shadow-(--shadow-card) sticky top-0">
        {/* HEADER */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Pesanan #{order.orderId}</h2>

          <PaymentStatus status={order.paymentStatus} />
        </div>

        {/* META */}
        <p className="mt-1 text-xs text-muted-foreground">
          {moment(order.createdAt).format("DD MMMM YYYY HH:mm")}· Kasir{" "}
          {order.user?.name ?? "-"} · {order.paymentMethod ?? "-"}
        </p>

        {/* ITEMS */}
        <ul className="mt-4 flex flex-col gap-3">
          {order.orderDetails.map((d) => (
            <li key={d.orderDetailId} className="flex items-center gap-3">
              {/* IMAGE */}
              {d.menu.menuImageUrl && (
                <img
                  src={d.menu.menuImageUrl}
                  alt={d.menu.menuName}
                  className="h-12 w-12 rounded-lg object-cover"
                />
              )}

              {/* NAME + DESC */}
              <div className="flex-1">
                <p className="text-sm font-semibold">{d.menu.menuName}</p>

                <p className="text-xs text-muted-foreground">
                  {d.quantity} × {priceFormat(d.price)}
                </p>

                {d.notes && (
                  <p className="text-xs italic text-muted-foreground">
                    “{d.notes}”
                  </p>
                )}
              </div>

              {/* SUBTOTAL */}
              <p className="text-sm font-bold tabular-nums">
                {priceFormat(d.subtotal)}
              </p>
            </li>
          ))}
        </ul>

        {/* TOTAL */}
        <div className="mt-5 border-t border-border pt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="text-2xl font-bold tabular-nums">
              {priceFormat(order.total)}
            </span>
          </div>

          {order.paymentMethod && (
            <div className="mt-2 text-xs text-muted-foreground">
              Payment: {order.paymentMethod}
            </div>
          )}
        </div>

        {/* ACTIONS (ALL FEATURES HERE) */}
        <div className="mt-5">
          <ActionButtons
            onPayBill={openPayment}
            onEdit={openEdit}
            onDelete={openDelete}
            onPrintInvoice={handlePrint}
            isPaid={order.paymentStatus === "paid"}
          />
        </div>
      </aside>

      {modalState?.type === "payment" && (
        <Modal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          title={`Bayar Pesanan ${order ? `#${order.orderId}` : ""}`}
          description="Pilih metode pembayaran dan konfirmasi transaksi."
          icon={<ReceiptText className="h-5 w-5" />}
          size="md"
          footer={
            <>
              <Button variant="default" onClick={closeModal}>
                Batal
              </Button>
              <Button
                variant="primary"
                onClick={() => handlePayment(closeModal)}
              >
                <div className="flex items-center justify-center gap-x-2">
                  <CreditCard className="h-4 w-4" /> Proses Bayar
                </div>
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="rounded-2xl border border-border p-4">
              <div className="flex items-start justify-between border-b border-border pb-3">
                <div className="rounded-xl bg-primary-soft px-4 py-3 text-sm font-bold text-primary">
                  #{order?.orderId}
                </div>
                <p className="text-right text-xs text-muted-foreground">
                  {momentInstance(order?.createdAt).format(
                    "DD MMMM YYYY HH:mm",
                  )}
                </p>
              </div>
              <div className="mt-3 space-y-2 text-sm">
                {order?.orderDetails.map((detail) => (
                  <div
                    key={detail.orderDetailId}
                    className="grid grid-cols-[40px_1fr_auto] gap-3"
                  >
                    <span className="text-muted-foreground">
                      {detail.quantity}×
                    </span>
                    <span>{detail.menu.menuName}</span>
                    <span className="font-semibold tabular-nums">
                      {priceFormat(detail.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex justify-between border-t border-border pt-3 text-sm font-bold">
                <span>Total</span>
                <span className="tabular-nums">{priceFormat(order.total)}</span>
              </div>
            </div>
            <PaymentMethod
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod}
              paymentOptions={paymentOptions}
            />

            {/* Cash change calculator — only for CASH */}
            {paymentMethod === "CASH" && <CashCalculator total={order.total} />}
          </div>
        </Modal>
      )}

      {/* ================= EDIT ================= */}
      {modalState?.type === "edit" && (
        <EditOrderModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          selectedOrder={order}
          mutate={mutate}
          paymentOptions={paymentOptions}
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
        />
      )}

      {/* ================= DELETE ================= */}
      {modalState?.type === "delete" && (
        <Modal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          title="Hapus Pesanan"
          description="Tindakan ini akan menghapus pesanan dari daftar sample."
          icon={<Trash2 className="h-5 w-5" />}
          size="sm"
          footer={
            <>
              <Button variant="default" onClick={closeModal}>
                Batal
              </Button>
              <Button
                variant="destructive"
                onClick={confirmDelete}
                isLoading={isDeleting}
                loadingText="Loading"
              >
                Hapus
              </Button>
            </>
          }
        >
          <div className="rounded-2xl border border-destructive/25 bg-destructive/10 p-4 text-sm">
            Yakin ingin menghapus{" "}
            <span className="font-bold">Pesanan #{order?.orderId}</span>? Total
            transaksi sebesar{" "}
            <span className="font-bold tabular-nums">
              {priceFormat(order?.total ?? 0)}
            </span>{" "}
            tidak akan tampil lagi.
          </div>
        </Modal>
      )}

      {/* ================= SUCCESS ================= */}
      {paymentSuccess && (
        <PaymentSuccessful
          paymentSuccess={paymentSuccess}
          onClose={onClosePaymentSuccessAlert}
          order={order}
        />
      )}

      {/* ================= PRINT ================= */}
      <div className="hidden">
        <Invoice ref={contentRef} order={order} />
      </div>
    </>
  );
};

export default OrderDetailPanel;
