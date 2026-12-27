import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CheckCircle,
  Image as ImageIcon,
  Keyboard,
  QrCode,
  WarningCircle,
} from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { PERSON_TYPES } from '../../data/constants';
import { SESSION_TYPE_META, formatViDate } from '../../data/scheduleDefaults';
import type {
  AttendanceRecord,
  ClassScheduleSession,
  ParishClass,
  Person,
} from '../../types/parish';
import { getFullName, getInitials, normalizeVi } from '../../utils/formatters';

interface QrScannerSheetProps {
  open: boolean;
  onClose: () => void;
  session: ClassScheduleSession | null;
  targetClass: ParishClass | null;
  classes: ParishClass[];
  people: Person[];
  attendance: AttendanceRecord[];
  onRecordScan: (person: Person) => {
    alreadyChecked: boolean;
    wrongClass?: string;
    checkedAt: string;
  };
}

interface ScanFeedback {
  kind: 'success' | 'duplicate' | 'warning' | 'error';
  person?: Person;
  className?: string;
  title: string;
  detail: string;
  time: string;
}

function playBeep(ok = true) {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = ok ? 'sine' : 'triangle';
    osc.frequency.value = ok ? 920 : 340;
    gain.gain.value = 0.14;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (ok ? 0.12 : 0.22));
    window.setTimeout(() => ctx.close().catch(() => {}), 350);
  } catch {
    // audio optional
  }
}

