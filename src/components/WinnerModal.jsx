import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, X, Trophy } from 'lucide-react';
import { christmasAudio } from '../utils/audio';

export default function WinnerModal({ winners = [], onClose }) {
  useEffect(() => {
    if (!winners || winners.length === 0) return;

    christmasAudio.playWinFanfare();

    // Multi-burst festive Christmas confetti
    const colors = ['#facc15', '#dc2626', '#16a34a', '#ffffff', '#fb923c'];
    const fire = (originX) => {
      confetti({
        particleCount: 75,
        spread: 80,
        origin: { x: originX, y: 0.6 },
        colors,
        zIndex: 999,
      });
    };

    fire(0.2);
    fire(0.8);
    const t1 = setTimeout(() => fire(0.5), 350);
    const t2 = setTimeout(() => {
      fire(0.25);
      fire(0.75);
    }, 850);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [winners]);

  if (!winners || winners.length === 0) return null;

  const isSingle = winners.length === 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border-2 border-amber-400/80 bg-gradient-to-b from-[#5e0b15] via-[#3d060d] to-[#1f0306] p-6 text-center shadow-[0_0_80px_rgba(250,204,21,0.35)] sm:p-8">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-amber-100 transition hover:bg-white/20"
          title="Đóng"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="mb-6 flex flex-col items-center">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-amber-300/50 bg-amber-400/15 px-4 py-1 text-xs font-bold uppercase tracking-widest text-amber-200">
            <Trophy className="h-4 w-4 text-amber-300" />
            Chúc Mừng Người May Mắn
            <Sparkles className="h-4 w-4 text-amber-300" />
          </div>
          <h2 className="gold-text text-3xl font-black uppercase tracking-wide sm:text-4xl">
            {isSingle ? 'KẾT QUẢ TRÚNG THƯỞNG' : `DANH SÁCH ${winners.length} MÃ TRÚNG THƯỞNG`}
          </h2>
        </div>

        {/* Winner cards with staggered 3D flip-in animation (ONLY code + fullName) */}
        <div
          className={`mx-auto grid gap-4 ${
            isSingle
              ? 'max-w-sm grid-cols-1'
              : winners.length === 2
              ? 'max-w-2xl grid-cols-1 sm:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
          }`}
        >
          {winners.map((w, idx) => (
            <div
              key={w.id || w.code}
              style={{ animationDelay: `${idx * 140}ms` }}
              className="animate-winner-card lucky-card relative overflow-hidden rounded-2xl px-5 py-6 text-center"
            >
              <div className="text-xs font-extrabold uppercase tracking-widest text-amber-800">
                🎄 Mã Dự Thưởng
              </div>
              <div
                className={`mt-1.5 font-black tracking-wider text-[#9b111e] ${
                  isSingle ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                {w.code}
              </div>
              <div className="mx-auto my-2.5 h-px w-4/5 bg-amber-600/35" />
              <div
                className={`font-extrabold text-slate-900 ${
                  isSingle ? 'text-2xl' : 'text-lg'
                }`}
              >
                {w.fullName}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-7">
          <button
            onClick={onClose}
            className="gold-spin-btn rounded-2xl px-8 py-3 text-base font-black uppercase tracking-wider text-[#4a0e0e]"
          >
            Tiếp Tục Quay
          </button>
        </div>
      </div>
    </div>
  );
}
