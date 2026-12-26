import { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Printer, X } from 'lucide-react';
import { GYM_CONFIG } from '../config/gymConfig';

export default function DeskQrModal({ onClose }) {
  const qrWrapperRef = useRef(null);
  const registerUrl = `${window.location.origin}/register`;

  const handleDownloadSvg = () => {
    const svg = qrWrapperRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'SARO_Desk_Registration_QR.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-orange-500/30 dark:bg-zinc-900 dark:text-zinc-100">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-zinc-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Desk Registration QR</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Print & place at the front desk</p>
          </div>
          <button
            onClick={onClose}
            className="click-3d rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="my-5 flex flex-col items-center rounded-xl border-2 border-dashed border-orange-300 bg-orange-50/60 p-6 text-center dark:border-orange-500/35 dark:bg-zinc-950/80">
          <span className="mb-1 text-xs font-bold tracking-widest text-orange-600 uppercase dark:text-orange-400">
            {GYM_CONFIG.GYM_NAME}
          </span>
          <p className="mb-4 text-sm font-medium text-slate-700 dark:text-zinc-300">
            Scan to Register & Pay via UPI
          </p>
          <div ref={qrWrapperRef} className="rounded-xl bg-white p-4 shadow-sm">
            <QRCodeSVG value={registerUrl} size={200} level="H" includeMargin />
          </div>
          <p className="mt-3 break-all text-xs text-slate-500 dark:text-zinc-400">{registerUrl}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleDownloadSvg}
            className="click-3d flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            <Download className="h-4 w-4" />
            Download QR
          </button>
          <button
            onClick={handlePrint}
            className="click-3d flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:from-orange-400 hover:to-orange-500"
          >
            <Printer className="h-4 w-4" />
            Print Poster
          </button>
        </div>
      </div>
    </div>
  );
}

