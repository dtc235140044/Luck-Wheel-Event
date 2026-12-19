import React, { useEffect, useRef, useMemo } from 'react';
import { christmasAudio } from '../utils/audio';

const PLACEHOLDER_CARDS = [
  { id: 'p1', code: 'NOEL20261', fullName: 'Đang chờ người chơi' },
  { id: 'p2', code: 'NOEL20262', fullName: 'Quét mã QR tham gia' },
  { id: 'p3', code: 'NOEL20263', fullName: 'Giáng Sinh An Lành' },
  { id: 'p4', code: 'NOEL20264', fullName: 'Chúc Bạn May Mắn' },
  { id: 'p5', code: 'NOEL20265', fullName: 'Vòng Quay Kỳ Diệu' },
  { id: 'p6', code: 'NOEL20266', fullName: 'Quà Tặng Bất Ngờ' },
  { id: 'p7', code: 'NOEL20267', fullName: 'Đêm Hội Giáng Sinh' },
  { id: 'p8', code: 'NOEL20268', fullName: 'Rinh Quà Cực Đỉnh' },
  { id: 'p9', code: 'NOEL20269', fullName: 'Săn Mã May Mắn' },
  { id: 'p10', code: 'NOEL20270', fullName: 'Mùa Đông Ấm Áp' },
];

const RADIUS_X = 310;
const RADIUS_Z = 165;

function computeCardPlacement(idx, count, currentAngle) {
  const thetaDeg = (idx * (360 / count) + currentAngle) % 360;
  const thetaRad = (thetaDeg * Math.PI) / 180;

  const x = Math.sin(thetaRad) * RADIUS_X;
  const z = Math.cos(thetaRad) * RADIUS_Z;
  const depthNorm = (z + RADIUS_Z) / (2 * RADIUS_Z); // 0 (back) -> 1 (front)

  // Front 5 cards are big and crisp; back cards tuck behind the globe cleanly
  const scale = 0.64 + depthNorm * 0.44;
  const opacity = depthNorm < 0.25 ? 0 : Math.min(1, (depthNorm - 0.22) * 1.45);
  const rotateY = -Math.sin(thetaRad) * 44;
  const zIndex = z >= -20 ? Math.round(25 + depthNorm * 35) : Math.round(depthNorm * 8);
  const isFront = depthNorm > 0.9;

  return {
    transform: `translate3d(${x.toFixed(1)}px, ${(62 + (1 - depthNorm) * -18).toFixed(1)}px, 0) scale(${scale.toFixed(3)}) perspective(780px) rotateY(${rotateY.toFixed(1)}deg)`,
    opacity: opacity.toFixed(3),
    zIndex,
    isFront,
  };
}

const OrnateCorner = React.memo(function OrnateCorner({ className = '' }) {
  return (
    <svg viewBox="0 0 28 28" className={`pointer-events-none h-6 w-6 text-[#c58d28] ${className}`} fill="none">
      <path
        d="M2 24 V6 C2 3.8 3.8 2 6 2 H24 M6 18 V8 C6 6.9 6.9 6 8 6 H18 M10 12 C10 10.5 10.5 10 12 10"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="5.5" cy="5.5" r="1.6" fill="currentColor" />
    </svg>
  );
});

