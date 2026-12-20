import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import {
  QrCode,
  Database,
  Music,
  Users,
  Minus,
  Plus,
  Sparkles,
} from 'lucide-react';
import Snowfall from '../components/Snowfall';
import {
  CornerGarland,
  GiftCluster,
  TitleFlourish,
  StarburstDivider,
  PanelCornerLeaf,
  PanelFlourishDivider,
  GoldSnowflake,
} from '../components/ChristmasDecor';
import SnowGlobeCarousel from '../components/SnowGlobeCarousel';
import WinnerModal from '../components/WinnerModal';
import QrModal from '../components/QrModal';
import DataDrawer from '../components/DataDrawer';
import { christmasAudio } from '../utils/audio';

const EMPTY_WINNERS = [];
const SPIN_DURATION_MS = 4200;

function hydrateState(raw) {
  const participants = Array.isArray(raw?.participants) ? raw.participants : [];
  const eligible = Array.isArray(raw?.eligible)
    ? raw.eligible
    : participants.filter((p) => !p.hasWon);
  const winners = Array.isArray(raw?.winners)
    ? raw.winners
    : participants
        .filter((p) => p.hasWon)
        .sort((a, b) => Date.parse(b.wonAt || 0) - Date.parse(a.wonAt || 0));

  return {
    version: Number(raw?.version) || 0,
    participants,
    eligible,
    winners,
    totalCount: typeof raw?.totalCount === 'number' ? raw.totalCount : participants.length,
    eligibleCount: typeof raw?.eligibleCount === 'number' ? raw.eligibleCount : eligible.length,
    winnerCount: typeof raw?.winnerCount === 'number' ? raw.winnerCount : winners.length,
  };
}

function pickNewerState(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  const va = Number(a.version) || 0;
  const vb = Number(b.version) || 0;
  return vb >= va ? b : a;
}

