import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  ArrowRight,
  CalendarCheck,
  Camera,
  CaretDown,
  Check,
  CheckCircle,
  Image as ImageIcon,
  Keyboard,
  MagnifyingGlass,
  Plus,
  QrCode,
  UserFocus,
  WarningCircle,
} from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { PERSON_TYPES } from '../../data/constants';
import {
  SESSION_TYPE_META,
  findMatchingHolidayForSession,
  formatViDate,
  toIsoDate,
} from '../../data/scheduleDefaults';
import type {
  AttendanceRecord,
  ClassScheduleSession,
  HolidayEvent,
  HolidayType,
  ParishClass,
  Person,
} from '../../types/parish';
import { getFullName, getInitials, normalizeVi } from '../../utils/formatters';

interface QrScannerSheetProps {
  open: boolean;
  onClose: () => void;
  initialSessionId: string | null;
  initialClassId: string | null;
  schedules: ClassScheduleSession[];
  holidays: HolidayEvent[];
  holidayTypes: HolidayType[];
  classes: ParishClass[];
  assignedClassIds: string[];
  people: Person[];
  attendance: AttendanceRecord[];
  onRecordScan: (
    sessionId: string,
    targetClassId: string | null,
    person: Person,
  ) => {
    alreadyChecked: boolean;
    wrongClass?: string;
    checkedAt: string;
  };
  onOpenProfile: (personId: string) => void;
  onOpenClassDetail: (classId: string) => void;
  onOpenSessionDetail: (sessionId: string, classId: string | null) => void;
  onCreateSession: () => void;
}

type ScanIntent = 'attendance' | 'lookup';

interface ScanFeedback {
  kind: 'success' | 'duplicate' | 'warning' | 'error' | 'lookup_person' | 'lookup_class';
  person?: Person;
  cls?: ParishClass;
  className?: string;
  title: string;
  detail: string;
  time: string;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '08:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function pickSmartDefaultSession(
  schedules: ClassScheduleSession[],
  holidays: HolidayEvent[],
  holidayTypes: HolidayType[],
): ClassScheduleSession | null {
  const todayIso = toIsoDate(new Date());
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

  const eligible = schedules.filter((s) => {
    if (s.date > todayIso) return false; // future sessions cannot be QR-scanned yet
    const hol = findMatchingHolidayForSession(s, holidays, holidayTypes);
    return !hol?.skipsAttendance;
  });

  if (eligible.length === 0) return null;

  const todaySessions = eligible.filter((s) => s.date === todayIso);
  if (todaySessions.length > 0) {
    // Pick the session closest to the current time of day
    return [...todaySessions].sort(
      (a, b) =>
        Math.abs(parseMinutes(a.startTime) - nowMinutes) -
        Math.abs(parseMinutes(b.startTime) - nowMinutes),
    )[0];
  }

  // Fallback to most recent past session
  return [...eligible].sort(
    (a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime),
  )[0];
}

