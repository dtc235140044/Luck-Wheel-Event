import React, { useMemo, useState } from 'react';
import { X, Search, Trash2, Users, Trophy, Clock, AlertTriangle } from 'lucide-react';

export default function DataDrawer({
  isOpen,
  onClose,
  participants = [],
  totalCount = 0,
  eligibleCount = 0,
  winnerCount = 0,
  onDelete,
}) {
  const [query, setQuery] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q)
    );
  }, [participants, query]);

  if (!isOpen) return null;

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setDeletingId(confirmTarget.id);
    try {
      await onDelete(confirmTarget.id);
      setConfirmTarget(null);
    } finally {
      setDeletingId(null);
    }
  };

  const formatDob = (dob) => {
    if (!dob) return '-';
    const parts = dob.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dob;
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-3xl flex-col border-l-2 border-amber-400/60 bg-[#071f17] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-400/30 bg-[#0b3324] px-5 py-4">
          <div>
            <h2 className="text-lg font-black uppercase tracking-wide text-amber-300">
              Kho Dữ Liệu Người Tham Gia (Realtime)
            </h2>
            <p className="text-xs text-emerald-200/80">
              Tự động cập nhật liên tục khi khách hàng hoàn thành đăng ký
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-white/10 p-2 text-amber-100 transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Counters */}
        <div className="grid grid-cols-3 gap-3 border-b border-white/10 bg-[#061912] p-4">
          <div className="rounded-xl border border-amber-400/30 bg-white/5 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-200">
              <Users className="h-3.5 w-3.5 text-amber-300" />
              Tổng đã đăng ký
            </div>
            <div className="mt-1 text-2xl font-black text-amber-300">{totalCount}</div>
          </div>
          <div className="rounded-xl border border-emerald-400/30 bg-white/5 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-200">
              <Clock className="h-3.5 w-3.5 text-emerald-300" />
              Còn lại (chờ quay)
            </div>
            <div className="mt-1 text-2xl font-black text-emerald-300">{eligibleCount}</div>
          </div>
          <div className="rounded-xl border border-rose-400/30 bg-white/5 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-rose-200">
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              Đã trúng thưởng
            </div>
            <div className="mt-1 text-2xl font-black text-rose-300">{winnerCount}</div>
          </div>
        </div>

        {/* Search bar */}
        <div className="border-b border-white/10 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-300/70" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo Họ tên, Số điện thoại hoặc Mã NOELxxxxx..."
              className="w-full rounded-xl border border-amber-400/40 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-emerald-200/50 focus:border-amber-300 focus:outline-none"
            />
          </div>
        </div>

        {/* Participant table */}
        <div className="flex-1 overflow-auto p-4">
          {filtered.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center text-sm text-emerald-200/70">
              {participants.length === 0
                ? 'Chưa có người chơi nào đăng ký. Hãy chiếu mã QR để bắt đầu!'
                : 'Không tìm thấy kết quả phù hợp.'}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-emerald-950/90 text-xs uppercase text-amber-200">
                  <tr>
                    <th className="px-3 py-3">Mã dự thưởng</th>
                    <th className="px-3 py-3">Họ và tên</th>
                    <th className="px-3 py-3">Số điện thoại</th>
                    <th className="px-3 py-3">Ngày sinh</th>
                    <th className="px-3 py-3">Trạng thái</th>
                    <th className="px-3 py-3 text-right">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filtered.map((p) => (
                    <tr key={p.id} className="transition hover:bg-white/5">
                      <td className="whitespace-nowrap px-3 py-2.5 font-extrabold text-amber-300">
                        {p.code}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-white">{p.fullName}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-emerald-100">{p.phone}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-emerald-200/80">
                        {formatDob(p.dob)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        {p.hasWon ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                            <Trophy className="h-3 w-3" /> Đã trúng
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                            Chờ quay
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right">
                        <button
                          onClick={() => setConfirmTarget(p)}
                          disabled={deletingId === p.id}
                          className="rounded-lg bg-red-500/20 p-1.5 text-red-300 transition hover:bg-red-500/40 disabled:opacity-50"
                          title="Xóa người chơi này"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Custom Festive Delete Confirmation Modal */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !deletingId && setConfirmTarget(null)}
        >
          <div
            className="animate-winner-card relative w-full max-w-sm overflow-hidden rounded-2xl border-2 border-amber-400/75 bg-gradient-to-b from-[#3d0a12] via-[#26060b] to-[#160306] p-6 text-center shadow-[0_0_50px_rgba(220,38,38,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => !deletingId && setConfirmTarget(null)}
              className="absolute right-3.5 top-3.5 rounded-full bg-white/10 p-1.5 text-amber-100/80 transition hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-red-400/50 bg-red-500/20 shadow-[0_0_24px_rgba(239,68,68,0.4)]">
              <AlertTriangle className="h-7 w-7 text-red-400" />
            </div>

            <h3 className="text-lg font-black uppercase tracking-wide text-amber-200">
              Xác Nhận Xóa Người Chơi
            </h3>
            <p className="mt-1.5 text-xs text-rose-100/80">
              Thao tác này sẽ xóa vĩnh viễn người chơi khỏi danh sách tham gia.
            </p>

            <div className="my-4 rounded-xl border border-amber-400/35 bg-black/40 px-4 py-3 text-center">
              <div className="text-base font-black tracking-wider text-amber-300">
                {confirmTarget.code}
              </div>
              <div className="mt-0.5 text-sm font-bold text-white">
                {confirmTarget.fullName}
              </div>
              <div className="mt-0.5 text-xs text-emerald-200/80">
                SĐT: {confirmTarget.phone}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setConfirmTarget(null)}
                className="flex-1 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20 disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={handleConfirmDelete}
                className="flex-1 rounded-xl border border-red-300/60 bg-gradient-to-b from-red-600 to-red-800 px-4 py-2.5 text-sm font-black text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
              >
                {deletingId ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