export const QrScannerSheet: React.FC<QrScannerSheetProps> = ({
  open,
  onClose,
  session,
  targetClass,
  classes,
  people,
  attendance,
  onRecordScan,
}) => {
  const [mode, setMode] = useState<'camera' | 'manual'>('camera');
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState('');
  const [feedback, setFeedback] = useState<ScanFeedback | null>(null);
  const [recentScans, setRecentScans] = useState<Array<{ person: Person; time: string }>>([]);
  const [manualQuery, setManualQuery] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScannedRef = useRef<{ code: string; ts: number }>({ code: '', ts: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const students = useMemo(
    () => people.filter((p) => !PERSON_TYPES[p.personType].isStaff),
    [people],
  );

  const presentInSessionCount = useMemo(() => {
    if (!session) return 0;
    return attendance.filter((r) => {
      if (r.sessionId !== session.id || r.status !== 'PRESENT') return false;
      if (targetClass && r.classId !== targetClass.id) return false;
      return true;
    }).length;
  }, [attendance, session, targetClass]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraState('idle');
  }, []);

  const handleDecodedValue = useCallback(
    (rawCode: string, fromCamera = true) => {
      const code = rawCode.trim().toUpperCase();
      if (!code || !session) return;

      // Prevent duplicate rapid scans of the same card within 3 seconds
      const now = Date.now();
      if (fromCamera && lastScannedRef.current.code === code && now - lastScannedRef.current.ts < 3000) {
        return;
      }
      lastScannedRef.current = { code, ts: now };

      const matched = people.find(
        (p) => p.userId.toUpperCase() === code || p.memberCode.toUpperCase() === code,
      );

      if (!matched) {
        playBeep(false);
        setFeedback({
          kind: 'error',
          title: 'Không tìm thấy mã định danh',
          detail: `Mã "${code}" chưa có trong danh sách Xứ Đoàn.`,
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        });
        return;
      }

      const clsName = classes.find((c) => c.id === matched.classId)?.name || 'Chưa xếp lớp';
      const res = onRecordScan(matched);
      try {
        navigator.vibrate?.(60);
      } catch {
        // ignore
      }
      playBeep(true);

      setRecentScans((prev) => {
        const filtered = prev.filter((item) => item.person.id !== matched.id);
        return [{ person: matched, time: res.checkedAt }, ...filtered].slice(0, 8);
      });

      if (res.wrongClass) {
        setFeedback({
          kind: 'warning',
          person: matched,
          className: clsName,
          title: `Đã ghi nhận · Lưu ý khác lớp (${res.wrongClass})`,
          detail: `${getFullName(matched)} thuộc ${res.wrongClass}`,
          time: res.checkedAt,
        });
      } else if (res.alreadyChecked) {
        setFeedback({
          kind: 'duplicate',
          person: matched,
          className: clsName,
          title: 'Em này đã được điểm danh trước đó',
          detail: `${clsName} · Lúc ${res.checkedAt}`,
          time: res.checkedAt,
        });
      } else {
        setFeedback({
          kind: 'success',
          person: matched,
          className: clsName,
          title: 'Điểm danh thành công!',
          detail: `${clsName} · Có mặt lúc ${res.checkedAt}`,
          time: res.checkedAt,
        });
      }
    },
    [session, people, classes, onRecordScan],
  );

  // Start rear camera + continuous jsQR scanning loop
  useEffect(() => {
    if (!open || mode !== 'camera' || !session) {
      stopCamera();
      return;
    }

    let cancelled = false;
    setCameraState('starting');
    setCameraError('');

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState('error');
        setCameraError(
          'Trình duyệt hiện tại chưa hỗ trợ mở Camera. Bạn có thể chuyển sang tab "Nhập mã / Ảnh thẻ".',
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        await video.play();
        setCameraState('active');

        const tick = () => {
          if (cancelled) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v && c && v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
            const targetW = Math.min(640, v.videoWidth);
            const scale = targetW / v.videoWidth;
            const targetH = Math.round(v.videoHeight * scale);
            if (c.width !== targetW || c.height !== targetH) {
              c.width = targetW;
              c.height = targetH;
            }
            const ctx = c.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, targetW, targetH);
              const imgData = ctx.getImageData(0, 0, targetW, targetH);
              const qr = jsQR(imgData.data, targetW, targetH, {
                inversionAttempts: 'dontInvert',
              });
              if (qr?.data) {
                handleDecodedValue(qr.data, true);
              }
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch (err) {
        if (cancelled) return;
        setCameraState('error');
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Chưa cấp quyền Camera. Hãy cho phép truy cập Camera trong trình duyệt rồi mở lại, hoặc dùng tab "Nhập mã / Ảnh thẻ".'
            : 'Không mở được Camera trên thiết bị này. Bạn có thể dùng tab "Nhập mã / Ảnh thẻ" để điểm danh nhanh.';
        setCameraError(msg);
      }
    };

    start();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, mode, session, stopCamera, handleDecodedValue]);

  // Reset state when opening
  useEffect(() => {
    if (open) {
      setFeedback(null);
      setRecentScans([]);
      setManualQuery('');
      lastScannedRef.current = { code: '', ts: 0 };
    } else {
      stopCamera();
    }
  }, [open, stopCamera]);

  // Decode QR from an uploaded Employee Card PNG (great for testing printed/saved cards!)
  const handleDecodeImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1400;
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imgData.data, canvas.width, canvas.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (decoded?.data) {
          handleDecodedValue(decoded.data, false);
        } else {
          playBeep(false);
          setFeedback({
            kind: 'error',
            title: 'Không đọc được mã QR trong ảnh',
            detail: 'Hãy chọn ảnh thẻ QR rõ nét hơn hoặc quét trực tiếp bằng Camera.',
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          });
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // Manual search candidates
  const manualCandidates = useMemo(() => {
    const base = targetClass
      ? students.filter((s) => s.classId === targetClass.id)
      : students;
    const q = normalizeVi(manualQuery);
    if (!q) return base.slice(0, 12);
    return base
      .filter((p) => {
        const hay = normalizeVi([p.userId, p.saintName, p.lastMiddleName, p.firstName].join(' '));
        return hay.includes(q);
      })
      .slice(0, 15);
  }, [students, targetClass, manualQuery]);

  if (!session) return null;
  const typeMeta = SESSION_TYPE_META[session.sessionType];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Quét QR điểm danh"
      subtitle={`${typeMeta.shortLabel} · ${formatViDate(session.date)}${targetClass ? ` · ${targetClass.name}` : ''}`}
      footer={
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs p-muted">
            Có mặt: <strong style={{ color: 'var(--p-success)' }}>{presentInSessionCount} em</strong>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-primary px-6 py-2.5 text-sm font-semibold cursor-pointer"
          >
            Hoàn tất quét
          </button>
        </div>
      }
    >
      <div className="space-y-3.5 text-sm pb-2">
        {/* Mode Switcher: Camera QR vs Manual / Image Card */}
        <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
          <button
            type="button"
            onClick={() => setMode('camera')}
            className={`py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'camera' ? 'p-surface p-shadow' : 'p-muted'
            }`}
          >
            <Camera size={16} weight="bold" />
            <span>Quét Camera</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'manual' ? 'p-surface p-shadow' : 'p-muted'
            }`}
          >
            <Keyboard size={16} weight="bold" />
            <span>Nhập mã / Ảnh thẻ</span>
          </button>
        </div>

        {/* Camera Viewfinder */}
        {mode === 'camera' ? (
          <div className="space-y-2.5">
            <div className="relative w-full aspect-[4/3] max-h-72 rounded-[22px] overflow-hidden bg-black flex items-center justify-center">
              <video
                ref={videoRef}
                muted
                playsInline
                className="w-full h-full object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />

              {cameraState === 'active' && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-48 h-48 rounded-3xl border-2 border-white/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.42)] relative">
                    <div
                      className="absolute inset-x-3 top-1/2 h-0.5 rounded-full animate-pulse"
                      style={{ background: 'var(--p-brand)' }}
                    />
                  </div>
                </div>
              )}

              {cameraState === 'starting' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/90 text-xs bg-black/70">
                  <QrCode size={28} className="animate-pulse" />
                  <span>Đang mở Camera sau...</span>
                </div>
              )}

              {cameraState === 'error' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-5 text-center text-white bg-black/85">
                  <WarningCircle size={30} className="text-amber-400" />
                  <p className="text-xs leading-relaxed text-white/85">{cameraError}</p>
                  <button
                    type="button"
                    onClick={() => setMode('manual')}
                    className="btn-primary px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Chuyển sang Nhập mã / Ảnh thẻ
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs p-muted">
              <span className="clamp-1">Đưa mã QR trên thẻ vào khung để quét liên tiếp.</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-ghost px-2.5 py-1 font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                style={{ color: 'var(--p-brand-text)' }}
              >
                <ImageIcon size={15} /> Quét từ ảnh
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleDecodeImageFile}
                className="hidden"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Quick Upload QR Card Image to decode */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary w-full py-2.5 px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ImageIcon size={17} />
              <span>Chọn ảnh thẻ QR (.png) để quét điểm danh</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleDecodeImageFile}
              className="hidden"
            />

            {/* Type User ID or Student Name */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (manualQuery.trim()) {
                  handleDecodedValue(manualQuery.trim(), false);
                  setManualQuery('');
                }
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                placeholder="Nhập mã USR-TN-... hoặc tên em..."
                className="p-input flex-1"
              />
              <button
                type="submit"
                className="btn-primary px-4 py-2.5 text-sm font-semibold shrink-0 cursor-pointer"
              >
                Ghi
              </button>
            </form>

            {/* Quick Tap Students to Check-in */}
            <div
              className="p-divider max-h-44 overflow-y-auto rounded-2xl"
              style={{ border: '1px solid var(--p-border)' }}
            >
              {manualCandidates.map((p) => {
                const isDone = attendance.some(
                  (r) => r.sessionId === session.id && r.personId === p.id && r.status === 'PRESENT',
                );
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleDecodedValue(p.userId, false)}
                    className={`div-${p.division} list-row w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-[11px] shrink-0">
                        {getInitials(p)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold clamp-1">{getFullName(p)}</div>
                        <div className="text-[11px] font-mono p-muted clamp-1">{p.userId}</div>
                      </div>
                    </div>
                    {isDone ? (
                      <span className="st-pill st-success shrink-0">Có mặt</span>
                    ) : (
                      <span className="text-xs font-semibold shrink-0" style={{ color: 'var(--p-brand-text)' }}>
                        Điểm danh
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Live Scan Feedback Banner */}
        {feedback && (
          <div
            className="rounded-2xl p-3 flex items-center gap-3"
            style={{
              background:
                feedback.kind === 'success'
                  ? 'rgba(22, 163, 74, 0.14)'
                  : feedback.kind === 'error'
                    ? 'rgba(220, 38, 38, 0.13)'
                    : 'rgba(234, 88, 12, 0.14)',
            }}
          >
            {feedback.person ? (
              <div
                className={`div-${feedback.person.division} w-10 h-10 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0`}
              >
                {getInitials(feedback.person)}
              </div>
            ) : (
              <WarningCircle size={26} style={{ color: 'var(--p-error)' }} className="shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold clamp-1">
                {feedback.person ? getFullName(feedback.person) : feedback.title}
              </div>
              <div className="text-xs p-muted clamp-1">
                {feedback.person ? `${feedback.title} · ${feedback.detail}` : feedback.detail}
              </div>
            </div>
            {feedback.kind === 'success' && (
              <CheckCircle size={22} weight="fill" style={{ color: 'var(--p-success)' }} className="shrink-0" />
            )}
          </div>
        )}

        {/* Recently Scanned Chips in this Session */}
        {recentScans.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider p-muted">
              Vừa quét ({recentScans.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recentScans.map(({ person, time }) => (
                <span
                  key={person.id}
                  className={`div-${person.division} inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full text-xs font-semibold p-subtle`}
                >
                  <span className="w-5 h-5 rounded-full d-avatar flex items-center justify-center text-[9px] font-bold">
                    {getInitials(person)}
                  </span>
                  <span className="clamp-1">{person.firstName}</span>
                  <span className="font-mono text-[10px] p-muted">{time}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
