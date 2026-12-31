import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowCounterClockwise,
  Buildings,
  CaretRight,
  Check,
  CheckCircle,
  EnvelopeSimple,
  Key,
  MagnifyingGlass,
  PaperPlaneTilt,
  Phone,
  Plus,
  ShareNetwork,
  ShieldCheck,
  SlidersHorizontal,
  Table,
  Trash,
  UploadSimple,
  UserCheck,
  UserPlus,
  UsersThree,
  Warning,
} from '@phosphor-icons/react';
import { BackButton } from '../components/BackButton';
import { BottomSheet } from '../components/BottomSheet';
import { BrandLogo } from '../components/BrandLogo';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { SearchableSelect } from '../components/SearchableSelect';
import { DIVISIONS, PERSON_TYPES, STUDENT_DIV_CODES } from '../data/constants';
import { makeInviteDocId } from '../lib/cloudSync';
import type {
  AccessScopeType,
  EditableParishRole,
  MemberStatus,
  ParishClass,
  ParishInvite,
  ParishMember,
  ParishRole,
  ParishTenant,
  PermissionKey,
  Person,
  RolePermissionMatrix,
  StudentDivisionCode,
} from '../types/parish';
import {
  cloneRoleMatrix,
  DEFAULT_ROLE_MATRIX,
  EDITABLE_ROLES,
  formatPhoneLocal,
  normalizePhoneE164,
  PERMISSION_GROUPS,
  ROLE_META,
} from '../utils/permissions';
import { getDisplayWithSaint, getInitials, normalizeVi } from '../utils/formatters';

type AccessTab = 'members' | 'invites' | 'matrix' | 'parishes';

interface AccessControlPageProps {
  parishes: ParishTenant[];
  activeParish: ParishTenant;
  members: ParishMember[];
  invites: ParishInvite[];
  classes: ParishClass[];
  people: Person[];
  currentUid: string;
  isSuperAdmin: boolean;
  canManageMatrix: boolean;
  canManageMembers: boolean;
  onBack: () => void;
  onLongPressBack?: () => void;
  onSaveMember: (member: ParishMember) => Promise<void>;
  onDeleteMember: (memberId: string) => Promise<void>;
  onSaveInvite: (invite: ParishInvite, autoSendEmail?: boolean) => Promise<void>;
  onSendInviteEmail: (invite: ParishInvite) => Promise<void>;
  onShareInvite: (invite: ParishInvite) => void;
  onDeleteInvite: (inviteId: string) => Promise<void>;
  onSaveRoleMatrix: (matrix: RolePermissionMatrix) => Promise<void>;
  onSwitchParish: (parishId: string) => void;
  onCreateParish: (draft: {
    id: string;
    name: string;
    diocese: string;
    code: string;
    logoUrl?: string;
  }) => Promise<void>;
}

