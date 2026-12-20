"use client";

import { useEffect } from "react";
import { CheckCircle2, Printer, X } from "lucide-react";
import { formatRupiah } from "@/lib/pos-math";
import {
  formatWaktuJakarta,
  labelJenisLayanan,
  labelMetodeBayar,
} from "@/lib/shift-validation";
import type { TransaksiReceiptData } from "@/types/pos";

export function ReceiptModal({
  receipt,
  onClose,
}: {
  receipt: TransaksiReceiptData;
  onClose: () => void;
}) {
  useEffect(() => {
    document.body.classList.add("printing-receipt");
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.classList.remove("printing-receipt");
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/55 p-4 print:static print:block print:bg-white print:p-0"
    >
      <div className="print-receipt-box w-full max-w-sm rounded-[10px] border border-rule bg-paper p-5 shadow-xl print:max-w-[80mm] print:rounded-none print:border-0 print:shadow-none">
        {/* Status Banner (non-print) */}
        <div className="no-print mb-4 flex items-center justify-between gap-2 border-b border-rule pb-3">
          <div className="flex items-center gap-2 text-ok">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span
              id="receipt-dialog-title"
              className="text-sm font-extrabold"
            >
              Transaksi Tersimpan
            </span>
          </div>
          <button
            type="button"
            aria-label="Tutup struk"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-rule bg-cream text-ink hover:bg-sand"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {receipt.idempotent_replay ? (
          <p className="no-print mb-3 rounded-[6px] border border-warn/30 bg-warn-bg px-3 py-2 text-xs font-semibold text-warn">
            Permintaan terverifikasi ulang — sistem mencegah duplikasi transaksi.
          </p>
        ) : null}

        {/* Isi Struk Thermal */}
        <div className="font-mono text-xs leading-relaxed text-ink">
          <div className="text-center">
            <p className="text-sm font-bold tracking-wide uppercase">
              Warteg Pak Sanam
            </p>
            <p className="text-[11px] text-ink-soft print:text-black">
              Jl. BDN 1, Cilandak Barat
            </p>
            <p className="text-[11px] text-ink-soft print:text-black">
              Jakarta Selatan · WA 0857-8342-3626
            </p>
          </div>

          <div className="nota-rule my-3" />

          <dl className="space-y-0.5 text-[11px]">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-soft print:text-black">No. Struk</dt>
              <dd className="font-bold">{receipt.kode_struk}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-soft print:text-black">Waktu</dt>
              <dd>{formatWaktuJakarta(receipt.created_at)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-soft print:text-black">Kasir</dt>
              <dd>{receipt.kasir_nama}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-soft print:text-black">Shift</dt>
              <dd>#{receipt.shift_id}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-soft print:text-black">Layanan</dt>
              <dd>{labelJenisLayanan(receipt.jenis_layanan)}</dd>
            </div>
          </dl>

          <div className="nota-rule my-3" />

          <ul className="space-y-1.5">
            {receipt.items.map((item, idx) => (
              <li key={`${item.nama_menu_snapshot}-${idx}`}>
                <p className="font-semibold">{item.nama_menu_snapshot}</p>
                <div className="flex justify-between tabular-nums text-[11px]">
                  <span className="text-ink-soft print:text-black">
                    {item.qty} × {formatRupiah(item.harga_satuan)}
                  </span>
                  <span className="font-semibold">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="nota-rule my-3" />

          <dl className="space-y-1 tabular-nums">
            <div className="flex justify-between text-sm font-bold">
              <dt>TOTAL</dt>
              <dd>{formatRupiah(receipt.total_tagihan)}</dd>
            </div>
            <div className="flex justify-between text-[11px]">
              <dt>Metode Bayar</dt>
              <dd className="font-semibold">
                {labelMetodeBayar(receipt.metode_bayar)}
              </dd>
            </div>
            <div className="flex justify-between text-[11px]">
              <dt>Diterima</dt>
              <dd>{formatRupiah(receipt.uang_diterima)}</dd>
            </div>
            <div className="flex justify-between text-xs font-bold">
              <dt>Kembalian</dt>
              <dd>{formatRupiah(receipt.uang_kembalian)}</dd>
            </div>
          </dl>

          {receipt.catatan ? (
            <>
              <div className="nota-rule my-3" />
              <p className="text-[11px]">
                Catatan: <span>{receipt.catatan}</span>
              </p>
            </>
          ) : null}

          <div className="nota-rule my-3" />

          <p className="text-center text-[11px] text-ink-soft print:text-black">
            Terima kasih telah berkunjung!
            <br />
            Simpan struk ini sebagai bukti pembayaran.
          </p>
        </div>

        {/* Tombol Aksi (non-print) */}
        <div className="no-print mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[6px] bg-ink px-3 text-xs font-bold text-paper hover:bg-ink/90"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak Struk
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[6px] bg-accent px-3 text-xs font-bold text-paper hover:bg-accent-deep"
          >
            Transaksi Baru
          </button>
        </div>
      </div>
    </div>
  );
}