function playBeep(ok = true) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
  initialSessionId,
  initialClassId,
  schedules,
  holidays,
  holidayTypes,
  classes,
  assignedClassIds,
  people,
  attendance,
  onRecordScan,
  onOpenProfile,
  onOpenClassDetail,
  onOpenSessionDetail,
  onCreateSession,
}) => {
  const [intent, setIntent] = useState<ScanIntent>('attendance');
  const [inputMode, setInputMode] = useState<'camera' | 'manual'>('camera');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(initialSessionId);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(initialClassId);
  const [sessionPickerOpen, setSessionPickerOpen] = useState(false);
  const [classPickerOpen, setClassPickerOpen] = useState(false);
  const [classSearch, setClassSearch] = useState('');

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

  const todayIso = toIsoDate(new Date());

  // Eligible past/today sessions sorted newest first
  const scannableSessions = useMemo(() => {
    return schedules
      .filter((s) => {
        if (s.date > todayIso) return false;
        const hol = findMatchingHolidayForSession(s, holidays, holidayTypes);
        return !hol?.skipsAttendance;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime));
  }, [schedules, holidays, holidayTypes, todayIso]);

  const activeSession = useMemo(
    () => (selectedSessionId ? schedules.find((s) => s.id === selectedSessionId) ?? null : null),
    [schedules, selectedSessionId],
  );

  const activeClass = useMemo(
    () => (selectedClassId ? classes.find((c) => c.id === selectedClassId) ?? null : null),
    [classes, selectedClassId],
  );

  // Sort classes putting user's assigned classes first for quick filtering
  const orderedClasses = useMemo(() => {
    const assignedSet = new Set(assignedClassIds);
    const q = normalizeVi(classSearch);
    return [...classes]
      .filter((c) => !q || normalizeVi(c.name).includes(q))
      .sort((a, b) => {
        const aAssigned = assignedSet.has(a.id) ? 0 : 1;
        const bAssigned = assignedSet.has(b.id) ? 0 : 1;
        return aAssigned - bAssigned || a.name.localeCompare(b.name, 'vi');
      });
  }, [classes, assignedClassIds, classSearch]);

  const students = useMemo(
    () => people.filter((p) => !PERSON_TYPES[p.personType].isStaff),
    [people],
  );

  const presentInSessionCount = useMemo(() => {
    if (!activeSession) return 0;
    return attendance.filter((r) => {
      if (r.sessionId !== activeSession.id || r.status !== 'PRESENT') return false;
      if (activeClass && r.classId !== activeClass.id) return false;
      return true;
    }).length;
  }, [attendance, activeSession, activeClass]);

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

  // Reset & smart-pick session when sheet opens
  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    setIntent('attendance');
    setInputMode('camera');
    setFeedback(null);
    setRecentScans([]);
    setManualQuery('');
    setSessionPickerOpen(false);
    setClassPickerOpen(false);
    setClassSearch('');
    lastScannedRef.current = { code: '', ts: 0 };

    if (initialSessionId) {
      setSelectedSessionId(initialSessionId);
      setSelectedClassId(initialClassId);
    } else {
      const smart = pickSmartDefaultSession(schedules, holidays, holidayTypes);
      setSelectedSessionId(smart?.id ?? null);
      setSelectedClassId(initialClassId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialSessionId, initialClassId]);

  const handleDecodedValue = useCallback(
    (rawCode: string, fromCamera = true) => {
      const trimmed = rawCode.trim();
      const upper = trimmed.toUpperCase();
      if (!upper) return;

      const now = Date.now();
      if (
        fromCamera &&
        lastScannedRef.current.code === upper &&
        now - lastScannedRef.current.ts < 2800
      ) {
        return;
      }
      lastScannedRef.current = { code: upper, ts: now };

      const nowTime = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });

      // 1. Check Class QR code (`CLS:<classId>`)
      if (upper.startsWith('CLS:')) {
        const rawClsId = trimmed.slice(4).trim();
        const matchedCls = classes.find(
          (c) => c.id.toLowerCase() === rawClsId.toLowerCase(),
        );
        if (!matchedCls) {
          playBeep(false);
          setFeedback({
            kind: 'error',
            title: 'Không tìm thấy mã lớp học',
            detail: `Mã "${trimmed}" không khớp lớp nào hiện có.`,
            time: nowTime,
          });
          return;
        }

        try {
          navigator.vibrate?.(50);
        } catch {
          // optional
        }
        playBeep(true);

        if (intent === 'attendance') {
          setSelectedClassId(matchedCls.id);
          setFeedback({
            kind: 'lookup_class',
            cls: matchedCls,
            title: `Đã lọc theo lớp ${matchedCls.name}`,
            detail: 'Tiếp tục đưa thẻ thiếu nhi của lớp này vào khung để quét điểm danh.',
            time: nowTime,
          });
        } else {
          const count = students.filter((s) => s.classId === matchedCls.id).length;
          setFeedback({
            kind: 'lookup_class',
            cls: matchedCls,
            title: matchedCls.name,
            detail: `${count} thiếu nhi · ${matchedCls.room || 'Chưa cập nhật phòng'}`,
            time: nowTime,
          });
        }
        return;
      }

      // 2. Match Person by userId or memberCode
      const matched = people.find(
        (p) => p.userId.toUpperCase() === upper || p.memberCode.toUpperCase() === upper,
      );

      if (!matched) {
        playBeep(false);
        setFeedback({
          kind: 'error',
          title: 'Không tìm thấy mã định danh',
          detail: `Mã "${upper}" chưa có trong danh sách Xứ Đoàn.`,
          time: nowTime,
        });
        return;
      }

      const clsName = classes.find((c) => c.id === matched.classId)?.name || 'Chưa xếp lớp';

      try {
        navigator.vibrate?.(60);
      } catch {
        // optional
      }
      playBeep(true);

      // Lookup mode: show quick 360 card with 1-tap Open Profile
      if (intent === 'lookup') {
        const presentCount = attendance.filter(
          (r) => r.personId === matched.id && r.status === 'PRESENT',
        ).length;
        const absentCount = attendance.filter(
          (r) => r.personId === matched.id && r.status === 'ABSENT',
        ).length;
        setFeedback({
          kind: 'lookup_person',
          person: matched,
          className: clsName,
          title: PERSON_TYPES[matched.personType].isStaff
            ? matched.roleTitle || PERSON_TYPES[matched.personType].label
            : clsName,
          detail: PERSON_TYPES[matched.personType].isStaff
            ? `Mã ${matched.userId}`
            : `Có mặt ${presentCount} buổi · Vắng ${absentCount} buổi`,
          time: nowTime,
        });
        return;
      }

      // Attendance mode: requires an active session
      if (!activeSession) {
        setFeedback({
          kind: 'warning',
          person: matched,
          className: clsName,
          title: 'Chưa chọn buổi học để điểm danh',
          detail: 'Hãy chọn 1 buổi học ở phía trên hoặc chuyển sang tab Tra cứu hồ sơ.',
          time: nowTime,
        });
        return;
      }

      const res = onRecordScan(activeSession.id, selectedClassId, matched);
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
    [
      intent,
      activeSession,
      selectedClassId,
      people,
      classes,
      students,
      attendance,
      onRecordScan,
    ],
  );

  // Camera stream runs when open, camera mode selected, AND (in lookup mode OR activeSession exists)
  const shouldRunCamera =
    open && inputMode === 'camera' && (intent === 'lookup' || Boolean(activeSession));

  useEffect(() => {
    if (!shouldRunCamera) {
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
          'Trình duyệt hiện tại chưa hỗ trợ mở Camera. Bạn có thể chuyển sang tab "Nhập mã / Ảnh".',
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
            ? 'Chưa cấp quyền Camera. Hãy cho phép truy cập Camera trong trình duyệt rồi mở lại, hoặc dùng tab "Nhập mã / Ảnh".'
            : 'Không mở được Camera trên thiết bị này. Bạn có thể dùng tab "Nhập mã / Ảnh" để thao tác nhanh.';
        setCameraError(msg);
      }
    };

    start();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [shouldRunCamera, stopCamera, handleDecodedValue]);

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
    const base =
      intent === 'attendance'
        ? activeClass
          ? students.filter((s) => s.classId === activeClass.id)
          : students
        : people;
    const q = normalizeVi(manualQuery);
    if (!q) return base.slice(0, 12);
    return base
      .filter((p) =>
        normalizeVi([p.userId, p.saintName, p.lastMiddleName, p.firstName].join(' ')).includes(q),
      )
      .slice(0, 15);
  }, [intent, students, people, activeClass, manualQuery]);

  const activeTypeMeta = activeSession ? SESSION_TYPE_META[activeSession.sessionType] : null;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={intent === 'attendance' ? 'Quét QR điểm danh' : 'Quét QR tra cứu nhanh'}
      subtitle={
        intent === 'attendance'
          ? activeSession
            ? `${activeTypeMeta?.shortLabel} · ${formatViDate(activeSession.date)}${activeClass ? ` · ${activeClass.name}` : ''}`
            : 'Chọn buổi học để bắt đầu quét điểm danh'
          : 'Quét thẻ thiếu nhi hoặc mã QR lớp để mở hồ sơ ngay'
      }
      footer={
        <div className="flex items-center justify-between gap-2.5">
          {intent === 'attendance' && activeSession ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSessionDetail(activeSession.id, selectedClassId);
              }}
              className="btn-ghost px-3 py-2 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ color: 'var(--p-brand-text)' }}
            >
              <span>
                Có mặt: <strong style={{ color: 'var(--p-success)' }}>{presentInSessionCount}</strong>
              </span>
              <ArrowRight size={14} weight="bold" />
            </button>
          ) : (
            <span className="text-xs p-muted">Hỗ trợ thẻ thiếu nhi &amp; mã lớp</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="btn-primary px-6 py-2.5 text-sm font-semibold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      }
    >
      <div className="space-y-3 text-sm pb-2">
        {/* Primary Intent Switcher: Điểm danh vs Tra cứu hồ sơ */}
        <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
          <button
            type="button"
            onClick={() => {
              setIntent('attendance');
              setFeedback(null);
            }}
            className={`py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
              intent === 'attendance' ? 'p-surface p-shadow' : 'p-muted'
            }`}
          >
            <CalendarCheck size={16} weight={intent === 'attendance' ? 'fill' : 'regular'} />
            <span>Điểm danh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIntent('lookup');
              setFeedback(null);
              setSessionPickerOpen(false);
              setClassPickerOpen(false);
            }}
            className={`py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
              intent === 'lookup' ? 'p-surface p-shadow' : 'p-muted'
            }`}
          >
            <UserFocus size={16} weight={intent === 'lookup' ? 'fill' : 'regular'} />
            <span>Tra cứu hồ sơ</span>
          </button>
        </div>

        {/* Smart Session & Class Selector Strip (Attendance mode only) */}
        {intent === 'attendance' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSessionPickerOpen((v) => !v);
                  setClassPickerOpen(false);
                }}
                className="flex-1 min-w-0 px-3 py-2 rounded-2xl p-subtle flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold p-muted leading-none">
                    Buổi điểm danh
                    {activeSession?.date === todayIso ? ' · Hôm nay' : ''}
                  </div>
                  <div className="text-xs font-bold clamp-1 mt-0.5">
                    {activeSession
                      ? `${activeSession.title} (${formatViDate(activeSession.date)})`
                      : 'Chưa có buổi nào'}
                  </div>
                </div>
                <CaretDown
                  size={15}
                  weight="bold"
                  className={`p-muted shrink-0 transition-transform ${sessionPickerOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  setClassPickerOpen((v) => !v);
                  setSessionPickerOpen(false);
                }}
                className="px-3 py-2 rounded-2xl p-subtle flex items-center gap-1.5 shrink-0 max-w-[42%] cursor-pointer"
              >
                <div className="min-w-0 text-left">
                  <div className="text-[11px] font-semibold p-muted leading-none">Lớp</div>
                  <div className="text-xs font-bold clamp-1 mt-0.5">
                    {activeClass ? activeClass.name : 'Tất cả'}
                  </div>
                </div>
                <CaretDown
                  size={14}
                  weight="bold"
                  className={`p-muted shrink-0 transition-transform ${classPickerOpen ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {/* Expandable Inline Session Picker */}
            {sessionPickerOpen && (
              <div
                className="rounded-2xl p-surface overflow-hidden"
                style={{ border: '1px solid var(--p-border)' }}
              >
                <div className="max-h-44 overflow-y-auto p-divider">
                  {scannableSessions.length === 0 ? (
                    <div className="p-3 text-center text-xs p-muted">
                      Chưa có buổi học hôm nay hoặc trước đó.
                    </div>
                  ) : (
                    scannableSessions.slice(0, 14).map((s) => {
                      const active = s.id === selectedSessionId;
                      const isToday = s.date === todayIso;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSelectedSessionId(s.id);
                            setSessionPickerOpen(false);
                            setFeedback(null);
                          }}
                          className="list-row w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                          style={active ? { background: 'var(--p-brand-soft)' } : undefined}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold clamp-1">{s.title}</div>
                            <div className="text-[11px] p-muted clamp-1">
                              {isToday ? 'Hôm nay' : formatViDate(s.date)} · {s.startTime}–{s.endTime}
                            </div>
                          </div>
                          {active && (
                            <Check size={15} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
                <div
                  className="p-2"
                  style={{ borderTop: '1px solid var(--p-divider)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onCreateSession();
                    }}
                    className="btn-ghost w-full py-1.5 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    style={{ color: 'var(--p-brand-text)' }}
                  >
                    <Plus size={14} weight="bold" />
                    <span>Tạo buổi học / Thánh lễ mới</span>
                  </button>
                </div>
              </div>
            )}

            {/* Expandable Inline Class Filter Picker (with search) */}
            {classPickerOpen && (
              <div
                className="rounded-2xl p-surface overflow-hidden"
                style={{ border: '1px solid var(--p-border)' }}
              >
                <div className="p-2" style={{ borderBottom: '1px solid var(--p-divider)' }}>
                  <div className="relative">
                    <MagnifyingGlass
                      size={14}
                      className="p-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      type="text"
                      value={classSearch}
                      onChange={(e) => setClassSearch(e.target.value)}
                      placeholder="Tìm lớp nhanh..."
                      className="p-input w-full rounded-full pl-8 pr-3 py-1.5 text-xs"
                      style={{ minHeight: 34, fontSize: 13 }}
                    />
                  </div>
                </div>
                <div className="max-h-40 overflow-y-auto p-divider">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClassId(null);
                      setClassPickerOpen(false);
                    }}
                    className="list-row w-full px-3 py-2 flex items-center justify-between text-xs font-semibold cursor-pointer"
                    style={!selectedClassId ? { background: 'var(--p-brand-soft)' } : undefined}
                  >
                    <span>Tất cả các lớp</span>
                    {!selectedClassId && (
                      <Check size={14} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                    )}
                  </button>
                  {orderedClasses.map((c) => {
                    const active = c.id === selectedClassId;
                    const isMine = assignedClassIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSelectedClassId(c.id);
                          setClassPickerOpen(false);
                        }}
                        className="list-row w-full px-3 py-2 flex items-center justify-between gap-2 text-xs font-semibold text-left cursor-pointer"
                        style={active ? { background: 'var(--p-brand-soft)' } : undefined}
                      >
                        <span className="clamp-1">
                          {c.name}
                          {isMine ? ' · Phụ trách' : ''}
                        </span>
                        {active && (
                          <Check size={14} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Empty-Session Callout (only when Attendance mode & 0 scannable sessions) */}
        {intent === 'attendance' && !activeSession ? (
          <div className="rounded-[22px] p-5 p-subtle text-center space-y-3">
            <QrCode size={32} className="mx-auto p-muted" />
            <div className="space-y-1">
              <div className="text-sm font-bold">Chưa có buổi học nào để điểm danh</div>
              <p className="text-xs p-muted leading-relaxed">
                Hãy tạo buổi học / Thánh lễ hôm nay, hoặc chuyển sang tab{' '}
                <strong>Tra cứu hồ sơ</strong> để quét xem thông tin thẻ thiếu nhi.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIntent('lookup')}
                className="btn-secondary w-full py-2.5 text-xs font-semibold cursor-pointer"
              >
                Tra cứu hồ sơ
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCreateSession();
                }}
                className="btn-primary w-full py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus size={14} weight="bold" />
                <span>Tạo buổi học</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Camera Viewfinder vs Manual Input Toggle */}
            {inputMode === 'camera' ? (
              <div className="space-y-2">
                <div className="relative w-full aspect-[4/3] max-h-64 rounded-[22px] overflow-hidden bg-black flex items-center justify-center">
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />

                  {cameraState === 'active' && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <div className="w-44 h-44 rounded-3xl border-2 border-white/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.42)] relative">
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
                      <WarningCircle size={28} className="text-amber-400" />
                      <p className="text-xs leading-relaxed text-white/85">{cameraError}</p>
                      <button
                        type="button"
                        onClick={() => setInputMode('manual')}
                        className="btn-primary px-4 py-2 text-xs font-semibold cursor-pointer"
                      >
                        Chuyển sang Nhập mã / Ảnh
                      </button>
                    </div>
                  )}
                </div>

                {/* Compact action bar under viewfinder */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setInputMode('manual')}
                    className="btn-ghost px-2.5 py-1.5 font-semibold inline-flex items-center gap-1.5 p-muted cursor-pointer"
                  >
                    <Keyboard size={15} />
                    <span>Nhập mã / Tìm tên</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-ghost px-2.5 py-1.5 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ color: 'var(--p-brand-text)' }}
                  >
                    <ImageIcon size={15} />
                    <span>Quét từ ảnh</span>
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
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setInputMode('camera')}
                    className="btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera size={15} weight="bold" />
                    <span>Mở lại Camera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-ghost px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ color: 'var(--p-brand-text)' }}
                  >
                    <ImageIcon size={15} />
                    <span>Quét từ ảnh thẻ</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleDecodeImageFile}
                    className="hidden"
                  />
                </div>

                {/* Type User ID, Class Code, or Student Name */}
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
                    placeholder="Nhập mã USR-TN-..., CLS:... hoặc tên..."
                    className="p-input flex-1"
                  />
                  <button
                    type="submit"
                    className="btn-primary px-4 py-2.5 text-sm font-semibold shrink-0 cursor-pointer"
                  >
                    {intent === 'attendance' ? 'Ghi' : 'Tìm'}
                  </button>
                </form>

                {/* Quick Tap Candidates */}
                <div
                  className="p-divider max-h-44 overflow-y-auto rounded-2xl"
                  style={{ border: '1px solid var(--p-border)' }}
                >
                  {manualCandidates.map((p) => {
                    const isDone =
                      intent === 'attendance' &&
                      activeSession &&
                      attendance.some(
                        (r) =>
                          r.sessionId === activeSession.id &&
                          r.personId === p.id &&
                          r.status === 'PRESENT',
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
                        {intent === 'lookup' ? (
                          <span
                            className="text-xs font-semibold shrink-0"
                            style={{ color: 'var(--p-brand-text)' }}
                          >
                            Xem hồ sơ
                          </span>
                        ) : isDone ? (
                          <span className="st-pill st-success shrink-0">Có mặt</span>
                        ) : (
                          <span
                            className="text-xs font-semibold shrink-0"
                            style={{ color: 'var(--p-brand-text)' }}
                          >
                            Điểm danh
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* Live Scan Feedback Banner / Quick Lookup Card */}
        {feedback && (
          <div
            className="rounded-2xl p-3 space-y-2.5"
            style={{
              background:
                feedback.kind === 'success'
                  ? 'rgba(22, 163, 74, 0.14)'
                  : feedback.kind === 'error'
                    ? 'rgba(220, 38, 38, 0.13)'
                    : feedback.kind === 'lookup_person' || feedback.kind === 'lookup_class'
                      ? 'var(--p-brand-soft)'
                      : 'rgba(234, 88, 12, 0.14)',
            }}
          >
            <div className="flex items-center gap-3">
              {feedback.person ? (
                <div
                  className={`div-${feedback.person.division} w-10 h-10 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0`}
                >
                  {getInitials(feedback.person)}
                </div>
              ) : feedback.cls ? (
                <div
                  className={`div-${feedback.cls.division} w-10 h-10 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0`}
                >
                  {feedback.cls.short.slice(0, 3)}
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
                <CheckCircle
                  size={22}
                  weight="fill"
                  style={{ color: 'var(--p-success)' }}
                  className="shrink-0"
                />
              )}
            </div>

            {feedback.kind === 'lookup_person' && feedback.person && (
              <button
                type="button"
                onClick={() => {
                  const pid = feedback.person!.id;
                  onClose();
                  onOpenProfile(pid);
                }}
                className="btn-primary w-full py-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Mở hồ sơ 360</span>
                <ArrowRight size={14} weight="bold" />
              </button>
            )}

            {feedback.kind === 'lookup_class' && feedback.cls && intent === 'lookup' && (
              <button
                type="button"
                onClick={() => {
                  const cid = feedback.cls!.id;
                  onClose();
                  onOpenClassDetail(cid);
                }}
                className="btn-primary w-full py-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Mở chi tiết lớp {feedback.cls.name}</span>
                <ArrowRight size={14} weight="bold" />
              </button>
            )}
          </div>
        )}

        {/* Recently Scanned Chips in this Session */}
        {intent === 'attendance' && recentScans.length > 0 && (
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