export default function WheelStagePage() {
  const [state, setState] = useState({
    version: 0,
    participants: [],
    eligible: [],
    winners: [],
    totalCount: 0,
    eligibleCount: 0,
    winnerCount: 0,
  });

  const [drawCount, setDrawCount] = useState(1);
  const [isSpinning, setIsSpinning] = useState(false);
  const [latestWinners, setLatestWinners] = useState([]);
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showDataDrawer, setShowDataDrawer] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const spinTimerRef = useRef(null);
  const isSpinningRef = useRef(false);
  const showWinnerModalRef = useRef(false);
  const pendingStateRef = useRef(null);
  const latestVersionRef = useRef(0);

  const applyIncomingState = (rawState) => {
    if (!rawState) return;
    const hydrated = hydrateState(rawState);
    if (hydrated.version > 0 && hydrated.version < latestVersionRef.current) {
      return;
    }
    if (hydrated.version > latestVersionRef.current) {
      latestVersionRef.current = hydrated.version;
    }
    setState(hydrated);
  };

  useEffect(() => {
    // Initial fetch
    fetch('/api/state')
      .then((r) => r.json())
      .then((data) => {
        if (isSpinningRef.current || showWinnerModalRef.current) {
          pendingStateRef.current = pickNewerState(pendingStateRef.current, data);
        } else {
          applyIncomingState(data);
        }
      })
      .catch(() => {});

    // Realtime Socket.IO sync (buffer updates while spinning or showing WinnerModal)
    const socket = io({
      transports: ['websocket', 'polling'],
      tryAllTransports: true,
    });
    socket.on('state:update', (newState) => {
      if (isSpinningRef.current || showWinnerModalRef.current) {
        pendingStateRef.current = pickNewerState(pendingStateRef.current, newState);
      } else {
        applyIncomingState(newState);
      }
    });

    return () => {
      socket.disconnect();
      christmasAudio.stopMusic();
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    };
  }, []);

  const handleCloseWinnerModal = () => {
    showWinnerModalRef.current = false;
    setShowWinnerModal(false);
    if (pendingStateRef.current) {
      const queued = pendingStateRef.current;
      pendingStateRef.current = null;
      applyIncomingState(queued);
    }
  };

  // Allow host to freely choose drawCount (1 to 100) using - / + or typing directly

  const handleToggleMusic = async () => {
    const playing = await christmasAudio.toggleMusic();
    setMusicOn(playing);
  };

  const handleDeleteParticipant = async (id) => {
    await fetch(`/api/participants/${id}`, { method: 'DELETE' });
  };

  const handleSpin = async () => {
    if (isSpinning) return;
    setErrorMsg('');

    if (state.eligibleCount === 0) {
      setErrorMsg('Chưa có người chơi nào trong danh sách quay. Hãy quét mã QR để đăng ký!');
      return;
    }

    isSpinningRef.current = true;
    showWinnerModalRef.current = false;
    pendingStateRef.current = null;
    setIsSpinning(true);
    setShowWinnerModal(false);
    const spinStartedAt = performance.now();

    try {
      const res = await fetch('/api/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: drawCount }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        isSpinningRef.current = false;
        setIsSpinning(false);
        if (pendingStateRef.current) {
          const queued = pendingStateRef.current;
          pendingStateRef.current = null;
          applyIncomingState(queued);
        }
        setErrorMsg(data.error || 'Không thể quay thưởng.');
        return;
      }

      const elapsed = performance.now() - spinStartedAt;
      const remainingMs = Math.max(400, SPIN_DURATION_MS - elapsed);
      pendingStateRef.current = pickNewerState(pendingStateRef.current, data.state);

      // Absorb network/server latency into the 4.2s spin window before revealing winners
      spinTimerRef.current = setTimeout(() => {
        isSpinningRef.current = false;
        showWinnerModalRef.current = true;
        setIsSpinning(false);
        const finalState = pickNewerState(data.state, pendingStateRef.current);
        pendingStateRef.current = null;
        applyIncomingState(finalState);
        setLatestWinners(data.winners || []);
        setShowWinnerModal(true);
      }, remainingMs);
    } catch {
      isSpinningRef.current = false;
      setIsSpinning(false);
      if (pendingStateRef.current) {
        const queued = pendingStateRef.current;
        pendingStateRef.current = null;
        applyIncomingState(queued);
      }
      setErrorMsg('Lỗi kết nối tới máy chủ.');
    }
  };

  return (
    <div className="stage-bg relative flex min-h-screen w-full flex-col overflow-hidden text-white">
      {/* Velvet Side Curtains, Top Warm Glow & Spotlights */}
      <div className="velvet-curtain-left pointer-events-none fixed inset-y-0 left-0 z-0 w-44 sm:w-64 md:w-80" />
      <div className="velvet-curtain-right pointer-events-none fixed inset-y-0 right-0 z-0 w-44 sm:w-64 md:w-80" />
      <div className="stage-top-glow pointer-events-none fixed inset-0 z-0" />
      <div className="spotlight-left pointer-events-none fixed inset-0 z-0" />
      <div className="spotlight-right pointer-events-none fixed inset-0 z-0" />

      {/* Subtle Ambient Floating Golden Snowflakes */}
      <div className="pointer-events-none fixed inset-0 z-[4] overflow-hidden">
        <GoldSnowflake className="absolute left-[5%] top-[20%] h-14 w-14 opacity-45 sm:h-20 sm:w-20" />
        <GoldSnowflake className="absolute left-[18%] top-[40%] hidden h-9 w-9 opacity-30 md:block" />
        <GoldSnowflake className="absolute right-[40%] top-[30%] hidden h-12 w-12 opacity-35 lg:block" />
        <GoldSnowflake className="absolute right-[12%] top-[18%] h-10 w-10 opacity-40" />
        <GoldSnowflake className="absolute right-[2%] top-[48%] hidden h-14 w-14 opacity-35 sm:block" />
        <GoldSnowflake className="absolute bottom-[14%] right-[44%] hidden h-10 w-10 opacity-30 lg:block" />
      </div>

      <Snowfall count={85} zIndex={5} paused={showWinnerModal} />

      {/* Top Corner Christmas Garlands with Snow & Warm Fairy Lights */}
      <div className="pointer-events-none fixed left-0 top-0 z-20 w-56 sm:w-72 md:w-80 lg:w-[340px]">
        <CornerGarland />
      </div>
      <div className="pointer-events-none fixed right-0 top-0 z-20 w-56 sm:w-72 md:w-80 lg:w-[340px]">
        <CornerGarland flip />
      </div>

      {/* Top Floating Control Bar (Cohesive Burgundy Glass Pills) */}
      <header className="relative z-30 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center gap-2 px-4 pt-3.5 sm:gap-3 sm:pt-4">
        <div className="stage-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-amber-100 sm:text-sm">
          <Users className="h-4 w-4 text-amber-300/90" />
          <span>
            Đã đăng ký: <strong className="font-bold text-amber-200">{state.totalCount}</strong>
          </span>
          <span className="text-amber-200/30">|</span>
          <span>
            Chờ quay: <strong className="font-bold text-amber-200">{state.eligibleCount}</strong>
          </span>
        </div>

        <button
          onClick={() => setShowQrModal(true)}
          className="stage-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-amber-100 transition sm:text-sm"
        >
          <QrCode className="h-4 w-4 text-amber-300/90" />
          Mã QR Đăng Ký
        </button>

        <button
          onClick={() => setShowDataDrawer(true)}
          className="stage-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-amber-100 transition sm:text-sm"
        >
          <Database className="h-4 w-4 text-amber-300/90" />
          Kho Dữ Liệu
        </button>

        <button
          onClick={handleToggleMusic}
          className={`stage-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
            musicOn
              ? '!border-amber-300/90 !bg-amber-500/25 text-amber-100'
              : 'text-amber-100/90'
          }`}
          title="Bật/Tắt nhạc Giáng Sinh"
        >
          <Music className={`h-4 w-4 ${musicOn ? 'animate-bounce text-amber-300' : 'text-amber-300/85'}`} />
          {musicOn ? 'Nhạc Noel: Bật' : 'Nhạc Noel: Tắt'}
        </button>
      </header>

      {/* Centered Stage Title with Ornate Gold Flourishes & Starburst Divider */}
      <div className="relative z-20 mx-auto mt-1.5 px-4 text-center sm:mt-2">
        <div className="inline-flex items-center justify-center gap-1 sm:gap-3">
          <TitleFlourish className="hidden h-7 w-16 sm:block md:h-8 md:w-20" />
          <h1 className="gold-text font-cinzel inline-block text-xl font-bold uppercase tracking-wider sm:text-3xl md:text-[34px]">
            HỘI THÁNH LỜI SỰ SỐNG BẮC NAM
          </h1>
          <TitleFlourish flip className="hidden h-7 w-16 sm:block md:h-8 md:w-20" />
        </div>
        <StarburstDivider className="-mt-1" />
      </div>

      {/* Main Stage Layout (Center Snow Globe + Right Winners Board) */}
      <main className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center gap-6 px-4 pb-20 pt-2 lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:pb-10">
        {/* Left/Center: Snow Globe 3D Rotating Carousel */}
        <div className="flex flex-1 flex-col items-center justify-center">
          <SnowGlobeCarousel
            eligible={state.eligible}
            isSpinning={isSpinning}
            paused={showWinnerModal}
            highlightWinner={latestWinners[0] || null}
          />

          {errorMsg && (
            <div className="mt-3 rounded-xl border border-amber-300/60 bg-red-950/85 px-4 py-2 text-center text-sm font-semibold text-amber-200 shadow-lg">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Right: Ornate Emerald Green DANH SÁCH TRÚNG THƯỞNG Panel + Spin Controls */}
        <div className="flex w-full max-w-md flex-col items-center gap-4 lg:w-[345px] lg:shrink-0">
          {/* Winners Panel with 4 Gold Corner Leaves & Calligraphic Divider */}
          <div className="winners-panel relative w-full rounded-2xl p-5">
            <PanelCornerLeaf className="absolute left-1.5 top-1.5" />
            <PanelCornerLeaf className="absolute right-1.5 top-1.5 rotate-90" />
            <PanelCornerLeaf className="absolute bottom-1.5 right-1.5 rotate-180" />
            <PanelCornerLeaf className="absolute bottom-1.5 left-1.5 -rotate-90" />

            <div className="pt-1 text-center">
              <h2 className="font-cinzel text-lg font-bold uppercase tracking-wider text-amber-100 drop-shadow">
                DANH SÁCH
              </h2>
              <h2 className="font-cinzel text-lg font-bold uppercase tracking-wider text-amber-100 drop-shadow">
                TRÚNG THƯỞNG
              </h2>
              <PanelFlourishDivider className="mt-1.5" />
            </div>

            <div className="mt-3 max-h-[240px] min-h-[155px] space-y-2 overflow-y-auto pr-1">
              {state.winners.length === 0 ? (
                <div className="flex h-[155px] flex-col items-center justify-center text-center text-xs font-medium text-amber-100/70">
                  <Sparkles className="mb-2 h-5 w-5 text-amber-200/75" />
                  Chưa có kết quả quay thưởng
                </div>
              ) : (
                state.winners.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-amber-300/30 bg-black/25 px-3 py-2 text-sm"
                  >
                    <span className="shrink-0 font-black tracking-wide text-amber-300">
                      {w.code}
                    </span>
                    <span className="truncate font-semibold text-amber-50">
                      {w.fullName}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Draw Count Adjuster + Big Metallic Gold QUAY Button */}
          <div className="flex w-full flex-col gap-3">
            <div className="stage-pill flex items-center justify-between rounded-xl px-4 py-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-100/95">
                Số mã rút mỗi lượt:
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isSpinning || drawCount <= 1}
                  onClick={() => setDrawCount((c) => Math.max(1, c - 1))}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-amber-300/35 bg-black/30 text-amber-200 transition hover:bg-amber-400/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={isSpinning}
                  value={drawCount}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '');
                    if (!digits) {
                      setDrawCount(1);
                      return;
                    }
                    const v = parseInt(digits, 10);
                    setDrawCount(Math.max(1, Math.min(v, 100)));
                  }}
                  className="w-11 rounded-md border border-amber-300/45 bg-black/45 py-0.5 text-center text-sm font-black text-amber-200 focus:border-amber-300 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isSpinning || drawCount >= 100}
                  onClick={() => setDrawCount((c) => Math.min(100, c + 1))}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-amber-300/35 bg-black/30 text-amber-200 transition hover:bg-amber-400/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning}
              className="gold-spin-btn shimmer-sweep relative w-full overflow-hidden rounded-xl border border-amber-100/85 py-3.5 text-center text-2xl font-black uppercase tracking-[0.14em] text-[#3a1608] disabled:cursor-not-allowed disabled:opacity-75 sm:text-[28px]"
            >
              {isSpinning ? 'ĐANG QUAY...' : 'QUAY'}
            </button>
          </div>
        </div>
      </main>

      {/* Bottom-left & Bottom-right Festive Gift Clusters */}
      <GiftCluster side="left" />
      <GiftCluster side="right" />

      {/* Modals & Drawers */}
      <WinnerModal
        winners={showWinnerModal ? latestWinners : EMPTY_WINNERS}
        onClose={handleCloseWinnerModal}
      />

      <QrModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
        totalCount={state.totalCount}
      />

      <DataDrawer
        isOpen={showDataDrawer}
        onClose={() => setShowDataDrawer(false)}
        participants={state.participants}
        totalCount={state.totalCount}
        eligibleCount={state.eligibleCount}
        winnerCount={state.winnerCount}
        onDelete={handleDeleteParticipant}
      />
    </div>
  );
}
