import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  ArrowCounterClockwise,
  ArrowRight,
  CalendarCheck,
  CaretDown,
  Check,
  CheckCircle,
  Flashlight,
  FloppyDisk,
  Image as ImageIcon,
  Keyboard,
  ListChecks,
  MagnifyingGlass,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Play,
  Plus,
  QrCode,
  SlidersHorizontal,
  SpeakerHigh,
  SpeakerSlash,
  Trash,
  UserFocus,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { SearchableSelect } from '../SearchableSelect';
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
import { lockBodyScroll, unlockBodyScroll } from '../../utils/scrollLock';

export interface QrScanOptionsPayload {
  status: 'PRESENT' | 'EXCUSED';
  strictClass: boolean;
}

export interface QrScanResult {
  alreadyChecked: boolean;
  wrongClass?: string;
  blockedWrongClass?: boolean;
  checkedAt: string;
}

export interface StagedScanItem {
  person: Person;
  status: 'PRESENT' | 'EXCUSED';
  scannedAt: string;
}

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
    options?: QrScanOptionsPayload,
  ) => QrScanResult;
  onCommitScans?: (sessionId: string, items: StagedScanItem[]) => void;
  onUndoScan: (sessionId: string, person: Person) => void;
  onOpenProfile: (personId: string) => void;
  onOpenClassDetail: (classId: string) => void;
  onOpenSessionDetail: (sessionId: string, classId: string | null) => void;
  onCreateSession: () => void;
}

type ScanIntent = 'attendance' | 'lookup';
type OverlayDrawer = null | 'session' | 'class' | 'options' | 'manual' | 'staged';

interface ScanFeedback {
  kind: 'success' | 'duplicate' | 'warning' | 'error' | 'lookup_person' | 'lookup_class';
  person?: Person;
  cls?: ParishClass;
  title: string;
  detail: string;
  time: string;
  canUndo?: boolean;
  recordedSessionId?: string;
}