function slugifyParishId(name: string): string {
  const base = normalizeVi(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  return base || `gx-${Date.now().toString(36)}`;
}

export const AccessControlPage: React.FC<AccessControlPageProps> = ({
  parishes,
  activeParish,
  members,
  invites,
  classes,
  people,
  currentUid,
  isSuperAdmin,
  canManageMatrix,
  canManageMembers,
  onBack,
  onLongPressBack,
  onSaveMember,
  onDeleteMember,
  onSaveInvite,
  onSendInviteEmail,
  onShareInvite,
  onDeleteInvite,
  onSaveRoleMatrix,
  onSwitchParish,
  onCreateParish,
}) => {
  const [tab, setTab] = useState<AccessTab>('members');
  const [search, setSearch] = useState('');

  // Member edit sheet state
  const [editingMember, setEditingMember] = useState<ParishMember | null>(null);
  const [mRole, setMRole] = useState<ParishRole>('CATECHIST');
  const [mStatus, setMStatus] = useState<MemberStatus>('ACTIVE');
  const [mScopeType, setMScopeType] = useState<AccessScopeType>('CLASSES');
  const [mDivisionIds, setMDivisionIds] = useState<StudentDivisionCode[]>([]);
  const [mClassIds, setMClassIds] = useState<string[]>([]);
  const [mLinkedStaffId, setMLinkedStaffId] = useState('');
  const [confirmDeleteMember, setConfirmDeleteMember] = useState<ParishMember | null>(null);

  // Invite sheet state
  const [inviteSheetOpen, setInviteSheetOpen] = useState(false);
  const [inviteChannel, setInviteChannel] = useState<'email' | 'phone'>('email');
  const [invEmail, setInvEmail] = useState('');
  const [invPhone, setInvPhone] = useState('');
  const [invName, setInvName] = useState('');
  const [invRole, setInvRole] = useState<EditableParishRole>('CATECHIST');
  const [invScope, setInvScope] = useState<AccessScopeType>('CLASSES');
  const [invDivs, setInvDivs] = useState<StudentDivisionCode[]>([]);
  const [invClasses, setInvClasses] = useState<string[]>([]);
  const [invLinkedStaff, setInvLinkedStaff] = useState('');
  const [invNote, setInvNote] = useState('');
  const [invAutoSendEmail, setInvAutoSendEmail] = useState(true);
  const [invSubmitting, setInvSubmitting] = useState(false);
  const [sendingInviteId, setSendingInviteId] = useState<string | null>(null);
  const [invError, setInvError] = useState('');

  // Permission Matrix editor state
  const [matrixDraft, setMatrixDraft] = useState<RolePermissionMatrix>(() =>
    cloneRoleMatrix(activeParish.roleMatrix),
  );
  const [matrixRole, setMatrixRole] = useState<EditableParishRole>('SUPERVISOR');
  const [matrixViewMode, setMatrixViewMode] = useState<'role' | 'table'>('role');
  const [confirmResetMatrix, setConfirmResetMatrix] = useState(false);
  const [savingMatrix, setSavingMatrix] = useState(false);

  // Create Parish sheet state
  const [parishSheetOpen, setParishSheetOpen] = useState(false);
  const [pName, setPName] = useState('');
  const [pDiocese, setPDiocese] = useState('Tổng Giáo Phận TP.HCM');
  const [pCode, setPCode] = useState('');
  const [pLogoUrl, setPLogoUrl] = useState('');

  useEffect(() => {
    setMatrixDraft(cloneRoleMatrix(activeParish.roleMatrix));
  }, [activeParish.id, activeParish.roleMatrix]);

  const matrixDirty = useMemo(
    () => JSON.stringify(matrixDraft) !== JSON.stringify(cloneRoleMatrix(activeParish.roleMatrix)),
    [matrixDraft, activeParish.roleMatrix],
  );

  const staffOptions = useMemo(
    () =>
      people
        .filter((p) => PERSON_TYPES[p.personType].isStaff)
        .map((st) => ({
          value: st.id,
          label: getDisplayWithSaint(st),
          subtitle: `${PERSON_TYPES[st.personType].label} · ${st.userId}`,
          avatarText: getInitials(st),
          divClass: `div-${st.division}`,
          keywords: `${st.userId} ${st.email || ''} ${st.phone || ''}`,
        })),
    [people],
  );

  const divisionOptions = useMemo(
    () =>
      STUDENT_DIV_CODES.map((code) => ({
        value: code,
        label: DIVISIONS[code].shortName,
        subtitle: DIVISIONS[code].desc,
        avatarText: DIVISIONS[code].abbr,
        divClass: `div-${code}`,
      })),
    [],
  );

  const classOptions = useMemo(
    () =>
      classes.map((c) => ({
        value: c.id,
        label: c.name,
        subtitle: DIVISIONS[c.division].shortName,
        avatarText: c.short,
        divClass: `div-${c.division}`,
        group: c.division,
      })),
    [classes],
  );

  const classGroupFilters = useMemo(
    () => [
      { value: 'ALL', label: 'Tất cả 5 ngành' },
      ...STUDENT_DIV_CODES.map((code) => ({ value: code, label: DIVISIONS[code].shortName })),
    ],
    [],
  );

  const pendingMembers = useMemo(
    () => members.filter((m) => m.status === 'PENDING'),
    [members],
  );

  const filteredMembers = useMemo(() => {
    const q = normalizeVi(search);
    return members
      .filter((m) => m.status !== 'PENDING')
      .filter((m) => {
        if (!q) return true;
        return normalizeVi(
          [m.saintName, m.displayName, m.email, m.phone, ROLE_META[m.role].label].join(' '),
        ).includes(q);
      })
      .sort((a, b) => {
        const order: Record<ParishRole, number> = {
          SUPER_ADMIN: 0,
          ADMIN: 1,
          SUPERVISOR: 2,
          DIVISION_LEAD: 3,
          CATECHIST: 4,
        };
        return order[a.role] - order[b.role];
      });
  }, [members, search]);

  const describeScope = (
    scopeType: AccessScopeType,
    divisionIds: StudentDivisionCode[],
    classIds: string[],
  ): string => {
    if (scopeType === 'ALL') return 'Toàn Xứ Đoàn';
    if (scopeType === 'DIVISIONS') {
      if (divisionIds.length === 0) return 'Chưa chọn ngành';
      return `Ngành: ${divisionIds.map((d) => DIVISIONS[d]?.shortName || d).join(', ')}`;
    }
    if (classIds.length === 0) return 'Chưa gán lớp';
    const names = classIds
      .map((id) => classes.find((c) => c.id === id)?.name)
      .filter(Boolean) as string[];
    if (names.length <= 2) return `Lớp: ${names.join(', ')}`;
    return `${names.length} lớp (${names.slice(0, 2).join(', ')}...)`;
  };

  const openEditMember = (m: ParishMember, presetActive = false) => {
    setEditingMember(m);
    setMRole(m.role);
    setMStatus(presetActive ? 'ACTIVE' : m.status);
    setMScopeType(m.role === 'SUPER_ADMIN' || m.role === 'ADMIN' ? 'ALL' : m.scopeType);
    setMDivisionIds(m.divisionIds || []);
    setMClassIds(m.classIds || []);
    setMLinkedStaffId(m.linkedStaffId || '');
  };

  const handleRoleChangeInEdit = (nextRole: ParishRole) => {
    setMRole(nextRole);
    setMScopeType(ROLE_META[nextRole].defaultScope);
  };

  const handleSaveMemberEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    const resolvedScope: AccessScopeType =
      mRole === 'SUPER_ADMIN' || mRole === 'ADMIN' ? 'ALL' : mScopeType;
    await onSaveMember({
      ...editingMember,
      role: mRole,
      status: mStatus,
      scopeType: resolvedScope,
      divisionIds: resolvedScope === 'DIVISIONS' ? mDivisionIds : [],
      classIds: resolvedScope === 'CLASSES' ? mClassIds : [],
      linkedStaffId: mLinkedStaffId,
    });
    setEditingMember(null);
  };

  const openNewInvite = () => {
    setInviteChannel('email');
    setInvEmail('');
    setInvPhone('');
    setInvName('');
    setInvRole('CATECHIST');
    setInvScope('CLASSES');
    setInvDivs([]);
    setInvClasses([]);
    setInvLinkedStaff('');
    setInvNote('');
    setInvAutoSendEmail(true);
    setInvError('');
    setInviteSheetOpen(true);
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInvError('');
    const emailNorm = inviteChannel === 'email' ? invEmail.trim().toLowerCase() : '';
    const phoneE164 = inviteChannel === 'phone' ? normalizePhoneE164(invPhone) : '';

    if (inviteChannel === 'email' && !emailNorm.includes('@')) {
      setInvError('Vui lòng nhập địa chỉ email Google hợp lệ.');
      return;
    }
    if (inviteChannel === 'phone' && !phoneE164) {
      setInvError('Vui lòng nhập số điện thoại Việt Nam hợp lệ (VD: 0901234567).');
      return;
    }

    const resolvedScope: AccessScopeType = invRole === 'ADMIN' ? 'ALL' : invScope;
    const invite: ParishInvite = {
      id: makeInviteDocId(activeParish.id, emailNorm, phoneE164),
      parishId: activeParish.id,
      email: emailNorm,
      phone: phoneE164,
      displayName: invName.trim(),
      role: invRole,
      scopeType: resolvedScope,
      divisionIds: resolvedScope === 'DIVISIONS' ? invDivs : [],
      classIds: resolvedScope === 'CLASSES' ? invClasses : [],
      linkedStaffId: invLinkedStaff,
      createdByUid: currentUid,
      note: invNote.trim(),
    };
    setInvSubmitting(true);
    try {
      await onSaveInvite(invite, inviteChannel === 'email' && invAutoSendEmail);
      setInviteSheetOpen(false);
    } finally {
      setInvSubmitting(false);
    }
  };

  const handleTriggerResendEmail = async (invite: ParishInvite) => {
    if (sendingInviteId) return;
    setSendingInviteId(invite.id);
    try {
      await onSendInviteEmail(invite);
    } finally {
      setSendingInviteId(null);
    }
  };

  const toggleMatrixPerm = (role: EditableParishRole, key: PermissionKey) => {
    if (!canManageMatrix) return;
    setMatrixDraft((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [key]: !prev[role][key],
      },
    }));
  };

  const handleCommitMatrix = async () => {
    setSavingMatrix(true);
    try {
      await onSaveRoleMatrix(matrixDraft);
    } finally {
      setSavingMatrix(false);
    }
  };

  const handleParishLogoFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setPLogoUrl(dataUrl.slice(0, 140000));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const webp = canvas.toDataURL('image/webp', 0.86);
        const compressed =
          webp.startsWith('data:image/webp') && webp.length < 140000
            ? webp
            : canvas.toDataURL('image/jpeg', 0.85);
        setPLogoUrl(compressed.slice(0, 140000));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleCreateParishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const slug = slugifyParishId(pName);
    await onCreateParish({
      id: slug,
      name: pName.trim(),
      diocese: pDiocese.trim() || 'Tổng Giáo Phận TP.HCM',
      code: pCode.trim().toUpperCase() || slug.slice(0, 6).toUpperCase(),
      logoUrl: pLogoUrl || undefined,
    });
    setParishSheetOpen(false);
    setPName('');
    setPCode('');
    setPLogoUrl('');
  };

  const availableTabs: Array<{ id: AccessTab; label: string; badge?: number }> = [
    { id: 'members', label: 'Thành viên', badge: pendingMembers.length || undefined },
    { id: 'invites', label: 'Lời mời', badge: invites.length || undefined },
    ...(canManageMatrix ? [{ id: 'matrix' as const, label: 'Ma trận quyền' }] : []),
    ...(isSuperAdmin ? [{ id: 'parishes' as const, label: 'Giáo xứ' }] : []),
  ];

  const handleHeaderPrimary = () => {
    if (tab === 'parishes' && isSuperAdmin) {
      setParishSheetOpen(true);
    } else if (canManageMembers) {
      openNewInvite();
    }
  };

  const assignableRoles: EditableParishRole[] = isSuperAdmin
    ? EDITABLE_ROLES
    : ['SUPERVISOR', 'DIVISION_LEAD', 'CATECHIST'];

  return (
    <div className="page-enter flex-1 flex flex-col pb-24">
      <header
        className="sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'var(--p-surface)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-1 min-w-0 flex-1">
          <BackButton onBack={onBack} onLongPress={onLongPressBack} />
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold tracking-tight clamp-1">Phân quyền &amp; Vai trò</h1>
          </div>
        </div>
        {(canManageMembers || (tab === 'parishes' && isSuperAdmin)) && (
          <button
            type="button"
            onClick={handleHeaderPrimary}
            className="header-btn-primary w-9 h-9 flex items-center justify-center shrink-0 cursor-pointer"
            title={tab === 'parishes' ? 'Thêm Giáo xứ mới' : 'Mời thành viên theo Email / SĐT'}
            aria-label={tab === 'parishes' ? 'Thêm Giáo xứ' : 'Mời thành viên'}
          >
            <Plus size={20} weight="bold" />
          </button>
        )}
      </header>

      <div className="px-4 pt-4 space-y-4">
        {/* Active Parish Context Banner */}
        <section className="p-surface rounded-[20px] px-4 py-3 p-shadow flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
            >
              <ShieldCheck size={20} weight="fill" />
            </div>
            <div className="min-w-0">
              <div className="text-[14.5px] font-bold clamp-1">{activeParish.name}</div>
              <div className="text-xs p-muted clamp-1">
                {activeParish.diocese} · Mã {activeParish.code}
              </div>
            </div>
          </div>
          {isSuperAdmin && <span className="st-pill st-purple shrink-0">SuperAdmin</span>}
        </section>

        {/* Segmented Tab Strip */}
        <div
          className="grid p-1 rounded-full p-subtle gap-1"
          style={{ gridTemplateColumns: `repeat(${availableTabs.length}, minmax(0, 1fr))` }}
        >
          {availableTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-2 px-2 rounded-full text-xs font-semibold transition cursor-pointer inline-flex items-center justify-center gap-1 min-w-0 ${
                tab === t.id ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              <span className="clamp-1">{t.label}</span>
              {t.badge ? (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold st-warning shrink-0">
                  {t.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {/* TAB 1: MEMBERS & PENDING APPROVALS */}
        {tab === 'members' && (
          <div className="space-y-4">
            {pendingMembers.length > 0 && (
              <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider p-muted">
                    Đang chờ phê duyệt
                  </h2>
                  <span className="st-pill st-warning">{pendingMembers.length} yêu cầu</span>
                </div>
                <div className="p-divider">
                  {pendingMembers.map((m) => (
                    <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold clamp-1">
                          {[m.saintName, m.displayName].filter(Boolean).join(' ')}
                        </div>
                        <div className="text-xs p-muted clamp-1">
                          {m.email || formatPhoneLocal(m.phone)}
                        </div>
                        {m.requestNote && (
                          <div className="text-xs mt-1 px-2.5 py-1 rounded-xl p-subtle clamp-2">
                            “{m.requestNote}”
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditMember(m, true)}
                        className="btn-primary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <UserCheck size={14} weight="bold" /> Duyệt
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <div className="relative">
              <MagnifyingGlass
                size={17}
                className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên, email, SĐT hoặc vai trò..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full p-surface p-shadow text-base outline-none"
                style={{ color: 'var(--p-fg)' }}
              />
            </div>

            <section className="p-surface rounded-[22px] overflow-hidden p-shadow">
              <div
                className="px-4 py-2.5 flex items-center justify-between text-xs font-bold"
                style={{ background: 'var(--p-subtle)' }}
              >
                <span>Thành viên đã cấp quyền</span>
                <span className="tabular-nums">{filteredMembers.length} tài khoản</span>
              </div>
              <div className="p-divider">
                {filteredMembers.length === 0 ? (
                  <div className="py-10 px-4 text-center text-sm p-muted space-y-2">
                    <UsersThree size={28} className="mx-auto opacity-50" />
                    <div>Chưa có tài khoản nào phù hợp.</div>
                  </div>
                ) : (
                  filteredMembers.map((m) => {
                    const meta = ROLE_META[m.role];
                    const isSelf = m.uid === currentUid;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => openEditMember(m)}
                        className="list-row w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[15px] font-semibold clamp-1">
                              {[m.saintName, m.displayName].filter(Boolean).join(' ')}
                            </span>
                            {isSelf && <span className="st-pill st-info shrink-0">Bạn</span>}
                          </div>
                          <div className="text-xs p-muted clamp-1">
                            {m.email || formatPhoneLocal(m.phone) || 'Tài khoản'}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className={`st-pill ${meta.pillClass}`}>{meta.shortLabel}</span>
                            {m.status === 'SUSPENDED' && (
                              <span className="st-pill st-error">Tạm khóa</span>
                            )}
                            <span className="text-xs p-muted clamp-1">
                              {describeScope(m.scopeType, m.divisionIds, m.classIds)}
                            </span>
                          </div>
                        </div>
                        <CaretRight size={16} className="p-muted shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: PRE-AUTHORIZED INVITES (EMAIL & PHONE) */}
        {tab === 'invites' && (
          <div className="space-y-3">
            <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[15px] font-bold">Mời trước theo Email hoặc SĐT</div>
                  <div className="text-xs p-muted mt-0.5">
                    Khi Cha, Sơ hoặc Huynh Trưởng đăng nhập Google / OTP bằng đúng Email hoặc SĐT này, hệ thống tự kích hoạt đúng vai trò và lớp phụ trách.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={openNewInvite}
                className="btn-primary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserPlus size={17} weight="bold" /> Tạo lời mời mới
              </button>
            </section>

            <section className="p-surface rounded-[22px] overflow-hidden p-shadow">
              <div
                className="px-4 py-2.5 flex items-center justify-between text-xs font-bold"
                style={{ background: 'var(--p-subtle)' }}
              >
                <span>Danh sách đã mời trước</span>
                <span className="tabular-nums">{invites.length} lời mời</span>
              </div>
              <div className="p-divider">
                {invites.length === 0 ? (
                  <div className="py-10 px-4 text-center text-sm p-muted">
                    Chưa có lời mời nào. Bấm <strong>Tạo lời mời mới</strong> để cấp sẵn quyền cho Ban Giáo Lý.
                  </div>
                ) : (
                  invites.map((inv) => {
                    const meta = ROLE_META[inv.role];
                    const isSending = sendingInviteId === inv.id;
                    const sentTimeLabel = inv.emailSentAt
                      ? new Date(inv.emailSentAt).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '';
                    return (
                      <div key={inv.id} className="px-4 py-3 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 text-[15px] font-semibold">
                              {inv.email ? (
                                <EnvelopeSimple size={15} className="p-muted shrink-0" />
                              ) : (
                                <Phone size={15} className="p-muted shrink-0" />
                              )}
                              <span className="clamp-1">
                                {inv.displayName || inv.email || formatPhoneLocal(inv.phone)}
                              </span>
                            </div>
                            <div className="text-xs p-muted font-mono clamp-1">
                              {inv.email || formatPhoneLocal(inv.phone)}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <span className={`st-pill ${meta.pillClass}`}>{meta.shortLabel}</span>
                              {inv.email && inv.emailSentAt && (
                                <span className="st-pill st-success inline-flex items-center gap-1">
                                  <CheckCircle size={11} weight="bold" /> Đã gửi · {sentTimeLabel}
                                </span>
                              )}
                              <span className="text-xs p-muted clamp-1">
                                {describeScope(inv.scopeType, inv.divisionIds, inv.classIds)}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteInvite(inv.id)}
                            className="btn-destructive-ghost w-9 h-9 flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label="Xóa lời mời"
                          >
                            <Trash size={17} />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          {inv.email && (
                            <button
                              type="button"
                              disabled={isSending}
                              onClick={() => handleTriggerResendEmail(inv)}
                              className="btn-secondary flex-1 py-1.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <PaperPlaneTilt size={14} weight="bold" />
                              <span>
                                {isSending
                                  ? 'Đang gửi mail...'
                                  : inv.emailSentAt
                                    ? 'Gửi lại mail'
                                    : 'Gửi email mời'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onShareInvite(inv)}
                            className="btn-ghost flex-1 py-1.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            style={{ border: '1px solid var(--p-divider)' }}
                          >
                            <ShareNetwork size={14} weight="bold" />
                            <span>Chia sẻ / Zalo</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: SUPERADMIN PERMISSION MATRIX */}
        {tab === 'matrix' && canManageMatrix && (
          <div className="space-y-4">
            <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[15px] font-bold flex items-center gap-1.5">
                    <Key size={17} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                    <span>Ma trận Phân quyền (Permission Matrix)</span>
                  </div>
                  <div className="text-xs p-muted mt-0.5">
                    SuperAdmin luôn giữ toàn quyền. Tùy chỉnh bật/tắt từng quyền cho 4 vai trò bên dưới.
                  </div>
                </div>
              </div>

              {/* View Mode Switcher: Mobile Single-Role vs Compact Compare Table */}
              <div className="grid grid-cols-2 p-1 rounded-full p-subtle gap-1">
                <button
                  type="button"
                  onClick={() => setMatrixViewMode('role')}
                  className={`py-1.5 px-2.5 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    matrixViewMode === 'role' ? 'p-surface p-shadow' : 'p-muted'
                  }`}
                >
                  <SlidersHorizontal size={14} weight="bold" /> Từng vai trò
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixViewMode('table')}
                  className={`py-1.5 px-2.5 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    matrixViewMode === 'table' ? 'p-surface p-shadow' : 'p-muted'
                  }`}
                >
                  <Table size={14} weight="bold" /> Bảng đối chiếu
                </button>
              </div>
            </section>

            {matrixViewMode === 'role' ? (
              <>
                {/* Role Selector */}
                <div className="grid grid-cols-4 gap-1.5">
                  {EDITABLE_ROLES.map((r) => {
                    const active = matrixRole === r;
                    const enabledCount = Object.values(matrixDraft[r]).filter(Boolean).length;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setMatrixRole(r)}
                        className={`rounded-2xl px-2 py-2.5 text-center transition cursor-pointer ${
                          active ? 'p-surface p-shadow' : 'p-subtle p-muted'
                        }`}
                        style={
                          active ? { boxShadow: '0 0 0 1.5px var(--p-brand)' } : undefined
                        }
                      >
                        <div className="text-xs font-bold clamp-1">{ROLE_META[r].shortLabel}</div>
                        <div className="text-[11px] p-muted tabular-nums mt-0.5">{enabledCount}/18</div>
                      </button>
                    );
                  })}
                </div>

                <div className="px-1 text-xs p-muted">
                  <strong>{ROLE_META[matrixRole].label}:</strong> {ROLE_META[matrixRole].desc}
                </div>

                {/* Permission Toggle Groups */}
                {PERMISSION_GROUPS.map((group) => (
                  <section key={group.id} className="p-surface rounded-[22px] overflow-hidden p-shadow">
                    <div
                      className="px-4 py-2 text-xs font-bold uppercase tracking-wider p-muted"
                      style={{ background: 'var(--p-subtle)' }}
                    >
                      {group.title}
                    </div>
                    <div className="p-divider">
                      {group.items.map((item) => {
                        const checked = Boolean(matrixDraft[matrixRole][item.key]);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => toggleMatrixPerm(matrixRole, item.key)}
                            className="list-row w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-[14.5px] font-semibold flex items-center gap-1.5">
                                <span className="clamp-1">{item.label}</span>
                                {item.sensitive && (
                                  <Warning
                                    size={13}
                                    weight="fill"
                                    style={{ color: '#D97706' }}
                                    className="shrink-0"
                                  />
                                )}
                              </div>
                              <div className="text-xs p-muted clamp-2 mt-0.5">{item.hint}</div>
                            </div>
                            <span
                              className="w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0"
                              style={{
                                background: checked ? 'var(--p-brand)' : 'var(--p-subtle)',
                                justifyContent: checked ? 'flex-end' : 'flex-start',
                              }}
                            >
                              <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </>
            ) : (
              /* Compact Side-by-Side Comparison Matrix Table */
              <section className="p-surface rounded-[22px] overflow-hidden p-shadow">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse min-w-[460px]">
                    <thead>
                      <tr style={{ background: 'var(--p-subtle)' }}>
                        <th className="text-left px-3 py-2.5 font-bold sticky left-0 z-10" style={{ background: 'var(--p-subtle)' }}>
                          Quyền hạn
                        </th>
                        {EDITABLE_ROLES.map((r) => (
                          <th key={r} className="text-center px-2 py-2.5 font-bold whitespace-nowrap">
                            {ROLE_META[r].shortLabel}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {PERMISSION_GROUPS.map((group) => (
                        <React.Fragment key={group.id}>
                          <tr>
                            <td
                              colSpan={5}
                              className="px-3 py-1.5 font-bold uppercase tracking-wider text-[11px] p-muted"
                              style={{ background: 'var(--p-subtle)', borderTop: '1px solid var(--p-divider)' }}
                            >
                              {group.title}
                            </td>
                          </tr>
                          {group.items.map((item) => (
                            <tr key={item.key} style={{ borderTop: '1px solid var(--p-divider)' }}>
                              <td
                                className="px-3 py-2.5 font-medium sticky left-0 p-surface"
                                style={{ maxWidth: 180 }}
                              >
                                <div className="clamp-2">{item.label}</div>
                              </td>
                              {EDITABLE_ROLES.map((r) => {
                                const on = Boolean(matrixDraft[r][item.key]);
                                return (
                                  <td key={r} className="text-center px-2 py-2">
                                    <button
                                      type="button"
                                      onClick={() => toggleMatrixPerm(r, item.key)}
                                      className="w-7 h-7 rounded-full inline-flex items-center justify-center transition cursor-pointer"
                                      style={
                                        on
                                          ? { background: 'var(--p-brand)', color: 'var(--p-on-brand)' }
                                          : { background: 'var(--p-subtle)', color: 'var(--p-muted)' }
                                      }
                                      aria-label={`${ROLE_META[r].shortLabel} - ${item.label}`}
                                    >
                                      {on ? <Check size={14} weight="bold" /> : <span className="text-[11px]">—</span>}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Save / Reset Actions */}
            <div className="p-surface rounded-[22px] p-3.5 p-shadow flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetMatrix(true)}
                className="btn-secondary px-3.5 py-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <ArrowCounterClockwise size={15} weight="bold" /> Mặc định
              </button>
              <button
                type="button"
                disabled={!matrixDirty || savingMatrix}
                onClick={handleCommitMatrix}
                className={`btn-primary flex-1 py-3 text-[15px] font-semibold cursor-pointer ${
                  !matrixDirty ? 'opacity-45 pointer-events-none' : ''
                }`}
              >
                {savingMatrix
                  ? 'Đang lưu ma trận...'
                  : matrixDirty
                    ? 'Lưu Ma trận quyền'
                    : 'Đã đồng bộ Ma trận quyền'}
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: MULTI-PARISH TENANTS (FOR EXPANDING TO OTHER CHURCHES) */}
        {tab === 'parishes' && isSuperAdmin && (
          <div className="space-y-3">
            <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
              <div>
                <div className="text-[15px] font-bold flex items-center gap-1.5">
                  <Buildings size={18} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                  <span>Hệ thống Đa Giáo xứ (Multi-Parish)</span>
                </div>
                <p className="text-xs p-muted mt-1 leading-relaxed">
                  Mỗi Giáo xứ có kho dữ liệu lớp học, hồ sơ thiếu nhi, lịch học, điểm danh và ma trận phân quyền tách biệt hoàn toàn — sẵn sàng nhân rộng cho nhiều nhà thờ khác.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setParishSheetOpen(true)}
                className="btn-primary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={16} weight="bold" /> Khởi tạo Giáo xứ mới
              </button>
            </section>

            <section className="p-surface rounded-[22px] overflow-hidden p-shadow">
              <div
                className="px-4 py-2.5 flex items-center justify-between text-xs font-bold"
                style={{ background: 'var(--p-subtle)' }}
              >
                <span>Danh sách Giáo xứ</span>
                <span className="tabular-nums">{parishes.length} Giáo xứ</span>
              </div>
              <div className="p-divider">
                {parishes.map((p) => {
                  const isCurrent = p.id === activeParish.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => !isCurrent && onSwitchParish(p.id)}
                      className="list-row w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold clamp-1">{p.name}</div>
                        <div className="text-xs p-muted clamp-1">
                          {p.diocese} · ID: <span className="font-mono">{p.id}</span>
                        </div>
                      </div>
                      {isCurrent ? (
                        <span className="st-pill st-success shrink-0">Đang chọn</span>
                      ) : (
                        <span className="btn-secondary px-3 py-1 text-xs font-semibold shrink-0">
                          Chuyển sang
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* EDIT MEMBER ROLE & SCOPE SHEET */}
      <BottomSheet
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title={
          editingMember
            ? editingMember.status === 'PENDING'
              ? 'Phê duyệt & Cấp quyền'
              : 'Chỉnh sửa phân quyền'
            : ''
        }
        subtitle={editingMember?.email || formatPhoneLocal(editingMember?.phone)}
        footer={
          editingMember && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  form="member-edit-form"
                  className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer"
                >
                  Lưu phân quyền
                </button>
              </div>
              {editingMember.role !== 'SUPER_ADMIN' && editingMember.uid !== currentUid && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteMember(editingMember)}
                  className="btn-destructive-ghost w-full py-2 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash size={15} /> Gỡ tài khoản khỏi Giáo xứ
                </button>
              )}
            </div>
          )
        }
      >
        {editingMember && (
          <form id="member-edit-form" onSubmit={handleSaveMemberEdit} className="space-y-4 text-sm pb-2">
            <div>
              <label className="block p-muted mb-1.5">Vai trò</label>
              {editingMember.role === 'SUPER_ADMIN' ? (
                <div className="p-input opacity-75">SuperAdmin · Toàn hệ thống (mặc định)</div>
              ) : (
                <select
                  value={mRole}
                  onChange={(e) => handleRoleChangeInEdit(e.target.value as ParishRole)}
                  className="p-input"
                >
                  {assignableRoles.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].label}
                    </option>
                  ))}
                </select>
              )}
              <p className="text-xs p-muted mt-1">{ROLE_META[mRole].desc}</p>
            </div>

            {editingMember.role !== 'SUPER_ADMIN' && (
              <div>
                <label className="block p-muted mb-1.5">Trạng thái tài khoản</label>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full p-subtle">
                  {(
                    [
                      { v: 'ACTIVE', label: 'Hoạt động' },
                      { v: 'PENDING', label: 'Chờ duyệt' },
                      { v: 'SUSPENDED', label: 'Tạm khóa' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.v}
                      type="button"
                      onClick={() => setMStatus(st.v)}
                      className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                        mStatus === st.v ? 'p-surface p-shadow' : 'p-muted'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mRole !== 'SUPER_ADMIN' && mRole !== 'ADMIN' && (
              <div>
                <label className="block p-muted mb-1.5">Phạm vi dữ liệu được truy cập</label>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full p-subtle">
                  {(
                    [
                      { v: 'ALL', label: 'Toàn đoàn' },
                      { v: 'DIVISIONS', label: 'Theo Ngành' },
                      { v: 'CLASSES', label: 'Theo Lớp' },
                    ] as const
                  ).map((sc) => (
                    <button
                      key={sc.v}
                      type="button"
                      onClick={() => setMScopeType(sc.v)}
                      className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                        mScopeType === sc.v ? 'p-surface p-shadow' : 'p-muted'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mRole !== 'SUPER_ADMIN' && mRole !== 'ADMIN' && mScopeType === 'DIVISIONS' && (
              <div>
                <label className="block p-muted mb-1.5">Chọn Ngành phụ trách</label>
                <SearchableSelect
                  mode="multi"
                  values={mDivisionIds}
                  onChange={(vals) => setMDivisionIds(vals as StudentDivisionCode[])}
                  options={divisionOptions}
                  sheetTitle="Chọn Ngành phụ trách"
                  placeholder="Chọn 1 hoặc nhiều Ngành..."
                />
              </div>
            )}

            {mRole !== 'SUPER_ADMIN' && mRole !== 'ADMIN' && mScopeType === 'CLASSES' && (
              <div>
                <label className="block p-muted mb-1.5">Chọn Lớp được phép truy cập</label>
                <SearchableSelect
                  mode="multi"
                  values={mClassIds}
                  onChange={setMClassIds}
                  options={classOptions}
                  groupFilters={classGroupFilters}
                  sheetTitle="Chọn Lớp phụ trách"
                  placeholder="Chọn các lớp GLV phụ trách..."
                />
              </div>
            )}

            {staffOptions.length > 0 && (
              <div>
                <label className="block p-muted mb-1.5">Liên kết hồ sơ Ban Giáo Lý (tùy chọn)</label>
                <SearchableSelect
                  mode="single"
                  value={mLinkedStaffId}
                  onChange={setMLinkedStaffId}
                  options={staffOptions}
                  allowClear
                  clearLabel="Tự động tạo / khớp theo Email"
                  sheetTitle="Chọn hồ sơ Ban Giáo Lý"
                  placeholder="Tự động tạo/khớp hồ sơ nếu để trống..."
                />
              </div>
            )}
          </form>
        )}
      </BottomSheet>

      {/* INVITE BY EMAIL OR PHONE SHEET */}
      <BottomSheet
        open={inviteSheetOpen}
        onClose={() => !invSubmitting && setInviteSheetOpen(false)}
        title="Mời thành viên mới"
        subtitle={`Phân quyền sẵn cho ${activeParish.name}`}
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={invSubmitting}
              onClick={() => setInviteSheetOpen(false)}
              className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="invite-member-form"
              disabled={invSubmitting}
              className="btn-primary w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {inviteChannel === 'email' && invAutoSendEmail && (
                <PaperPlaneTilt size={16} weight="bold" />
              )}
              <span>
                {invSubmitting
                  ? 'Đang xử lý...'
                  : inviteChannel === 'email' && invAutoSendEmail
                    ? 'Lưu & Gửi mail'
                    : 'Lưu lời mời'}
              </span>
            </button>
          </div>
        }
      >
        <form id="invite-member-form" onSubmit={handleCreateInvite} className="space-y-3.5 text-sm pb-2">
          <div>
            <label className="block p-muted mb-1">Email Google *</label>
            <input
              type="email"
              required
              value={invEmail}
              onChange={(e) => setInvEmail(e.target.value)}
              placeholder="huynhtruong@gmail.com"
              className="p-input"
            />
          </div>

          <div>
            <label className="block p-muted mb-1">Tên gợi nhớ (tùy chọn)</label>
            <input
              value={invName}
              onChange={(e) => setInvName(e.target.value)}
              placeholder="VD: Sơ Anna / GLV Giuse Minh"
              className="p-input"
            />
          </div>

          <div>
            <label className="block p-muted mb-1">Vai trò cấp sẵn</label>
            <select
              value={invRole}
              onChange={(e) => {
                const next = e.target.value as EditableParishRole;
                setInvRole(next);
                setInvScope(ROLE_META[next].defaultScope);
              }}
              className="p-input"
            >
              {assignableRoles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>
          </div>

          {invRole !== 'ADMIN' && (
            <div>
              <label className="block p-muted mb-1">Phạm vi dữ liệu</label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full p-subtle">
                {(
                  [
                    { v: 'ALL', label: 'Toàn đoàn' },
                    { v: 'DIVISIONS', label: 'Theo Ngành' },
                    { v: 'CLASSES', label: 'Theo Lớp' },
                  ] as const
                ).map((sc) => (
                  <button
                    key={sc.v}
                    type="button"
                    onClick={() => setInvScope(sc.v)}
                    className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                      invScope === sc.v ? 'p-surface p-shadow' : 'p-muted'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {invRole !== 'ADMIN' && invScope === 'DIVISIONS' && (
            <div>
              <label className="block p-muted mb-1">Ngành phụ trách</label>
              <SearchableSelect
                mode="multi"
                values={invDivs}
                onChange={(vals) => setInvDivs(vals as StudentDivisionCode[])}
                options={divisionOptions}
                sheetTitle="Chọn Ngành phụ trách"
                placeholder="Chọn ngành..."
              />
            </div>
          )}

          {invRole !== 'ADMIN' && invScope === 'CLASSES' && (
            <div>
              <label className="block p-muted mb-1">Lớp phụ trách</label>
              <SearchableSelect
                mode="multi"
                values={invClasses}
                onChange={setInvClasses}
                options={classOptions}
                groupFilters={classGroupFilters}
                sheetTitle="Chọn Lớp phụ trách"
                placeholder="Chọn lớp GLV được phép xem..."
              />
            </div>
          )}

          {staffOptions.length > 0 && (
            <div>
              <label className="block p-muted mb-1">Liên kết hồ sơ Ban Giáo Lý (tùy chọn)</label>
              <SearchableSelect
                mode="single"
                value={invLinkedStaff}
                onChange={setInvLinkedStaff}
                options={staffOptions}
                allowClear
                clearLabel="Không liên kết"
                sheetTitle="Chọn hồ sơ Ban Giáo Lý"
                placeholder="Chọn hồ sơ tương ứng..."
              />
            </div>
          )}

          <div>
            <label className="block p-muted mb-1">Lời nhắn đính kèm (tùy chọn)</label>
            <input
              value={invNote}
              onChange={(e) => setInvNote(e.target.value)}
              placeholder="VD: Mời anh/chị vào điểm danh lớp Chúa Nhật này..."
              className="p-input"
            />
          </div>

          {inviteChannel === 'email' && (
            <button
              type="button"
              onClick={() => setInvAutoSendEmail((v) => !v)}
              className="w-full p-3 rounded-2xl p-subtle flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold">Tự động gửi email mời kèm link truy cập</div>
                <div className="text-xs p-muted mt-0.5">
                  Người nhận bấm link trong email để đăng nhập Google và nhận quyền ngay.
                </div>
              </div>
              <span
                className="w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0"
                style={{
                  backgroundColor: invAutoSendEmail ? 'var(--p-brand)' : 'var(--p-border)',
                  justifyContent: invAutoSendEmail ? 'flex-end' : 'flex-start',
                }}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
              </span>
            </button>
          )}

          {invError && (
            <div className="rounded-2xl p-3 text-xs font-medium st-error">{invError}</div>
          )}
        </form>
      </BottomSheet>

      {/* CREATE NEW PARISH TENANT SHEET */}
      <BottomSheet
        open={parishSheetOpen}
        onClose={() => setParishSheetOpen(false)}
        title="Khởi tạo Giáo xứ mới"
        subtitle="Mỗi Giáo xứ có kho dữ liệu & phân quyền độc lập"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setParishSheetOpen(false)}
              className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="create-parish-form"
              className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer"
            >
              Tạo Giáo xứ
            </button>
          </div>
        }
      >
        <form id="create-parish-form" onSubmit={handleCreateParishSubmit} className="space-y-3.5 text-sm pb-2">
          <div className="rounded-[18px] p-3.5 flex items-center gap-3.5" style={{ border: '1px solid var(--p-border)' }}>
            <BrandLogo
              size={60}
              src={pLogoUrl || undefined}
              alt="Logo Giáo xứ"
              className="shadow-sm ring-2 ring-black/5 dark:ring-white/10"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="font-semibold text-[14px]">Logo Giáo xứ (tùy chọn)</div>
              <div className="text-xs p-muted leading-snug">
                Mặc định dùng logo Xứ Đoàn hiện tại nếu không tải ảnh riêng.
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <label className="btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <UploadSimple size={14} weight="bold" />
                  <span>{pLogoUrl ? 'Đổi ảnh khác' : 'Chọn ảnh logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleParishLogoFile(e.target.files?.[0])}
                  />
                </label>
                {pLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setPLogoUrl('')}
                    className="btn-ghost px-2.5 py-1.5 text-xs font-semibold p-muted cursor-pointer"
                  >
                    Dùng logo mặc định
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block p-muted mb-1">Tên Xứ Đoàn / Giáo Xứ *</label>
            <input
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="VD: Đoàn TNTT Giáo Xứ Tân Định"
              className="p-input"
            />
          </div>
          <div>
            <label className="block p-muted mb-1">Giáo phận</label>
            <input
              value={pDiocese}
              onChange={(e) => setPDiocese(e.target.value)}
              placeholder="Tổng Giáo Phận TP.HCM"
              className="p-input"
            />
          </div>
          <div>
            <label className="block p-muted mb-1">Mã định danh ngắn</label>
            <input
              value={pCode}
              onChange={(e) => setPCode(e.target.value)}
              maxLength={12}
              placeholder="VD: TD-01"
              className="p-input font-mono uppercase"
            />
          </div>
          {pName.trim() && (
            <div className="text-xs p-muted">
              Mã kho dữ liệu (Parish ID):{' '}
              <span className="font-mono font-semibold">{slugifyParishId(pName)}</span>
            </div>
          )}
        </form>
      </BottomSheet>

      <ConfirmSheet
        open={Boolean(confirmDeleteMember)}
        onClose={() => setConfirmDeleteMember(null)}
        variant="danger"
        title="Gỡ tài khoản khỏi Giáo xứ?"
        description={`Tài khoản ${confirmDeleteMember?.displayName || ''} sẽ mất quyền truy cập dữ liệu của ${activeParish.name}.`}
        confirmLabel="Xác nhận gỡ"
        onConfirm={async () => {
          if (!confirmDeleteMember) return;
          const id = confirmDeleteMember.id;
          setConfirmDeleteMember(null);
          setEditingMember(null);
          await onDeleteMember(id);
        }}
      />

      <ConfirmSheet
        open={confirmResetMatrix}
        onClose={() => setConfirmResetMatrix(false)}
        variant="danger"
        title="Khôi phục Ma trận quyền mặc định?"
        description="Toàn bộ quyền của 4 vai trò (Quản trị, Giám sát, Ngành trưởng, GLV) sẽ trở về thiết lập chuẩn ban đầu."
        confirmLabel="Khôi phục mặc định"
        onConfirm={() => {
          setMatrixDraft(cloneRoleMatrix(DEFAULT_ROLE_MATRIX));
          setConfirmResetMatrix(false);
        }}
      />
    </div>
  );
};
