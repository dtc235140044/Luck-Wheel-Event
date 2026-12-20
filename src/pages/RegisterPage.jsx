import React, { useEffect, useState } from 'react';
import { CheckCircle2, Sparkles, Gift, Copy, Check } from 'lucide-react';
import Snowfall from '../components/Snowfall';
import { CornerGarland, GiftBox, CandyCane } from '../components/ChristmasDecor';
import {
  loadDeviceLock,
  saveDeviceLock,
  clearSavedTicket,
  getHardwareFingerprint,
} from '../utils/deviceLock';

function LetterIcon() {
  return (
    <svg viewBox="0 0 44 44" className="h-10 w-10 shrink-0" fill="none">
      <rect x="5" y="7" width="28" height="30" rx="3" fill="#fef9c3" stroke="#92400e" strokeWidth="1.8" />
      <line x1="10" y1="15" x2="27" y2="15" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
      <line x1="10" y1="21" x2="25" y2="21" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
      <path d="M11 31 L19 26 L27 31" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="19" cy="29" r="3" fill="#dc2626" />
      {/* Green quill */}
      <path d="M26 24 L38 8 C 33 10, 29 14, 26 24 Z" fill="#15803d" stroke="#064e3b" strokeWidth="1.2" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 44 44" className="h-10 w-10 shrink-0" fill="none">
      <path d="M22 7 C 13 10, 11 24, 9 31 L 35 31 C 33 24, 31 10, 22 7 Z" fill="#facc15" stroke="#92400e" strokeWidth="1.8" />
      <ellipse cx="22" cy="31" rx="13" ry="3.5" fill="#d97706" />
      <circle cx="22" cy="35" r="3.5" fill="#fef08a" stroke="#92400e" strokeWidth="1.2" />
      <path d="M16 9 C 19 5, 25 5, 28 9" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function SnowCap() {
  return (
    <div className="pointer-events-none absolute -top-1.5 left-2 right-2 h-3.5 overflow-hidden rounded-t-xl">
      <svg viewBox="0 0 320 18" preserveAspectRatio="none" className="h-full w-full">
        <path
          d="M0 0 L320 0 L320 9 Q295 16 268 9 Q240 4 210 11 Q175 16 145 8 Q115 2 85 11 Q50 17 24 8 Q10 4 0 9 Z"
          fill="#ffffff"
          opacity="0.95"
        />
      </svg>
    </div>
  );
}

function formatDobInput(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseDobToIso(input) {
  const match = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(String(input || '').trim());
  if (!match) return null;
  const day = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const year = parseInt(match[3], 10);
  const currentYear = new Date().getFullYear();

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > currentYear) {
    return null;
  }

  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day ||
    d.getTime() > Date.now()
  ) {
    return null;
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [hardwareFingerprint, setHardwareFingerprint] = useState('');
  const [checkingDevice, setCheckingDevice] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function verifyDeviceStatus() {
      const local = await loadDeviceLock();
      if (cancelled) return;
      setDeviceId(local.deviceId);
      setHardwareFingerprint(local.hardwareFingerprint || '');

      try {
        const params = new URLSearchParams({ deviceId: local.deviceId });
        if (local.hardwareFingerprint) {
          params.set('fp', local.hardwareFingerprint);
        }
        const res = await fetch(`/api/my-registration?${params.toString()}`, {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        const data = await res.json();
        if (cancelled) return;

        if (res.ok && data.ok) {
          const resolvedId = data.deviceId || local.deviceId;
          setDeviceId(resolvedId);

          if (data.registered && data.participant) {
            await saveDeviceLock(resolvedId, data.participant);
            if (!cancelled) {
              setResult({
                ok: true,
                existing: true,
                reason: 'device',
                participant: data.participant,
              });
            }
          } else {
            await clearSavedTicket(resolvedId);
            if (!cancelled) {
              setResult(null);
            }
          }
        }
      } catch {
        // Offline fallback: still display locally cached ticket if available
        if (!cancelled && local.participant?.code) {
          setResult({
            ok: true,
            existing: true,
            reason: 'device',
            participant: local.participant,
          });
        }
      } finally {
        if (!cancelled) {
          setCheckingDevice(false);
        }
      }
    }

    verifyDeviceStatus();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const isoDob = parseDobToIso(dob);
    if (!isoDob) {
      setError('Ngày sinh không hợp lệ. Vui lòng nhập đúng định dạng dd/mm/yyyy (ví dụ: 25/12/2000).');
      return;
    }
    setLoading(true);
    try {
      let currentDeviceId = deviceId;
      let currentFp = hardwareFingerprint;
      if (!currentDeviceId) {
        const local = await loadDeviceLock();
        currentDeviceId = local.deviceId;
        currentFp = local.hardwareFingerprint || '';
        setDeviceId(currentDeviceId);
        setHardwareFingerprint(currentFp);
      } else if (!currentFp) {
        currentFp = getHardwareFingerprint();
        setHardwareFingerprint(currentFp);
      }

      const res = await fetch('/api/register', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          dob: isoDob,
          deviceId: currentDeviceId,
          hardwareFingerprint: currentFp,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Đăng ký không thành công. Vui lòng thử lại.');
      }

      const resolvedId = data.deviceId || currentDeviceId;
      setDeviceId(resolvedId);
      await saveDeviceLock(resolvedId, data.participant);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    if (!result?.participant?.code) return;
    navigator.clipboard?.writeText(result.participant.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="register-bg relative flex min-h-screen w-full items-center justify-center overflow-hidden px-3 py-6">
      <Snowfall count={60} zIndex={5} />

      {/* Top corner garlands */}
      <div className="pointer-events-none fixed left-0 top-0 z-10 w-44 sm:w-56">
        <CornerGarland />
      </div>
      <div className="pointer-events-none fixed right-0 top-0 z-10 w-44 sm:w-56">
        <CornerGarland flip />
      </div>

      {/* Main Christmas Card */}
      <div className="relative z-20 w-full max-w-md rounded-2xl border-2 border-amber-400/70 bg-[#06181e]/90 px-5 pb-7 pt-9 shadow-[0_0_50px_rgba(0,0,0,0.75)] backdrop-blur-sm sm:px-7">
        {/* Side fairy lights */}
        <div className="pointer-events-none absolute -left-2 top-16 flex flex-col gap-6">
          {['#fbbf24', '#ef4444', '#38bdf8', '#4ade80', '#fbbf24', '#ef4444'].map((c, i) => (
            <span
              key={i}
              style={{ backgroundColor: c, boxShadow: `0 0 12px ${c}`, animationDelay: `${i * 0.35}s` }}
              className="animate-twinkle h-2.5 w-2.5 rounded-full"
            />
          ))}
        </div>
        <div className="pointer-events-none absolute -right-2 top-16 flex flex-col gap-6">
          {['#4ade80', '#fbbf24', '#ef4444', '#38bdf8', '#4ade80', '#fbbf24'].map((c, i) => (
            <span
              key={i}
              style={{ backgroundColor: c, boxShadow: `0 0 12px ${c}`, animationDelay: `${i * 0.4}s` }}
              className="animate-twinkle h-2.5 w-2.5 rounded-full"
            />
          ))}
        </div>

        {/* Floating candy canes */}
        <CandyCane className="pointer-events-none absolute -left-5 top-1/2 hidden w-10 -rotate-12 sm:block" />
        <CandyCane flip className="pointer-events-none absolute -right-5 top-1/3 hidden w-10 rotate-12 sm:block" />

        {/* Header */}
        <div className="mb-6 text-center">
          <div className="inline-flex items-center justify-center gap-2">
            <span className="text-3xl">🎅</span>
            <span className="font-script text-4xl font-bold text-amber-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
              Đăng ký
            </span>
          </div>
          <h1 className="gold-text mt-1 text-3xl font-black tracking-wide sm:text-4xl">
            ĐĂNG KÝ THAM GIA
          </h1>
          <p className="mt-1.5 text-sm font-medium text-amber-100/90">
            Nhận lượt quay may mắn Giáng sinh!
          </p>
        </div>

        {checkingDevice ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="mb-3 h-10 w-10 animate-spin rounded-full border-4 border-amber-300/30 border-t-amber-300" />
            <p className="text-sm font-semibold text-amber-100/90">
              Đang kiểm tra thông tin thiết bị...
            </p>
          </div>
        ) : !result ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Field 1: Họ và tên */}
            <div className="relative rounded-2xl border-2 border-amber-500/80 bg-gradient-to-b from-[#fffef7] to-[#f9ecd0] px-4 py-3 text-slate-900 shadow-lg">
              <SnowCap />
              <div className="flex items-center gap-3">
                <LetterIcon />
                <div className="min-w-0 flex-1">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    HỌ VÀ TÊN
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Văn A"
                    className="mt-0.5 w-full bg-transparent text-base font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Field 2: Số điện thoại */}
            <div className="relative rounded-2xl border-2 border-amber-500/80 bg-gradient-to-b from-[#fffef7] to-[#f9ecd0] px-4 py-3 text-slate-900 shadow-lg">
              <SnowCap />
              <div className="flex items-center gap-3">
                <BellIcon />
                <div className="min-w-0 flex-1">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    SỐ ĐIỆN THOẠI
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Nhập số điện thoại của bạn"
                    className="mt-0.5 w-full bg-transparent text-base font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Field 3: Ngày sinh */}
            <div className="relative rounded-2xl border-2 border-amber-500/80 bg-gradient-to-b from-[#fffef7] to-[#f9ecd0] px-4 py-3 text-slate-900 shadow-lg">
              <SnowCap />
              <div className="flex items-center gap-3">
                <GiftBox color="red" className="h-10 w-10 shrink-0" />
                <div className="min-w-0 flex-1">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    NGÀY SINH
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="bday"
                    required
                    maxLength={10}
                    value={dob}
                    onChange={(e) => setDob(formatDobInput(e.target.value))}
                    placeholder="dd/mm/yyyy (VD: 25/12/2000)"
                    className="mt-0.5 w-full bg-transparent text-base font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-400/70 bg-red-950/80 px-4 py-2.5 text-center text-sm font-medium text-red-200">
                {error}
              </div>
            )}

            {/* Submit button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="shimmer-sweep relative w-full overflow-hidden rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-[#b91c1c] via-[#991b1b] to-[#6b0f13] px-6 py-4 text-center shadow-[0_8px_25px_rgba(185,28,28,0.55)] transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
              >
                <SnowCap />
                <span className="block text-lg font-black uppercase tracking-wide text-amber-100 drop-shadow">
                  {loading ? 'ĐANG CẤP MÃ DỰ THƯỞNG...' : 'ĐĂNG KÝ NGAY'}
                </span>
                {!loading && (
                  <span className="block text-base font-extrabold uppercase tracking-wider text-amber-300 drop-shadow">
                    NHẬN LƯỢT QUAY!
                  </span>
                )}
              </button>
            </div>
          </form>
        ) : (
          /* Success Ticket View */
          <div className="animate-winner-card space-y-5 text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-900/50 px-4 py-1.5 text-xs font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              {result.existing
                ? 'Thiết bị này đã đăng ký! Mỗi thiết bị chỉ nhận 1 mã dự thưởng.'
                : 'Đăng ký tham gia thành công!'}
            </div>

            <div className="lucky-card relative overflow-hidden rounded-2xl px-5 py-6 text-center text-red-950">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-800">
                <Sparkles className="h-4 w-4 text-amber-600" />
                Mã Dự Thưởng Của Bạn
                <Sparkles className="h-4 w-4 text-amber-600" />
              </div>

              <div className="my-3 text-4xl font-black tracking-widest text-[#9b111e] sm:text-5xl">
                {result.participant.code}
              </div>

              <div className="mx-auto my-2 h-px w-3/4 bg-amber-500/40" />

              <div className="text-lg font-extrabold text-slate-900">
                {result.participant.fullName}
              </div>
              <div className="mt-1 text-xs font-medium text-slate-600">
                SĐT: {result.participant.phone}
              </div>

              <button
                type="button"
                onClick={copyCode}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-red-900/10 px-4 py-1.5 text-xs font-bold text-red-900 transition hover:bg-red-900/20"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Đã sao chép mã!' : 'Sao chép mã'}
              </button>
            </div>

            <p className="text-xs leading-relaxed text-amber-100/80">
              Hãy chụp ảnh màn hình lại để giữ mã dự thưởng <strong className="text-amber-300">{result.participant.code}</strong>. Chúc bạn gặp thật nhiều may mắn trong đêm Giáng sinh! 🎄🎁
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-amber-100/75">
          <p>Thông tin của bạn được bảo mật hoàn toàn</p>
          <p className="mt-0.5 font-semibold text-amber-200">• Giáng sinh an lành! •</p>
        </div>

        {/* Bottom corner gift boxes */}
        <div className="pointer-events-none absolute -bottom-4 -left-4 flex items-end gap-1">
          <GiftBox color="red" className="h-12 w-12 -rotate-6" />
          <GiftBox color="green" className="h-9 w-9 rotate-6" />
        </div>
        <div className="pointer-events-none absolute -bottom-4 -right-4 flex items-end gap-1">
          <GiftBox color="green" className="h-9 w-9 -rotate-6" />
          <GiftBox color="red" className="h-12 w-12 rotate-6" />
        </div>
      </div>
    </div>
  );
}