const SnowGlobeCarousel = React.memo(function SnowGlobeCarousel({
  eligible = [],
  isSpinning = false,
  paused = false,
  highlightWinner = null,
}) {
  const angleRef = useRef(0);
  const speedRef = useRef(0.2);
  const lastTickSectorRef = useRef(0);
  const cardRefs = useRef([]);

  // 10 cards around the ring so the front arc is dense & rich (5 big cards always visible across the front)
  const displayCards = useMemo(() => {
    const SLOT_COUNT = 10;
    if (eligible.length === 0) {
      return PLACEHOLDER_CARDS.slice(0, SLOT_COUNT);
    }
    const list = [];
    for (let i = 0; i < SLOT_COUNT; i++) {
      list.push(eligible[i % eligible.length]);
    }
    if (highlightWinner) {
      list[0] = highlightWinner;
    }
    return list;
  }, [eligible, highlightWinner]);

  const count = displayCards.length;

  useEffect(() => {
    if (paused && !isSpinning) {
      for (let idx = 0; idx < count; idx++) {
        const el = cardRefs.current[idx];
        if (el) el.classList.remove('lucky-card-front-spin');
      }
      return;
    }

    let animId;
    let spinStartTime = null;
    const SPIN_DURATION = 4200;

    const applyTransforms = () => {
      const currentAngle = angleRef.current;
      for (let idx = 0; idx < count; idx++) {
        const el = cardRefs.current[idx];
        if (!el) continue;
        const placement = computeCardPlacement(idx, count, currentAngle);
        el.style.transform = placement.transform;
        el.style.opacity = placement.opacity;
        el.style.zIndex = String(placement.zIndex);
        el.classList.toggle('lucky-card-front-spin', placement.isFront && isSpinning);
      }
    };

    const tick = (now) => {
      if (isSpinning) {
        if (spinStartTime === null) {
          spinStartTime = now;
        }
        const elapsed = now - spinStartTime;
        const progress = Math.min(elapsed / SPIN_DURATION, 1);

        if (progress < 0.15) {
          speedRef.current = 0.5 + (progress / 0.15) * 14.5;
        } else if (progress < 0.6) {
          speedRef.current = 15;
        } else {
          const decel = (progress - 0.6) / 0.4;
          const eased = 1 - Math.pow(1 - decel, 3);
          speedRef.current = Math.max(2.0, 15 * (1 - eased));
        }

        angleRef.current = (angleRef.current + speedRef.current) % 360;

        const sector = Math.floor(angleRef.current / (360 / count));
        if (sector !== lastTickSectorRef.current) {
          lastTickSectorRef.current = sector;
          christmasAudio.playSpinTick(0.9 + (speedRef.current / 15) * 0.45);
        }
      } else {
        spinStartTime = null;
        speedRef.current += (0.2 - speedRef.current) * 0.06;
        angleRef.current = (angleRef.current + speedRef.current) % 360;
      }

      applyTransforms();
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [isSpinning, paused, count]);

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Snow Globe + 3D Orbit Container */}
      <div className="relative flex h-[430px] w-[380px] items-center justify-center sm:h-[510px] sm:w-[680px] md:h-[540px] md:w-[740px]">
        {/* Warm golden aura behind globe */}
        <div
          className={`pointer-events-none absolute h-[380px] w-[380px] rounded-full blur-3xl transition-opacity duration-500 sm:h-[460px] sm:w-[460px] ${
            isSpinning
              ? 'bg-amber-400/40 opacity-100'
              : 'bg-amber-300/22 opacity-85'
          }`}
        />

        {/* Subtle golden orbital band wrapping around the snow globe behind the cards */}
        <div
          className="pointer-events-none absolute z-[14] h-[165px] w-[370px] rounded-[50%] border-[6px] border-amber-500/45 bg-gradient-to-r from-amber-700/25 via-amber-300/15 to-amber-700/25 sm:h-[195px] sm:w-[650px] md:w-[700px]"
          style={{ transform: 'translateY(48px) rotateX(68deg)' }}
        />

        {/* Glass Snow Globe Sphere */}
        <div className="snow-globe-glass relative z-10 flex h-[355px] w-[355px] flex-col items-center justify-end overflow-hidden rounded-full border-2 border-white/50 sm:h-[445px] sm:w-[445px] md:h-[475px] md:w-[475px]">
          {/* Subtle sparkling snow mist inside upper globe */}
          <div
            className="pointer-events-none absolute inset-0 opacity-55"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(255,255,255,0.9) 1.4px, transparent 1.4px), radial-gradient(circle, rgba(255,255,255,0.65) 1px, transparent 1px)',
              backgroundSize: '38px 38px, 24px 24px',
              backgroundPosition: '0 0, 12px 16px',
            }}
          />

          {/* 4 Large Fanned Vintage Christmas Postcards Inside the Globe */}
          <div className="pointer-events-none relative mb-14 flex h-[280px] w-full items-center justify-center sm:mb-16 sm:h-[330px]">
            {/* Card 1 (Back-Left): Crimson Red Festive Card */}
            <div
              className="absolute left-[11%] top-[10%] flex h-[175px] w-[118px] -rotate-[21deg] flex-col items-center justify-between rounded-lg border-[3px] border-amber-200/90 bg-gradient-to-b from-[#b91c1c] via-[#991b1b] to-[#5c0b12] p-2.5 text-center shadow-2xl sm:h-[225px] sm:w-[148px]"
            >
              <div className="text-[10px] font-bold uppercase tracking-widest text-amber-200/90">
                ★ Merry Xmas ★
              </div>
              <div className="my-auto">
                <div className="font-script text-lg font-bold leading-tight text-amber-100 sm:text-2xl">
                  Giáng Sinh
                </div>
                <div className="font-script text-base font-bold text-amber-300 sm:text-xl">
                  An Lành
                </div>
                <div className="mt-2 text-2xl sm:text-3xl">🔔🎁</div>
              </div>
              <div className="h-1 w-4/5 rounded-full bg-amber-300/40" />
            </div>

            {/* Card 2 (Back-Center-Right): Warm Gold & Red Sleigh Card */}
            <div
              className="absolute right-[24%] top-[8%] flex h-[170px] w-[115px] rotate-[8deg] flex-col items-center justify-between rounded-lg border-[3px] border-amber-200/90 bg-gradient-to-b from-[#9a1c22] via-[#7c1219] to-[#47080d] p-2.5 text-center shadow-2xl sm:h-[218px] sm:w-[142px]"
            >
              <div className="text-[10px] font-bold uppercase tracking-widest text-amber-200">
                ✦ Noel 2026 ✦
              </div>
              <div className="my-auto">
                <div className="font-script text-lg font-bold leading-tight text-amber-100 sm:text-2xl">
                  Đêm Hội
                </div>
                <div className="font-script text-base font-bold text-amber-300 sm:text-xl">
                  Kỳ Diệu
                </div>
                <div className="mt-2 text-2xl sm:text-3xl">🦌🛷</div>
              </div>
              <div className="h-1 w-4/5 rounded-full bg-amber-300/40" />
            </div>

            {/* Card 3 (Front-Left): Prominent Emerald Green Polar Ticket */}
            <div
              className="absolute left-[22%] top-[7%] z-10 flex h-[192px] w-[130px] -rotate-[12deg] flex-col items-center justify-between rounded-lg border-[3px] border-[#f5dfa1] bg-gradient-to-b from-[#176138] via-[#0f4a29] to-[#082e18] p-3 text-center shadow-[0_14px_30px_rgba(0,0,0,0.65)] sm:h-[245px] sm:w-[164px]"
            >
              <div className="flex w-full items-center justify-between text-[11px] text-amber-300">
                <span>❄️</span>
                <span className="font-bold tracking-widest">NOEL TICKET</span>
                <span>❄️</span>
              </div>
              <div className="my-auto">
                <div className="font-script text-xl font-bold leading-tight text-amber-100 drop-shadow sm:text-3xl">
                  Vé Tới
                </div>
                <div className="font-script text-2xl font-bold leading-tight text-amber-200 drop-shadow sm:text-3xl">
                  Bắc Cực
                </div>
                <div className="mt-2 text-3xl sm:text-4xl">🎄✨</div>
              </div>
              <div className="w-full border-t border-amber-300/35 pt-1 text-[10px] font-semibold uppercase tracking-widest text-amber-200/80">
                Chuyến Tàu May Mắn
              </div>
            </div>

            {/* Card 4 (Front-Right): Prominent Cream/Sky Vintage Polar Express Card */}
            <div
              className="absolute right-[10%] top-[10%] z-10 flex h-[186px] w-[126px] rotate-[16deg] flex-col items-center justify-between rounded-lg border-[3px] border-[#f5dfa1] bg-gradient-to-b from-[#e0f2fe] via-[#fef3c7] to-[#f5d08a] p-3 text-center shadow-[0_14px_30px_rgba(0,0,0,0.6)] sm:h-[238px] sm:w-[158px]"
            >
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-red-800/80">
                ★ Polar Express ★
              </div>
              <div className="my-auto">
                <div className="font-script text-lg font-bold leading-tight text-[#8f1620] sm:text-2xl">
                  Chuyến Tàu
                </div>
                <div className="font-script text-xl font-bold leading-tight text-[#b91c1c] sm:text-3xl">
                  Bắc Cực
                </div>
                <div className="mt-2 text-3xl sm:text-4xl">🚂❄️</div>
              </div>
              <div className="w-full rounded bg-red-800/15 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-900">
                Quà Tặng Giáng Sinh
              </div>
            </div>
          </div>

          {/* Pine silhouettes peeking behind the snow hill */}
          <div className="pointer-events-none absolute bottom-12 left-10 text-4xl opacity-80 sm:text-5xl">
            🌲
          </div>
          <div className="pointer-events-none absolute bottom-12 right-10 text-4xl opacity-80 sm:text-5xl">
            🌲
          </div>

          {/* Snowy hill inside bottom of globe */}
          <div className="pointer-events-none absolute -bottom-6 left-0 right-0 z-20 h-28 rounded-[50%] bg-gradient-to-t from-[#cbd5e1] via-[#f1f5f9] to-white shadow-[0_-8px_28px_rgba(255,255,255,0.92)]" />

          {/* Specular glass dome highlight arc */}
          <div className="pointer-events-none absolute left-10 top-6 z-20 h-24 w-44 -rotate-[24deg] rounded-full bg-white/30 blur-md" />
          <div className="pointer-events-none absolute right-12 top-10 z-20 h-12 w-12 rounded-full bg-white/25 blur-sm" />
        </div>

        {/* Wooden/Bronze Snow Globe Pedestal Base */}
        <div className="pointer-events-none absolute -bottom-1 z-10 flex flex-col items-center sm:bottom-0">
          <div className="h-6 w-60 rounded-t-xl border-t border-amber-300/60 bg-gradient-to-r from-[#5c2c16] via-[#b06031] to-[#4a2210] shadow-lg sm:w-72" />
          <div className="h-10 w-68 rounded-b-2xl rounded-t-md border-b-2 border-amber-200/35 bg-gradient-to-r from-[#451d0d] via-[#8c4621] to-[#3b1709] shadow-[0_14px_30px_rgba(0,0,0,0.85)] sm:w-80" />
        </div>

        {/* 3D Rotating Ring of Large Ornate Cards (Positioned lower so the 4 postcards shine above!) */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {displayCards.map((item, idx) => {
            const initial = computeCardPlacement(idx, count, angleRef.current);

            return (
              <div
                key={idx}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                style={{
                  transform: initial.transform,
                  opacity: initial.opacity,
                  zIndex: initial.zIndex,
                }}
                className={`lucky-card absolute flex h-[176px] w-[142px] flex-col items-center justify-center rounded-xl px-3 py-4 text-center sm:h-[212px] sm:w-[166px] ${
                  initial.isFront && isSpinning ? 'lucky-card-front-spin' : ''
                }`}
              >
                {/* Ornate vintage gold corners matching reference */}
                <OrnateCorner className="absolute left-1.5 top-1.5" />
                <OrnateCorner className="absolute right-1.5 top-1.5 rotate-90" />
                <OrnateCorner className="absolute bottom-1.5 right-1.5 rotate-180" />
                <OrnateCorner className="absolute bottom-1.5 left-1.5 -rotate-90" />

                <span className="text-[11px] font-black uppercase tracking-widest text-[#9b1c1c]/85 sm:text-xs">
                  MÃ SỐ
                </span>
                <div className="mt-1 text-xl font-black tracking-wide text-[#991b1b] sm:text-2xl">
                  {item.code}
                </div>
                <div className="my-2 h-px w-4/5 bg-amber-600/35" />
                <div className="line-clamp-2 px-1 text-xs font-extrabold leading-snug text-slate-900 sm:text-sm">
                  {item.fullName}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});

export default SnowGlobeCarousel;