interface ExtendedTrackCapabilities extends MediaTrackCapabilities {
  zoom?: { min: number; max: number; step?: number };
  torch?: boolean;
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
    if (s.date > todayIso) return false;
    const hol = findMatchingHolidayForSession(s, holidays, holidayTypes);
    return !hol?.skipsAttendance;
  });

  if (eligible.length === 0) return null;

  const todaySessions = eligible.filter((s) => s.date === todayIso);
  if (todaySessions.length > 0) {
    return [...todaySessions].sort(
      (a, b) =>
        Math.abs(parseMinutes(a.startTime) - nowMinutes) -
        Math.abs(parseMinutes(b.startTime) - nowMinutes),
    )[0];
  }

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
    osc.frequency.value = ok ? 960 : 340;
    gain.gain.value = 0.14;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (ok ? 0.11 : 0.22));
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
  onCommitScans,
  onUndoScan,
  onOpenProfile,
  onOpenClassDetail,
  onOpenSessionDetail,
  onCreateSession,
}) => {
  // Intent & Overlay drawers
  const [intent, setIntent] = useState<ScanIntent>('attendance');
  const [drawer, setDrawer] = useState<OverlayDrawer>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(initialSessionId);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(initialClassId);
  const [classSearch, setClassSearch] = useState('');
  const [manualQuery, setManualQuery] = useState('');

  // Staged scan queue (prevents multi-user overwrite; user reviews/searches/filters/deletes then taps Save)
  const [stagedScans, setStagedScans] = useState<StagedScanItem[]>([]);
  const [stagedSearch, setStagedSearch] = useState('');
  const [stagedClassFilter, setStagedClassFilter] = useState<string>('ALL');
  const [stagedStatusFilter, setStagedStatusFilter] = useState<'ALL' | 'PRESENT' | 'EXCUSED'>('ALL');
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);

  // Attendance & Scanner Preferences
  const [recordStatus, setRecordStatus] = useState<'PRESENT' | 'EXCUSED'>('PRESENT');
  const [scanPace, setScanPace] = useState<'continuous' | 'single'>('continuous');
  const [strictClass, setStrictClass] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vibrateEnabled, setVibrateEnabled] = useState(true);
  const [autoOpenLookup, setAutoOpenLookup] = useState(false);
  const [pausedSingle, setPausedSingle] = useState(false);

  // Camera, Zoom & Torch state
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [zoomRange, setZoomRange] = useState({ min: 1, max: 3 });
  const [hwZoomSupported, setHwZoomSupported] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  // Scan feedback & recent history
  const [feedback, setFeedback] = useState<ScanFeedback | null>(null);
  const [frameFlash, setFrameFlash] = useState<'idle' | 'ok' | 'warn' | 'err'>('idle');
  const [recentScans, setRecentScans] = useState<Array<{ person: Person; time: string }>>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScannedRef = useRef<{ code: string; ts: number }>({ code: '', ts: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const zoomRef = useRef(1);
  zoomRef.current = zoom;
  const hwZoomRef = useRef(false);
  hwZoomRef.current = hwZoomSupported;
  const pausedSingleRef = useRef(false);
  pausedSingleRef.current = pausedSingle;
  const pinchRef = useRef<{ dist: number; startZoom: number } | null>(null);

  const todayIso = toIsoDate(new Date());

  // Lock body scroll cleanly while full-screen scanner is open
  useEffect(() => {
    if (!open) return;
    lockBodyScroll('qr-scanner-sheet');
    return () => {
      unlockBodyScroll('qr-scanner-sheet');
    };
  }, [open]);

  // Escape key handling while full-screen scanner is open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (drawer) setDrawer(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open, drawer, onClose]);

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

  const triggerFlash = useCallback((kind: 'ok' | 'warn' | 'err') => {
    setFrameFlash(kind);
    window.setTimeout(() => setFrameFlash('idle'), 650);
  }, []);

  const applyCameraZoom = useCallback(
    (nextVal: number) => {
      const clamped = Math.max(zoomRange.min, Math.min(zoomRange.max, Number(nextVal.toFixed(2))));
      setZoom(clamped);
      const track = trackRef.current;
      if (track && hwZoomRef.current) {
        track
          .applyConstraints({
            advanced: [{ zoom: clamped } as MediaTrackConstraintSet],
          })
          .catch(() => {
            // fallback gracefully to digital zoom if hardware constraint rejected
            setHwZoomSupported(false);
          });
      }
    },
    [zoomRange.min, zoomRange.max],
  );

  const toggleTorch = useCallback(() => {
    const track = trackRef.current;
    if (!track || !torchSupported) return;
    const next = !torchOn;
    track
      .applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      })
      .then(() => setTorchOn(next))
      .catch(() => {});
  }, [torchSupported, torchOn]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    trackRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
    setCameraState('idle');
  }, []);

  // Reset & smart-pick session whenever scanner opens
  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    setIntent('attendance');
    setDrawer(null);
    setFeedback(null);
    setRecentScans([]);
    setStagedScans([]);
    setStagedSearch('');
    setStagedClassFilter('ALL');
    setStagedStatusFilter('ALL');
    setCloseConfirmOpen(false);
    setManualQuery('');
    setClassSearch('');
    setPausedSingle(false);
    setZoom(1);
    setZoomRange({ min: 1, max: 3 });
    setHwZoomSupported(false);
    setTorchOn(false);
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

  const handleCommitStagedScans = useCallback(
    (closeAfter = false) => {
      if (!activeSession || stagedScans.length === 0) {
        if (closeAfter) onClose();
        return;
      }
      if (onCommitScans) {
        onCommitScans(activeSession.id, stagedScans);
      } else {
        stagedScans.forEach((item) => {
          onRecordScan(activeSession.id, selectedClassId, item.person, {
            status: item.status,
            strictClass: false,
          });
        });
      }
      const savedCount = stagedScans.length;
      setStagedScans([]);
      setRecentScans([]);
      setDrawer(null);
      setCloseConfirmOpen(false);
      if (closeAfter) {
        onClose();
      } else {
        setFeedback({
          kind: 'success',
          title: `Đã lưu điểm danh ${savedCount} thiếu nhi!`,
          detail: `${activeSession.title} · Đồng bộ lên hệ thống`,
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        });
      }
    },
    [activeSession, stagedScans, onCommitScans, onRecordScan, selectedClassId, onClose],
  );

  const handleRequestClose = useCallback(() => {
    if (stagedScans.length > 0) {
      setCloseConfirmOpen(true);
      return;
    }
    onClose();
  }, [stagedScans.length, onClose]);

  const handleDecodedValue = useCallback(
    (rawCode: string, fromCamera = true) => {
      if (fromCamera && pausedSingleRef.current) return;
      const trimmed = rawCode.trim();
      const upper = trimmed.toUpperCase();
      if (!upper) return;

      const now = Date.now();
      if (
        fromCamera &&
        lastScannedRef.current.code === upper &&
        now - lastScannedRef.current.ts < 2400
      ) {
        return;
      }
      lastScannedRef.current = { code: upper, ts: now };

      const nowTime = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const notifyOk = () => {
        if (vibrateEnabled) {
          try {
            navigator.vibrate?.(55);
          } catch {
            // optional
          }
        }
        if (soundEnabled) playBeep(true);
      };

      const notifyErr = () => {
        if (vibrateEnabled) {
          try {
            navigator.vibrate?.([40, 40, 60]);
          } catch {
            // optional
          }
        }
        if (soundEnabled) playBeep(false);
      };

      // 1. Class QR (`CLS:<classId>`)
      if (upper.startsWith('CLS:')) {
        const rawClsId = trimmed.slice(4).trim();
        const matchedCls = classes.find((c) => c.id.toLowerCase() === rawClsId.toLowerCase());
        if (!matchedCls) {
          notifyErr();
          triggerFlash('err');
          setFeedback({
            kind: 'error',
            title: 'Không tìm thấy mã lớp học',
            detail: `Mã "${trimmed}" không khớp lớp nào hiện có.`,
            time: nowTime,
          });
          return;
        }

        notifyOk();
        triggerFlash('ok');

        if (intent === 'attendance') {
          setSelectedClassId(matchedCls.id);
          setFeedback({
            kind: 'lookup_class',
            cls: matchedCls,
            title: `Đã lọc theo lớp ${matchedCls.name}`,
            detail: 'Tiếp tục quét thẻ thiếu nhi thuộc lớp này.',
            time: nowTime,
          });
        } else {
          if (autoOpenLookup) {
            onClose();
            onOpenClassDetail(matchedCls.id);
            return;
          }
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

      // 2. Person QR (`USR-...`)
      const matched = people.find(
        (p) => p.userId.toUpperCase() === upper || p.memberCode.toUpperCase() === upper,
      );

      if (!matched) {
        notifyErr();
        triggerFlash('err');
        setFeedback({
          kind: 'error',
          title: 'Không tìm thấy mã định danh',
          detail: `Mã "${upper}" chưa có trong danh sách Xứ Đoàn.`,
          time: nowTime,
        });
        return;
      }

      const clsName = classes.find((c) => c.id === matched.classId)?.name || 'Chưa xếp lớp';

      // Lookup mode
      if (intent === 'lookup') {
        notifyOk();
        triggerFlash('ok');
        if (autoOpenLookup) {
          onClose();
          onOpenProfile(matched.id);
          return;
        }
        const presentCount = attendance.filter(
          (r) => r.personId === matched.id && r.status === 'PRESENT',
        ).length;
        const absentCount = attendance.filter(
          (r) => r.personId === matched.id && r.status === 'ABSENT',
        ).length;
        setFeedback({
          kind: 'lookup_person',
          person: matched,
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

      // Attendance mode -> Stage into session queue (save only when user confirms)
      if (!activeSession) {
        notifyErr();
        triggerFlash('warn');
        setFeedback({
          kind: 'warning',
          person: matched,
          title: 'Chưa chọn buổi học',
          detail: 'Hãy chọn buổi điểm danh ở thanh phía trên trước khi quét.',
          time: nowTime,
        });
        return;
      }

      const wrongClass =
        selectedClassId && matched.classId !== selectedClassId ? clsName : undefined;

      if (strictClass && wrongClass) {
        notifyErr();
        triggerFlash('err');
        setFeedback({
          kind: 'error',
          person: matched,
          title: `Chưa thêm · Khác lớp (${wrongClass})`,
          detail: `Đang bật chế độ chỉ nhận đúng lớp ${activeClass?.name || ''}.`,
          time: nowTime,
        });
        if (scanPace === 'single' && fromCamera) setPausedSingle(true);
        return;
      }

      const alreadyStaged = stagedScans.find(
        (item) => item.person.id === matched.id && item.status === recordStatus,
      );
      const alreadySaved = attendance.find(
        (r) =>
          r.sessionId === activeSession.id &&
          r.personId === matched.id &&
          r.status === recordStatus,
      );

      notifyOk();
      const statusText = recordStatus === 'EXCUSED' ? 'Có phép' : 'Có mặt';

      if (alreadyStaged) {
        triggerFlash('warn');
        setFeedback({
          kind: 'duplicate',
          person: matched,
          title: `Đã có trong danh sách chờ lưu (${statusText})`,
          detail: `${clsName} · Quét lúc ${alreadyStaged.scannedAt}`,
          time: nowTime,
          canUndo: true,
          recordedSessionId: activeSession.id,
        });
      } else {
        setStagedScans((prev) => {
          const rest = prev.filter((item) => item.person.id !== matched.id);
          return [{ person: matched, status: recordStatus, scannedAt: nowTime }, ...rest];
        });
        setRecentScans((prev) => {
          const filtered = prev.filter((item) => item.person.id !== matched.id);
          return [{ person: matched, time: nowTime }, ...filtered].slice(0, 8);
        });

        if (wrongClass) {
          triggerFlash('warn');
          setFeedback({
            kind: 'warning',
            person: matched,
            title: `Tạm ghi ${statusText} · Khác lớp (${wrongClass})`,
            detail: `${getFullName(matched)} thuộc ${wrongClass} · Bấm Lưu để ghi nhận`,
            time: nowTime,
            canUndo: true,
            recordedSessionId: activeSession.id,
          });
        } else if (alreadySaved) {
          triggerFlash('warn');
          setFeedback({
            kind: 'duplicate',
            person: matched,
            title: `Đã lưu ${statusText} trước đó (vẫn giữ trong phiên)`,
            detail: `${clsName} · Lúc ${nowTime}`,
            time: nowTime,
            canUndo: true,
            recordedSessionId: activeSession.id,
          });
        } else {
          triggerFlash('ok');
          setFeedback({
            kind: 'success',
            person: matched,
            title: `Đã quét (${statusText}) · Chờ bấm Lưu`,
            detail: `${clsName} · Lúc ${nowTime}`,
            time: nowTime,
            canUndo: true,
            recordedSessionId: activeSession.id,
          });
        }
      }

      if (scanPace === 'single' && fromCamera) {
        setPausedSingle(true);
      }
    },
    [
      intent,
      activeSession,
      activeClass,
      selectedClassId,
      recordStatus,
      strictClass,
      scanPace,
      soundEnabled,
      vibrateEnabled,
      autoOpenLookup,
      people,
      classes,
      students,
      attendance,
      stagedScans,
      onClose,
      onOpenProfile,
      onOpenClassDetail,
      triggerFlash,
    ],
  );

  const handleDecodedValueRef = useRef(handleDecodedValue);
  handleDecodedValueRef.current = handleDecodedValue;

  // Start rear camera whenever scanner is open and ready to scan
  const shouldRunCamera = open && (intent === 'lookup' || Boolean(activeSession));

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
          'Trình duyệt hiện tại chưa hỗ trợ mở Camera. Bạn có thể bấm "Nhập mã" hoặc "Ảnh thẻ" ở bên dưới.',
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const [videoTrack] = stream.getVideoTracks();
        trackRef.current = videoTrack || null;

        // Probe hardware zoom & torch capabilities
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          try {
            const caps = videoTrack.getCapabilities() as ExtendedTrackCapabilities;
            if (caps.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number' && caps.zoom.max > caps.zoom.min) {
              setHwZoomSupported(true);
              setZoomRange({
                min: Math.max(1, caps.zoom.min),
                max: Math.min(5, caps.zoom.max),
              });
              setZoom(Math.max(1, caps.zoom.min));
            } else {
              setHwZoomSupported(false);
              setZoomRange({ min: 1, max: 3 });
              setZoom(1);
            }
            setTorchSupported(Boolean(caps.torch));
          } catch {
            setHwZoomSupported(false);
            setZoomRange({ min: 1, max: 3 });
          }
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        await video.play();
        setCameraState('active');

        type BarcodeDetectorCtor = new (opts: { formats: string[] }) => {
          detect: (src: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
        };
        const NativeDetector = (
          window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }
        ).BarcodeDetector;
        let nativeDetector: InstanceType<BarcodeDetectorCtor> | null = null;
        if (NativeDetector) {
          try {
            nativeDetector = new NativeDetector({ formats: ['qr_code'] });
          } catch {
            nativeDetector = null;
          }
        }

        let lastDecodeTs = 0;
        let detectingNative = false;

        const tick = (nowTs: number) => {
          if (cancelled) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (
            v &&
            c &&
            !pausedSingleRef.current &&
            v.readyState === v.HAVE_ENOUGH_DATA &&
            v.videoWidth > 0 &&
            nowTs - lastDecodeTs >= 45
          ) {
            lastDecodeTs = nowTs;
            const effectiveDigitalZoom = hwZoomRef.current ? 1 : Math.max(1, zoomRef.current);

            if (nativeDetector && effectiveDigitalZoom === 1 && !detectingNative) {
              detectingNative = true;
              nativeDetector
                .detect(v)
                .then((codes) => {
                  const val = codes?.[0]?.rawValue;
                  if (val && !cancelled) handleDecodedValueRef.current(val, true);
                })
                .catch(() => {})
                .finally(() => {
                  detectingNative = false;
                });
            } else {
              // Crop a square central ROI matching the viewfinder (6x fewer pixels than full frame -> instant jsQR!)
              const baseSide = Math.min(v.videoWidth, v.videoHeight) * 0.72;
              const srcSide = Math.max(120, Math.round(baseSide / effectiveDigitalZoom));
              const srcX = Math.round((v.videoWidth - srcSide) / 2);
              const srcY = Math.round((v.videoHeight - srcSide) / 2);

              const targetSide = Math.min(380, srcSide);
              if (c.width !== targetSide || c.height !== targetSide) {
                c.width = targetSide;
                c.height = targetSide;
              }
              const ctx = c.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, srcX, srcY, srcSide, srcSide, 0, 0, targetSide, targetSide);
                const imgData = ctx.getImageData(0, 0, targetSide, targetSide);
                const qr = jsQR(imgData.data, targetSide, targetSide, {
                  inversionAttempts: 'dontInvert',
                });
                if (qr?.data) {
                  handleDecodedValueRef.current(qr.data, true);
                }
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
            ? 'Chưa cấp quyền Camera. Hãy cho phép truy cập Camera trong trình duyệt rồi mở lại, hoặc dùng "Nhập mã" / "Ảnh thẻ".'
            : 'Không mở được Camera trên thiết bị này. Bạn có thể dùng "Nhập mã" hoặc "Ảnh thẻ" ở bên dưới.';
        setCameraError(msg);
      }
    };

    start();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [shouldRunCamera, stopCamera]);

  // Two-finger Pinch-to-Zoom on the live camera surface
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current = { dist: Math.hypot(dx, dy), startZoom: zoom };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const curDist = Math.hypot(dx, dy);
      if (pinchRef.current.dist > 10) {
        const factor = curDist / pinchRef.current.dist;
        applyCameraZoom(pinchRef.current.startZoom * factor);
      }
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current = null;
  };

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
          if (soundEnabled) playBeep(false);
          triggerFlash('err');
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

  const manualCandidates = useMemo(() => {
    const base =
      intent === 'attendance'
        ? activeClass
          ? students.filter((s) => s.classId === activeClass.id)
          : students
        : people;
    const q = normalizeVi(manualQuery);
    if (!q) return base.slice(0, 15);
    return base
      .filter((p) =>
        normalizeVi([p.userId, p.saintName, p.lastMiddleName, p.firstName].join(' ')).includes(q),
      )
      .slice(0, 20);
  }, [intent, students, people, activeClass, manualQuery]);

  if (!open) return null;

  const zoomPresets = [1, 1.5, 2, 3].filter((z) => z >= zoomRange.min && z <= zoomRange.max + 0.01);
  const hasCustomOptions =
    recordStatus !== 'PRESENT' || scanPace !== 'continuous' || strictClass || autoOpenLookup;

  const cornerColor =
    frameFlash === 'ok'
      ? '#4ADE80'
      : frameFlash === 'warn'
        ? '#FBBF24'
        : frameFlash === 'err'
          ? '#F87171'
          : '#FFFFFF';

  return (
    <div
      className="fixed inset-0 z-[55] h-[100dvh] w-full bg-[#07070A] text-white flex flex-col overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Quét mã QR toàn màn hình"
    >
      {/* Hidden file input for photo QR scan */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleDecodeImageFile}
        className="hidden"
      />

      {/* FULL-SCREEN LIVE CAMERA LAYER */}
      <div
        className="absolute inset-0 overflow-hidden bg-black"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <video
          ref={videoRef}
          muted
          playsInline
          className="w-full h-full object-cover origin-center transition-transform duration-150"
          style={
            !hwZoomSupported && zoom > 1
              ? { transform: `scale(${zoom})` }
              : undefined
          }
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Empty-session or Camera-error dark overlay */}
        {intent === 'attendance' && !activeSession ? (
          <div className="absolute inset-0 bg-[#0B0B0F] flex flex-col items-center justify-center p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-4">
              <QrCode size={34} className="text-white/80" />
            </div>
            <h2 className="text-lg font-bold">Chưa có buổi học để điểm danh</h2>
            <p className="text-sm text-white/65 max-w-xs mt-1.5 leading-relaxed">
              Tạo nhanh buổi học / Thánh lễ hôm nay, hoặc chuyển sang chế độ{' '}
              <strong className="text-white">Tra cứu</strong> để quét xem hồ sơ thiếu nhi.
            </p>
            <div className="mt-5 flex items-center gap-2.5 w-full max-w-xs">
              <button
                type="button"
                onClick={() => setIntent('lookup')}
                className="flex-1 py-3 rounded-full bg-white/12 text-sm font-semibold text-white cursor-pointer active:scale-95 transition"
              >
                Tra cứu hồ sơ
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCreateSession();
                }}
                className="flex-1 py-3 rounded-full bg-[#D65365] text-sm font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
              >
                <Plus size={16} weight="bold" />
                <span>Tạo buổi học</span>
              </button>
            </div>
          </div>
        ) : cameraState === 'starting' ? (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-2.5 text-white/85 text-sm">
            <QrCode size={36} className="animate-pulse text-[#F5A3AE]" />
            <span>Đang khởi động Camera...</span>
          </div>
        ) : cameraState === 'error' ? (
          <div className="absolute inset-0 bg-[#0B0B0F]/95 flex flex-col items-center justify-center p-6 text-center gap-3">
            <WarningCircle size={38} className="text-amber-400" />
            <p className="text-sm text-white/80 max-w-xs leading-relaxed">{cameraError}</p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-full bg-white/12 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImageIcon size={16} />
                <span>Quét từ ảnh</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawer('manual')}
                className="px-4 py-2.5 rounded-full bg-[#D65365] text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Keyboard size={16} />
                <span>Nhập mã / Tìm tên</span>
              </button>
            </div>
          </div>
        ) : (
          /* Active Viewfinder Reticle with Dark Vignette */
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center pb-16">
            <div
              className="w-60 h-60 sm:w-68 sm:h-68 rounded-[28px] relative transition-colors duration-200"
              style={{
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.56)',
              }}
            >
              {/* 4 Crisp Glowing Corner Brackets */}
              <span
                className="absolute -top-0.5 -left-0.5 w-8 h-8 rounded-tl-[26px] transition-colors duration-200"
                style={{ borderTop: `3.5px solid ${cornerColor}`, borderLeft: `3.5px solid ${cornerColor}` }}
              />
              <span
                className="absolute -top-0.5 -right-0.5 w-8 h-8 rounded-tr-[26px] transition-colors duration-200"
                style={{ borderTop: `3.5px solid ${cornerColor}`, borderRight: `3.5px solid ${cornerColor}` }}
              />
              <span
                className="absolute -bottom-0.5 -left-0.5 w-8 h-8 rounded-bl-[26px] transition-colors duration-200"
                style={{ borderBottom: `3.5px solid ${cornerColor}`, borderLeft: `3.5px solid ${cornerColor}` }}
              />
              <span
                className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-br-[26px] transition-colors duration-200"
                style={{ borderBottom: `3.5px solid ${cornerColor}`, borderRight: `3.5px solid ${cornerColor}` }}
              />

              {/* Subtle Laser Beam while actively scanning */}
              {!pausedSingle && cameraState === 'active' && (
                <div
                  className="absolute inset-x-4 top-1/2 h-[2px] rounded-full animate-pulse"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent, rgba(214,83,101,0.95), transparent)',
                    boxShadow: '0 0 12px rgba(214,83,101,0.85)',
                  }}
                />
              )}

              {/* Paused overlay in Single-Scan mode */}
              {pausedSingle && (
                <div className="absolute inset-0 rounded-[26px] bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center text-center px-4">
                  <CheckCircle size={34} weight="fill" className="text-emerald-400 mb-1.5" />
                  <span className="text-xs font-bold text-white">Đã tạm dừng quét</span>
                  <span className="text-[11px] text-white/70 mt-0.5">
                    Chạm &ldquo;Tiếp tục quét&rdquo; bên dưới
                  </span>
                </div>
              )}

              {/* Live Zoom badge when zoomed > 1x */}
              {zoom > 1.04 && (
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-[11px] font-bold tabular-nums text-white/90">
                  {zoom.toFixed(1)}×
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* TOP FLOATING DARK HEADER */}
      <div
        className="relative z-10 px-4 pb-2 space-y-2.5"
        style={{
          paddingTop: 'max(14px, calc(env(safe-area-inset-top) + 8px))',
          background: 'linear-gradient(180deg, rgba(7,7,10,0.82) 0%, rgba(7,7,10,0.38) 78%, transparent 100%)',
        }}
      >
        <div className="max-w-xl mx-auto flex items-center justify-between gap-2">
          {/* Close Button (warns if unsaved staged scans exist) */}
          <button
            type="button"
            onClick={handleRequestClose}
            className="w-10 h-10 rounded-full bg-white/12 backdrop-blur-md flex items-center justify-center text-white cursor-pointer active:scale-95 transition shrink-0"
            title="Đóng máy quét"
            aria-label="Đóng"
          >
            <X size={20} weight="bold" />
          </button>

          {/* Intent Segmented Pill: Điểm danh | Tra cứu */}
          <div className="p-1 rounded-full bg-white/12 backdrop-blur-md grid grid-cols-2 gap-0.5 w-52">
            <button
              type="button"
              onClick={() => {
                setIntent('attendance');
                setFeedback(null);
                setPausedSingle(false);
              }}
              className={`py-1.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
                intent === 'attendance' ? 'bg-white text-[#141418]' : 'text-white/80'
              }`}
            >
              <CalendarCheck size={14} weight={intent === 'attendance' ? 'fill' : 'regular'} />
              <span>Điểm danh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIntent('lookup');
                setFeedback(null);
                setPausedSingle(false);
              }}
              className={`py-1.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
                intent === 'lookup' ? 'bg-white text-[#141418]' : 'text-white/80'
              }`}
            >
              <UserFocus size={14} weight={intent === 'lookup' ? 'fill' : 'regular'} />
              <span>Tra cứu</span>
            </button>
          </div>

          {/* Single Compact Settings / More Button (Torch, Sound, Photo Scan, Pace, Status, Strict Class) */}
          <button
            type="button"
            onClick={() => setDrawer('options')}
            className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center cursor-pointer active:scale-95 transition relative shrink-0 ${
              torchOn ? 'bg-amber-400 text-black' : 'bg-white/12 text-white'
            }`}
            title="Cài đặt & Tùy chọn quét"
            aria-label="Cài đặt & Tùy chọn quét"
          >
            <SlidersHorizontal size={19} weight="bold" />
            {(hasCustomOptions || !soundEnabled) && !torchOn && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#F5A3AE]" />
            )}
          </button>
        </div>

        {/* Attendance Session & Class Selector Pills */}
        {intent === 'attendance' && (
          <div className="max-w-xl mx-auto space-y-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawer('session')}
                className="flex-1 min-w-0 px-3.5 py-2 rounded-2xl bg-black/55 backdrop-blur-md border border-white/12 flex items-center justify-between gap-2 text-left cursor-pointer active:scale-[0.99] transition"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[10.5px] font-semibold text-white/60 leading-none">
                    Buổi điểm danh{activeSession?.date === todayIso ? ' · Hôm nay' : ''}
                  </div>
                  <div className="text-xs font-bold text-white clamp-1 mt-0.5">
                    {activeSession
                      ? `${activeSession.title} (${formatViDate(activeSession.date)})`
                      : 'Chọn buổi học'}
                  </div>
                </div>
                <CaretDown size={14} weight="bold" className="text-white/70 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setDrawer('class')}
                className="px-3.5 py-2 rounded-2xl bg-black/55 backdrop-blur-md border border-white/12 flex items-center gap-1.5 shrink-0 max-w-[40%] cursor-pointer active:scale-[0.99] transition"
              >
                <div className="min-w-0 text-left">
                  <div className="text-[10.5px] font-semibold text-white/60 leading-none">Lớp</div>
                  <div className="text-xs font-bold text-white clamp-1 mt-0.5">
                    {activeClass ? activeClass.name : 'Tất cả'}
                  </div>
                </div>
                <CaretDown size={13} weight="bold" className="text-white/70 shrink-0" />
              </button>
            </div>

            {/* Active custom scan-mode pills */}
            {(recordStatus !== 'PRESENT' || scanPace === 'single' || strictClass) && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {recordStatus === 'EXCUSED' && (
                  <button
                    type="button"
                    onClick={() => setDrawer('options')}
                    className="px-2.5 py-0.5 rounded-full bg-blue-500/25 border border-blue-400/35 text-[11px] font-semibold text-blue-200 cursor-pointer"
                  >
                    Đang ghi: Có phép
                  </button>
                )}
                {scanPace === 'single' && (
                  <button
                    type="button"
                    onClick={() => setDrawer('options')}
                    className="px-2.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/35 text-[11px] font-semibold text-amber-200 cursor-pointer"
                  >
                    Chế độ: Từng em
                  </button>
                )}
                {strictClass && (
                  <button
                    type="button"
                    onClick={() => setDrawer('options')}
                    className="px-2.5 py-0.5 rounded-full bg-rose-500/25 border border-rose-400/35 text-[11px] font-semibold text-rose-200 cursor-pointer"
                  >
                    Chỉ nhận đúng lớp
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* SPACER */}
      <div className="flex-1" />

      {/* BOTTOM FLOATING DARK CONTROL DOCK */}
      <div
        className="relative z-10 px-4 pt-4 space-y-2.5"
        style={{
          paddingBottom: 'max(18px, calc(env(safe-area-inset-bottom) + 12px))',
          background:
            'linear-gradient(0deg, rgba(7,7,10,0.94) 0%, rgba(7,7,10,0.72) 68%, transparent 100%)',
        }}
      >
        <div className="max-w-xl mx-auto space-y-2.5">
          {/* Live Scan Result Card */}
          {feedback && (
            <div
              className="rounded-2xl p-3 backdrop-blur-xl border space-y-2"
              style={{
                background:
                  feedback.kind === 'success'
                    ? 'rgba(20, 83, 45, 0.78)'
                    : feedback.kind === 'error'
                      ? 'rgba(127, 29, 29, 0.80)'
                      : feedback.kind === 'lookup_person' || feedback.kind === 'lookup_class'
                        ? 'rgba(30, 30, 38, 0.88)'
                        : 'rgba(120, 53, 15, 0.78)',
                borderColor:
                  feedback.kind === 'success'
                    ? 'rgba(74, 222, 128, 0.35)'
                    : feedback.kind === 'error'
                      ? 'rgba(248, 113, 113, 0.35)'
                      : 'rgba(255, 255, 255, 0.14)',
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
                  <WarningCircle size={26} className="text-rose-300 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-white clamp-1">
                    {feedback.person ? getFullName(feedback.person) : feedback.title}
                  </div>
                  <div className="text-xs text-white/75 clamp-1">
                    {feedback.person ? `${feedback.title} · ${feedback.detail}` : feedback.detail}
                  </div>
                </div>
                {feedback.canUndo && feedback.person && feedback.recordedSessionId ? (
                  <button
                    type="button"
                    onClick={() => {
                      const pid = feedback.person!.id;
                      setStagedScans((prev) => prev.filter((item) => item.person.id !== pid));
                      setRecentScans((prev) => prev.filter((item) => item.person.id !== pid));
                      setFeedback(null);
                      setPausedSingle(false);
                    }}
                    className="px-2.5 py-1.5 rounded-full bg-white/15 text-[11px] font-bold text-white inline-flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition"
                  >
                    <ArrowCounterClockwise size={13} weight="bold" />
                    <span>Bỏ ra</span>
                  </button>
                ) : feedback.kind === 'success' ? (
                  <CheckCircle size={22} weight="fill" className="text-emerald-400 shrink-0" />
                ) : null}
              </div>

              {feedback.kind === 'lookup_person' && feedback.person && (
                <button
                  type="button"
                  onClick={() => {
                    const pid = feedback.person!.id;
                    onClose();
                    onOpenProfile(pid);
                  }}
                  className="w-full py-2.5 rounded-full bg-[#D65365] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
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
                  className="w-full py-2.5 rounded-full bg-[#D65365] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
                >
                  <span>Mở chi tiết lớp {feedback.cls.name}</span>
                  <ArrowRight size={14} weight="bold" />
                </button>
              )}
            </div>
          )}

          {/* Recent Scanned Strip */}
          {intent === 'attendance' && recentScans.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {recentScans.map(({ person, time }) => (
                <span
                  key={person.id}
                  className={`div-${person.division} inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/12 text-white shrink-0`}
                >
                  <span className="w-5 h-5 rounded-full d-avatar flex items-center justify-center text-[9px] font-bold">
                    {getInitials(person)}
                  </span>
                  <span className="clamp-1">{person.firstName}</span>
                  <span className="font-mono text-[10px] text-white/60">{time}</span>
                </span>
              ))}
            </div>
          )}

          {/* Camera Zoom In / Out Control Bar */}
          {cameraState === 'active' && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => applyCameraZoom(zoom - 0.5)}
                disabled={zoom <= zoomRange.min + 0.01}
                className="w-8 h-8 rounded-full bg-white/12 flex items-center justify-center text-white disabled:opacity-35 cursor-pointer active:scale-95 transition shrink-0"
                title="Thu nhỏ (Zoom Out)"
                aria-label="Thu nhỏ camera"
              >
                <MagnifyingGlassMinus size={16} weight="bold" />
              </button>

              <div className="flex items-center gap-1 p-1 rounded-full bg-black/60 backdrop-blur-md border border-white/12">
                {zoomPresets.map((preset) => {
                  const isCurrent = Math.abs(zoom - preset) < 0.18;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => applyCameraZoom(preset)}
                      className={`min-w-[38px] px-2 py-1 rounded-full text-[11.5px] font-bold tabular-nums cursor-pointer transition ${
                        isCurrent ? 'bg-white text-[#141418]' : 'text-white/75'
                      }`}
                    >
                      {preset === Math.floor(preset) ? `${preset}×` : `${preset.toFixed(1)}×`}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => applyCameraZoom(zoom + 0.5)}
                disabled={zoom >= zoomRange.max - 0.01}
                className="w-8 h-8 rounded-full bg-white/12 flex items-center justify-center text-white disabled:opacity-35 cursor-pointer active:scale-95 transition shrink-0"
                title="Phóng to (Zoom In)"
                aria-label="Phóng to camera"
              >
                <MagnifyingGlassPlus size={16} weight="bold" />
              </button>
            </div>
          )}

          {/* Bottom Ergonomic Mobile-First Action Bar */}
          <div className="flex items-center justify-between gap-2 pt-1">
            {/* Left: Manual Input / Name Search */}
            <button
              type="button"
              onClick={() => setDrawer('manual')}
              className="flex flex-col items-center justify-center gap-0.5 w-14 py-1.5 rounded-2xl bg-white/10 text-white cursor-pointer active:scale-95 transition shrink-0"
              aria-label="Nhập mã hoặc tìm tên"
            >
              <Keyboard size={19} weight="bold" />
              <span className="text-[10px] font-semibold text-white/85">Nhập mã</span>
            </button>

            {/* Center PRIMARY Pill: Resume Scan (if paused) OR "{x} thiếu nhi đã điểm danh" (opens review sheet) */}
            {pausedSingle ? (
              <button
                type="button"
                onClick={() => {
                  setPausedSingle(false);
                  lastScannedRef.current = { code: '', ts: 0 };
                }}
                className="flex-1 h-12 rounded-full bg-[#D65365] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition shadow-lg"
              >
                <Play size={16} weight="fill" />
                <span>Tiếp tục quét</span>
              </button>
            ) : intent === 'attendance' && activeSession ? (
              <button
                type="button"
                onClick={() => setDrawer('staged')}
                className="flex-1 min-w-0 h-12 px-3.5 rounded-full bg-white/14 backdrop-blur-md border border-white/15 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
              >
                <ListChecks size={17} weight="bold" className="text-emerald-400 shrink-0" />
                <span className="clamp-1">
                  <strong className="text-emerald-400 text-sm tabular-nums">
                    {stagedScans.length}
                  </strong>{' '}
                  thiếu nhi đã điểm danh
                </span>
              </button>
            ) : (
              <div className="flex-1 text-center text-xs text-white/65 px-2">
                Đưa mã QR thẻ thiếu nhi hoặc lớp vào khung
              </div>
            )}

            {/* Right PRIMARY CTA: Save staged scans (when > 0) OR Scan from Photo */}
            {intent === 'attendance' && activeSession && stagedScans.length > 0 ? (
              <button
                type="button"
                onClick={() => handleCommitStagedScans(false)}
                className="h-12 px-4 rounded-full bg-[#D65365] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition shadow-lg shrink-0"
              >
                <FloppyDisk size={17} weight="bold" />
                <span>Lưu ({stagedScans.length})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-0.5 w-14 py-1.5 rounded-2xl bg-white/10 text-white cursor-pointer active:scale-95 transition shrink-0"
                aria-label="Quét từ ảnh"
              >
                <ImageIcon size={19} weight="bold" />
                <span className="text-[10px] font-semibold text-white/85">Ảnh thẻ</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* STANDARD LIGHT BOTTOM SHEETS (Session, Class, Options, Manual, Staged) */}
      {/* ===================================================================== */}
      <BottomSheet
        open={Boolean(drawer)}
        onClose={() => setDrawer(null)}
        zIndex={65}
        title={
          drawer === 'options'
            ? 'Tiện ích & Tùy chọn quét'
            : drawer === 'session'
              ? 'Chọn buổi điểm danh'
              : drawer === 'class'
                ? 'Lọc theo lớp'
                : drawer === 'staged'
                  ? `Phiên quét hiện tại (${stagedScans.length} em)`
                  : intent === 'attendance'
                    ? 'Nhập mã / Điểm danh nhanh'
                    : 'Nhập mã / Tra cứu nhanh'
        }
        subtitle={
          drawer === 'staged' && activeSession
            ? `${activeSession.title} · Đã lưu trước đó: ${presentInSessionCount} em`
            : drawer === 'options'
              ? 'Cài đặt nhịp quét, đèn pin và trạng thái mặc định'
              : drawer === 'session'
                ? 'Chọn buổi học hoặc Thánh lễ cần điểm danh'
                : drawer === 'class'
                  ? 'Lọc nhanh thẻ thiếu nhi theo lớp'
                  : undefined
        }
        footer={
          drawer === 'staged' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDrawer(null)}
                className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer"
              >
                Quét tiếp
              </button>
              <button
                type="button"
                disabled={stagedScans.length === 0}
                onClick={() => handleCommitStagedScans(false)}
                className="btn-primary w-full py-3 text-sm font-bold disabled:opacity-45 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FloppyDisk size={16} weight="bold" />
                <span>Lưu ({stagedScans.length})</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setDrawer(null)}
              className="btn-secondary w-full py-2.5 text-sm font-semibold cursor-pointer"
            >
              Xong
            </button>
          )
        }
      >
        <div className="space-y-4 text-sm pb-2">
          {/* 1. SCAN OPTIONS & SECONDARY TOOLS DRAWER */}
          {drawer === 'options' && (
            <>
              <div className={`grid gap-2 ${torchSupported ? 'grid-cols-3' : 'grid-cols-2'}`}>
                <button
                  type="button"
                  onClick={() => {
                    setDrawer(null);
                    fileInputRef.current?.click();
                  }}
                  className="py-2.5 px-2 rounded-2xl p-subtle flex flex-col items-center justify-center gap-1 text-xs font-semibold cursor-pointer"
                >
                  <ImageIcon size={18} weight="bold" />
                  <span>Quét ảnh thẻ</span>
                </button>
                {torchSupported && (
                  <button
                    type="button"
                    onClick={toggleTorch}
                    className={`py-2.5 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 text-xs font-semibold cursor-pointer ${
                      torchOn ? 'st-warning' : 'p-subtle'
                    }`}
                  >
                    <Flashlight size={18} weight={torchOn ? 'fill' : 'bold'} />
                    <span>{torchOn ? 'Tắt đèn pin' : 'Đèn pin'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  className="py-2.5 px-2 rounded-2xl p-subtle flex flex-col items-center justify-center gap-1 text-xs font-semibold cursor-pointer"
                >
                  {soundEnabled ? (
                    <SpeakerHigh size={18} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                  ) : (
                    <SpeakerSlash size={18} weight="bold" className="p-muted" />
                  )}
                  <span>{soundEnabled ? 'Tiếng bíp: Bật' : 'Tiếng bíp: Tắt'}</span>
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider p-muted">
                  Trạng thái ghi nhận khi quét
                </div>
                <div className="grid grid-cols-2 p-1 rounded-full p-subtle gap-1">
                  <button
                    type="button"
                    onClick={() => setRecordStatus('PRESENT')}
                    className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                      recordStatus === 'PRESENT' ? 'p-surface p-shadow' : 'p-muted'
                    }`}
                  >
                    Có mặt (Mặc định)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecordStatus('EXCUSED')}
                    className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                      recordStatus === 'EXCUSED' ? 'p-surface p-shadow' : 'p-muted'
                    }`}
                  >
                    Nghỉ có phép
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider p-muted">
                  Nhịp quét liên tục
                </div>
                <div className="grid grid-cols-2 p-1 rounded-full p-subtle gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setScanPace('continuous');
                      setPausedSingle(false);
                    }}
                    className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                      scanPace === 'continuous' ? 'p-surface p-shadow' : 'p-muted'
                    }`}
                  >
                    Quét liên tiếp
                  </button>
                  <button
                    type="button"
                    onClick={() => setScanPace('single')}
                    className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                      scanPace === 'single' ? 'p-surface p-shadow' : 'p-muted'
                    }`}
                  >
                    Quét từng em
                  </button>
                </div>
              </div>

              {cameraState === 'active' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wider p-muted">
                      Mức phóng to Camera
                    </span>
                    <span className="font-bold tabular-nums" style={{ color: 'var(--p-brand-text)' }}>
                      {zoom.toFixed(1)}× {hwZoomSupported ? '(Quang học)' : '(Kỹ thuật số)'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={zoomRange.min}
                    max={zoomRange.max}
                    step={0.1}
                    value={zoom}
                    onChange={(e) => applyCameraZoom(Number(e.target.value))}
                    className="w-full accent-[#B83A4B]"
                  />
                </div>
              )}

              <div className="p-divider rounded-2xl p-subtle px-3.5">
                <label className="py-3 flex items-center justify-between gap-3 cursor-pointer">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">Chỉ nhận đúng lớp đã chọn</div>
                    <div className="text-xs p-muted clamp-1">
                      Chặn không ghi nhận nếu thẻ thuộc lớp khác
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={strictClass}
                    onChange={(e) => setStrictClass(e.target.checked)}
                    className="w-5 h-5 accent-[#B83A4B] shrink-0"
                  />
                </label>

                <label className="py-3 flex items-center justify-between gap-3 cursor-pointer">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">Rung phản hồi nhẹ</div>
                    <div className="text-xs p-muted clamp-1">
                      Hỗ trợ trên điện thoại có motor rung
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={vibrateEnabled}
                    onChange={(e) => setVibrateEnabled(e.target.checked)}
                    className="w-5 h-5 accent-[#B83A4B] shrink-0"
                  />
                </label>

                <label className="py-3 flex items-center justify-between gap-3 cursor-pointer">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">Tự mở hồ sơ khi Tra cứu</div>
                    <div className="text-xs p-muted clamp-1">
                      Mở ngay Hồ sơ 360 khi quét ở tab Tra cứu
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoOpenLookup}
                    onChange={(e) => setAutoOpenLookup(e.target.checked)}
                    className="w-5 h-5 accent-[#B83A4B] shrink-0"
                  />
                </label>
              </div>

              {activeSession && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawer(null);
                    onClose();
                    onOpenSessionDetail(activeSession.id, selectedClassId);
                  }}
                  className="btn-secondary w-full py-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Xem danh sách buổi điểm danh ({presentInSessionCount} đã lưu)</span>
                  <ArrowRight size={14} weight="bold" />
                </button>
              )}
            </>
          )}

          {/* 2. SESSION PICKER DRAWER */}
          {drawer === 'session' && (
            <div className="space-y-3">
              <div className="p-divider rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--p-divider)' }}>
                {scannableSessions.length === 0 ? (
                  <div className="p-4 text-center text-xs p-muted">
                    Chưa có buổi học hôm nay hoặc trước đó.
                  </div>
                ) : (
                  scannableSessions.slice(0, 18).map((s) => {
                    const active = s.id === selectedSessionId;
                    const isToday = s.date === todayIso;
                    const typeMeta = SESSION_TYPE_META[s.sessionType];
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedSessionId(s.id);
                          setDrawer(null);
                          setFeedback(null);
                        }}
                        className="list-row w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left cursor-pointer"
                        style={active ? { background: 'var(--p-brand-soft)' } : undefined}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold clamp-1">{s.title}</div>
                          <div className="text-xs p-muted clamp-1 mt-0.5">
                            {isToday ? 'Hôm nay' : formatViDate(s.date)} · {s.startTime}–{s.endTime} ·{' '}
                            {typeMeta.shortLabel}
                          </div>
                        </div>
                        {active && (
                          <Check size={17} weight="bold" style={{ color: 'var(--p-brand-text)' }} className="shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setDrawer(null);
                  onClose();
                  onCreateSession();
                }}
                className="btn-secondary w-full py-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} weight="bold" />
                <span>Tạo buổi học / Thánh lễ mới</span>
              </button>
            </div>
          )}

          {/* 3. CLASS FILTER DRAWER */}
          {drawer === 'class' && (
            <div className="space-y-3">
              <div className="relative">
                <MagnifyingGlass
                  size={16}
                  className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  value={classSearch}
                  onChange={(e) => setClassSearch(e.target.value)}
                  placeholder="Tìm lớp nhanh..."
                  className="p-input pl-10 rounded-full"
                />
              </div>
              <div className="p-divider rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--p-divider)' }}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedClassId(null);
                    setDrawer(null);
                  }}
                  className="list-row w-full px-3.5 py-3 flex items-center justify-between text-sm font-semibold cursor-pointer"
                  style={!selectedClassId ? { background: 'var(--p-brand-soft)' } : undefined}
                >
                  <span>Tất cả các lớp</span>
                  {!selectedClassId && (
                    <Check size={16} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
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
                        setDrawer(null);
                      }}
                      className="list-row w-full px-3.5 py-3 flex items-center justify-between gap-2 text-sm font-semibold text-left cursor-pointer"
                      style={active ? { background: 'var(--p-brand-soft)' } : undefined}
                    >
                      <span className="clamp-1">
                        {c.name}
                        {isMine ? ' · Phụ trách' : ''}
                      </span>
                      {active && (
                        <Check size={16} weight="bold" style={{ color: 'var(--p-brand-text)' }} className="shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. MANUAL CODE / STUDENT SEARCH DRAWER */}
          {drawer === 'manual' && (
            <div className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (manualQuery.trim()) {
                    handleDecodedValue(manualQuery.trim(), false);
                    setManualQuery('');
                    setDrawer(null);
                  }
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder="Nhập mã USR-TN-..., CLS:... hoặc tên..."
                  className="p-input flex-1 rounded-full"
                  autoFocus
                />
                <button
                  type="submit"
                  className="btn-primary px-4 py-2.5 text-sm font-bold shrink-0 cursor-pointer"
                >
                  {intent === 'attendance' ? 'Ghi' : 'Tìm'}
                </button>
              </form>

              <div className="p-divider rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--p-divider)' }}>
                {manualCandidates.map((p) => {
                  const isStaged = stagedScans.some((item) => item.person.id === p.id);
                  const isDone =
                    intent === 'attendance' &&
                    activeSession &&
                    (isStaged ||
                      attendance.some(
                        (r) =>
                          r.sessionId === activeSession.id &&
                          r.personId === p.id &&
                          r.status === recordStatus,
                      ));
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        handleDecodedValue(p.userId, false);
                        setDrawer(null);
                      }}
                      className={`div-${p.division} list-row w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-[11px] shrink-0">
                          {getInitials(p)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold clamp-1">
                            {getFullName(p)}
                          </div>
                          <div className="text-[11px] font-mono p-muted clamp-1">
                            {p.userId}
                          </div>
                        </div>
                      </div>
                      {intent === 'lookup' ? (
                        <span className="text-xs font-bold shrink-0" style={{ color: 'var(--p-brand-text)' }}>
                          Xem
                        </span>
                      ) : isDone ? (
                        <span className="st-pill st-success shrink-0">
                          {isStaged ? 'Chờ lưu' : recordStatus === 'EXCUSED' ? 'Có phép' : 'Có mặt'}
                        </span>
                      ) : (
                        <span className="text-xs font-bold shrink-0" style={{ color: 'var(--p-brand-text)' }}>
                          Điểm danh
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. STAGED SCANS REVIEW DRAWER (Search, SearchableSelect Filters, Delete, Save) */}
          {drawer === 'staged' && (() => {
            const sq = normalizeVi(stagedSearch);
            const stagedClassIds = Array.from(
              new Set(stagedScans.map((s) => s.person.classId || 'UNASSIGNED')),
            );
            const filteredStaged = stagedScans.filter((item) => {
              if (
                stagedClassFilter !== 'ALL' &&
                (item.person.classId || 'UNASSIGNED') !== stagedClassFilter
              ) {
                return false;
              }
              if (stagedStatusFilter !== 'ALL' && item.status !== stagedStatusFilter) {
                return false;
              }
              if (sq) {
                const clsName =
                  classes.find((c) => c.id === item.person.classId)?.name || '';
                const hay = normalizeVi(
                  [
                    item.person.saintName,
                    item.person.lastMiddleName,
                    item.person.firstName,
                    item.person.userId,
                    clsName,
                  ].join(' '),
                );
                if (!hay.includes(sq)) return false;
              }
              return true;
            });

            return (
              <div className="space-y-3">
                <div className="relative">
                  <MagnifyingGlass
                    size={16}
                    className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={stagedSearch}
                    onChange={(e) => setStagedSearch(e.target.value)}
                    placeholder="Tìm tên em hoặc mã USR-TN-..."
                    className="p-input pl-10 rounded-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <SearchableSelect
                    mode="single"
                    compact
                    fullWidth
                    zIndex={72}
                    prefixLabel="Lớp:"
                    value={stagedClassFilter}
                    onChange={setStagedClassFilter}
                    sheetTitle="Lọc theo lớp trong phiên"
                    searchPlaceholder="Tìm nhanh tên lớp..."
                    options={[
                      { value: 'ALL', label: `Tất cả (${stagedScans.length})` },
                      ...stagedClassIds.map((cid) => {
                        const cls = classes.find((c) => c.id === cid);
                        const cnt = stagedScans.filter(
                          (s) => (s.person.classId || 'UNASSIGNED') === cid,
                        ).length;
                        return {
                          value: cid,
                          label: cls ? cls.name : 'Chưa xếp lớp',
                          badgeText: `${cnt} em`,
                          avatarText: cls ? cls.short : '?',
                          divClass: cls ? `div-${cls.division}` : undefined,
                        };
                      }),
                    ]}
                  />

                  <SearchableSelect
                    mode="single"
                    compact
                    fullWidth
                    zIndex={72}
                    prefixLabel="Loại:"
                    value={stagedStatusFilter}
                    onChange={(v) => setStagedStatusFilter(v as 'ALL' | 'PRESENT' | 'EXCUSED')}
                    sheetTitle="Lọc theo trạng thái"
                    options={[
                      { value: 'ALL', label: 'Tất cả' },
                      { value: 'PRESENT', label: 'Có mặt' },
                      { value: 'EXCUSED', label: 'Nghỉ có phép' },
                    ]}
                  />
                </div>

                {filteredStaged.length === 0 ? (
                  <div className="py-10 text-center text-xs p-muted">
                    {stagedScans.length === 0
                      ? 'Chưa quét em thiếu nhi nào trong phiên này.'
                      : 'Không có thiếu nhi nào khớp bộ lọc.'}
                  </div>
                ) : (
                  <div className="p-divider rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--p-divider)' }}>
                    {filteredStaged.map((item) => {
                      const clsName =
                        classes.find((c) => c.id === item.person.classId)?.name ||
                        'Chưa xếp lớp';
                      return (
                        <div
                          key={item.person.id}
                          className={`div-${item.person.division} px-3.5 py-2.5 flex items-center justify-between gap-2.5`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-[11px] shrink-0">
                              {getInitials(item.person)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold clamp-1">
                                {getFullName(item.person)}
                              </div>
                              <div className="text-xs p-muted clamp-1">
                                {clsName} · {item.scannedAt}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`st-pill shrink-0 ${
                              item.status === 'EXCUSED' ? 'st-info' : 'st-success'
                            }`}
                          >
                            {item.status === 'EXCUSED' ? 'Có phép' : 'Có mặt'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setStagedScans((prev) =>
                                prev.filter((s) => s.person.id !== item.person.id),
                              );
                              setRecentScans((prev) =>
                                prev.filter((s) => s.person.id !== item.person.id),
                              );
                            }}
                            className="btn-destructive-ghost w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label="Xóa khỏi phiên quét"
                          >
                            <Trash size={16} weight="bold" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </BottomSheet>

      {/* UNSAVED STAGED SCANS CONFIRMATION (LIGHT BOTTOM SHEET) */}
      <BottomSheet
        open={closeConfirmOpen}
        onClose={() => setCloseConfirmOpen(false)}
        zIndex={75}
        title={`Chưa lưu ${stagedScans.length} thiếu nhi vừa quét`}
        subtitle="Lưu điểm danh trước khi đóng máy quét?"
      >
        <div className="space-y-2.5 pb-2">
          <p className="text-sm p-muted leading-relaxed">
            Bạn đang có <strong>{stagedScans.length}</strong> thiếu nhi trong phiên quét chưa được lưu lên hệ thống.
          </p>
          <button
            type="button"
            onClick={() => handleCommitStagedScans(true)}
            className="btn-primary w-full py-3 text-sm font-bold cursor-pointer"
          >
            Lưu điểm danh &amp; Đóng
          </button>
          <button
            type="button"
            onClick={() => {
              setCloseConfirmOpen(false);
              setStagedScans([]);
              onClose();
            }}
            className="btn-destructive-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
            style={{ background: 'rgba(220,38,38,0.08)', color: '#DC2626' }}
          >
            Bỏ danh sách tạm &amp; Đóng
          </button>
          <button
            type="button"
            onClick={() => setCloseConfirmOpen(false)}
            className="btn-secondary w-full py-2.5 text-sm font-semibold cursor-pointer"
          >
            Ở lại quét tiếp
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};
