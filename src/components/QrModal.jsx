import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { X, QrCode, Users, Copy, Check, Wifi } from 'lucide-react';

export default function QrModal({ isOpen, onClose, totalCount = 0 }) {
  const [url, setUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [lanIp, setLanIp] = useState('');
  const [isCloud, setIsCloud] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const host = window.location.hostname;
    const guessedCloud =
      Boolean(host) &&
      host !== 'localhost' &&
      host !== '127.0.0.1' &&
      !/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);

    fetch('/api/info')
      .then((r) => r.json())
      .then((data) => {
        setLanIp(data.lanIp || '');
        setIsCloud(typeof data.isCloud === 'boolean' ? data.isCloud : guessedCloud);
        if (!url) {
          setUrl(data.registerUrl || `${window.location.origin}/register`);
        }
      })
      .catch(() => {
        setIsCloud(guessedCloud);
        if (!url) setUrl(`${window.location.origin}/register`);
      });
  }, [isOpen]);

  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, {
      width: 340,
      margin: 2,
      color: { dark: '#1f0306', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [url]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl border-2 border-amber-400/80 bg-gradient-to-b from-[#0b3b24] to-[#062215] p-6 text-center shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-amber-100 transition hover:bg-white/20"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-1 inline-flex items-center gap-2 text-amber-300">
          <QrCode className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-widest">
            Quét Mã Đăng Ký Sự Kiện
          </span>
        </div>
        <h3 className="gold-text text-2xl font-black uppercase">
          QUÉT QR NHẬN MÃ NOEL
        </h3>

        <div className="mx-auto my-5 inline-block rounded-2xl border-4 border-amber-300 bg-white p-3 shadow-xl">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR Code Đăng Ký" className="h-64 w-64 sm:h-72 sm:w-72" />
          ) : (
            <div className="flex h-64 w-64 items-center justify-center text-slate-500">
              Đang tạo mã QR...
            </div>
          )}
        </div>

        {/* Live participant count */}
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-950/70 px-4 py-1.5 text-sm font-bold text-emerald-200">
          <Users className="h-4 w-4 text-amber-300" />
          Đã đăng ký: <span className="text-base text-amber-300">{totalCount}</span> người
        </div>

        {/* Editable URL + LAN info */}
        <div className="space-y-2 text-left">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-amber-200/90">
            <Wifi className="h-3.5 w-3.5" />
            {isCloud
              ? 'Đường dẫn đăng ký (Quét bằng 4G/5G hoặc Wi-Fi bất kỳ):'
              : `Đường dẫn đăng ký (cùng Wi-Fi ${lanIp ? `• IP: ${lanIp}` : ''}):`}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full rounded-xl border border-amber-400/40 bg-black/35 px-3 py-2 text-xs text-amber-100 focus:border-amber-300 focus:outline-none"
            />
            <button
              onClick={handleCopy}
              className="shrink-0 rounded-xl bg-amber-400/20 p-2 text-amber-200 transition hover:bg-amber-400/35"
              title="Sao chép link"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-[11px] text-emerald-200/75">
            {isCloud
              ? '* Điện thoại dùng 4G/5G hoặc Wi-Fi bất kỳ quét mã sẽ mở thẳng trang đăng ký.'
              : '* Điện thoại cùng mạng Wi-Fi quét mã sẽ mở thẳng trang đăng ký.'}
          </p>
        </div>
      </div>
    </div>
  );
}
