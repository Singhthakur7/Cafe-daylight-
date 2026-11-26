import { X, Printer, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { Order } from '../types';
import { CAFE_INFO } from '../data/initialData';

interface ThermalBillModalProps {
  order: Order | null;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

export function ThermalBillModal({ order, onClose, onNotify }: ThermalBillModalProps) {
  const [copied, setCopied] = useState(false);

  if (!order) return null;

  const formattedDate = new Date(order.createdAt).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const buildPlainTextReceipt = () => {
    const lines = [
      '================================',
      '   CAFE CRAZY DELIGHT - BAKAL   ',
      '     कैफे क्रेजी डिलाईट • बाकल     ',
      `Ph: ${CAFE_INFO.phonePrimaryRaw} / ${CAFE_INFO.phoneSecondaryRaw}`,
      '================================',
      `Order ID : ${order.id}`,
      `Date     : ${formattedDate}`,
      `Type     : ${order.orderType}`,
      `Payment  : ${order.paymentMethod}`,
      '--------------------------------',
      `Customer : ${order.customerName}`,
      `Phone    : +91 ${order.customerPhone}`,
      `Detail   : ${order.addressOrTable}`,
      order.cookingNote ? `Note     : ${order.cookingNote}` : '',
      '--------------------------------',
      'ITEM                 QTY    AMT',
      '--------------------------------',
      ...order.items.map(
        (item) =>
          `${item.name.slice(0, 20).padEnd(20)} x${String(item.quantity).padEnd(3)} ₹${item.price * item.quantity}`
      ),
      '--------------------------------',
      `Item Total          : ₹${order.itemTotal}`,
      `Delivery Charge     : ${order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}`,
      `Platform Fee        : ₹0`,
      '================================',
      `GRAND TOTAL         : ₹${order.grandTotal}`,
      '================================',
      '  Thank you for ordering fresh! ',
    ].filter(Boolean);
    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextReceipt());
      setCopied(true);
      onNotify('Receipt copied to clipboard', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Receipt ready to print', 'info');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[390px] bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-700 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white">KOT & Thermal Receipt</span>
            <span className="text-xs font-mono text-slate-400">{order.id}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close receipt"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto bg-slate-800/60">
          <div
            id="thermal-receipt-print"
            className="bg-white text-slate-900 rounded-xl p-5 font-mono text-[12px] leading-relaxed shadow-md"
          >
            <div className="text-center border-b border-dashed border-slate-400 pb-3">
              <div className="text-sm font-bold tracking-wide text-slate-950">
                CAFE CRAZY DELIGHT - BAKAL
              </div>
              <div className="text-[11px] font-sans font-semibold text-slate-700 mt-0.5">
                कैफे क्रेजी डिलाईट • बाकल (100% Pure Veg)
              </div>
              <div className="text-[11px] text-slate-600 mt-1">
                Ph: {CAFE_INFO.phonePrimaryRaw} / {CAFE_INFO.phoneSecondaryRaw}
              </div>
            </div>

            <div className="py-3 border-b border-dashed border-slate-400 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-600">ORDER ID:</span>
                <span className="font-bold text-slate-950">{order.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">DATE/TIME:</span>
                <span className="tabular-nums">{formattedDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">ORDER TYPE:</span>
                <span className="font-semibold">{order.orderType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">PAYMENT:</span>
                <span className="font-semibold">
                  {order.paymentMethod.includes('UPI') ? 'UPI PAID (DEMO)' : 'CASH / COD'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">STATUS:</span>
                <span className="font-bold">{order.status.toUpperCase()}</span>
              </div>
            </div>

            <div className="py-2.5 border-b border-dashed border-slate-400 text-[11px] space-y-0.5">
              <div>
                <span className="text-slate-600">CUST: </span>
                <span className="font-bold">{order.customerName}</span> ({order.customerPhone})
              </div>
              <div>
                <span className="text-slate-600">
                  {order.orderType === 'Dine-In' ? 'TABLE: ' : 'ADDR: '}
                </span>
                <span>{order.addressOrTable}</span>
              </div>
              {order.cookingNote && (
                <div className="mt-1 bg-amber-50 border border-amber-200 px-2 py-1 rounded text-amber-950">
                  <span className="font-bold">KOT NOTE:</span> {order.cookingNote}
                </div>
              )}
            </div>

            <div className="py-3 border-b border-dashed border-slate-400">
              <div className="grid grid-cols-12 text-[10px] font-bold text-slate-500 pb-1.5 border-b border-slate-200">
                <span className="col-span-7">ITEM</span>
                <span className="col-span-2 text-center">QTY</span>
                <span className="col-span-3 text-right">AMT</span>
              </div>
              <div className="divide-y divide-dotted divide-slate-200">
                {order.items.map((item) => (
                  <div
                    key={item.menuItemId}
                    className="grid grid-cols-12 py-1.5 text-[11px] items-start"
                  >
                    <span className="col-span-7 pr-1 font-medium text-slate-900">
                      {item.name}
                    </span>
                    <span className="col-span-2 text-center tabular-nums">x{item.quantity}</span>
                    <span className="col-span-3 text-right font-semibold tabular-nums">
                      ₹{item.price * item.quantity}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 space-y-1 text-[11px]">
              <div className="flex justify-between text-slate-600">
                <span>Item Subtotal</span>
                <span className="tabular-nums">₹{order.itemTotal}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Fee</span>
                <span className="tabular-nums">
                  {order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Platform Fee</span>
                <span className="tabular-nums">₹0</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-950 pt-2 mt-1 border-t border-slate-900">
                <span>GRAND TOTAL</span>
                <span className="tabular-nums">₹{order.grandTotal}</span>
              </div>
            </div>

            <div className="text-center text-[10px] text-slate-500 pt-4 mt-3 border-t border-dashed border-slate-300">
              <div>Direct Cafe Order • 0% Commission</div>
              <div className="font-semibold text-slate-700 mt-0.5">
                Thank You! Visit Again at Bakal
              </div>
            </div>
          </div>
        </div>

        <div className="p-3.5 bg-slate-900 border-t border-slate-800 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy Bill'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[44px] rounded-xl bg-[#E23744] hover:bg-[#C81E2B] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print KOT / Bill
          </button>
        </div>
      </div>
    </div>
  );
}
