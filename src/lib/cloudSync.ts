import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AccessScopeType,
  AttendanceRecord,
  ClassScheduleSession,
  ClassScoreSheet,
  EditableParishRole,
  HolidayEvent,
  HolidayType,
  MemberStatus,
  ParishClass,
  ParishInvite,
  ParishMember,
  ParishRole,
  ParishTenant,
  Person,
  RolePermissionMatrix,
  StudentDivisionCode,
  UserAccountProfile,
} from '../types/parish';
import { migrateLegacyClassNames } from '../data/constants';
import {
  cloneRoleMatrix,
  createDefaultParishTenant,
  DEFAULT_PARISH_ID,
  DEFAULT_ROLE_MATRIX,
  isBootstrapSuperAdminEmail,
  normalizePhoneE164,
} from '../utils/permissions';

export interface CloudWorkspaceSnapshot {
  classes: ParishClass[];
  people: Person[];
  schedules: ClassScheduleSession[];
  holidayTypes: HolidayType[];
  holidays: HolidayEvent[];
  attendance: AttendanceRecord[];
  scores?: ClassScoreSheet[];
}

export function makeInviteDocId(parishId: string, email: string, phone: string): string {
  const normEmail = email.trim().toLowerCase();
  if (normEmail) return `${parishId}__${normEmail}`;
  const e164 = normalizePhoneE164(phone);
  const digits = e164.replace(/[^\d]/g, '');
  return `${parishId}__tel_${digits}`;
}

function parseRoleMatrixJson(raw: unknown): RolePermissionMatrix {
  if (typeof raw === 'string' && raw.trim()) {
    try {
      return cloneRoleMatrix(JSON.parse(raw) as RolePermissionMatrix);
    } catch {
      return cloneRoleMatrix(DEFAULT_ROLE_MATRIX);
    }
  }
  return cloneRoleMatrix(DEFAULT_ROLE_MATRIX);
}

function deserializeMember(docId: string, d: Record<string, unknown>): ParishMember {
  return {
    id: docId,
    parishId: String(d.parishId || DEFAULT_PARISH_ID),
    uid: String(d.uid || ''),
    email: String(d.email || ''),
    phone: String(d.phone || ''),
    displayName: String(d.displayName || 'Thành viên'),
    saintName: String(d.saintName || ''),
    photoURL: String(d.photoURL || ''),
    role: (d.role as ParishRole) || 'CATECHIST',
    status: (d.status as MemberStatus) || 'PENDING',
    scopeType: (d.scopeType as AccessScopeType) || 'CLASSES',
    divisionIds: Array.isArray(d.divisionIds) ? (d.divisionIds.map(String) as StudentDivisionCode[]) : [],
    classIds: Array.isArray(d.classIds) ? d.classIds.map(String) : [],
    linkedStaffId: String(d.linkedStaffId || ''),
    requestNote: String(d.requestNote || ''),
  };
}

function deserializeInvite(docId: string, d: Record<string, unknown>): ParishInvite {
  return {
    id: docId,
    parishId: String(d.parishId || DEFAULT_PARISH_ID),
    email: String(d.email || ''),
    phone: String(d.phone || ''),
    displayName: String(d.displayName || ''),
    role: (d.role as EditableParishRole) || 'CATECHIST',
    scopeType: (d.scopeType as AccessScopeType) || 'CLASSES',
    divisionIds: Array.isArray(d.divisionIds) ? (d.divisionIds.map(String) as StudentDivisionCode[]) : [],
    classIds: Array.isArray(d.classIds) ? d.classIds.map(String) : [],
    linkedStaffId: String(d.linkedStaffId || ''),
    createdByUid: String(d.createdByUid || ''),
    note: String(d.note || ''),
  };
}

export async function ensureUserAccountDoc(user: User): Promise<UserAccountProfile> {
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || user.phoneNumber || 'Huynh Trưởng'),
        email: String(data.email || user.email || ''),
        photoURL: String(data.photoURL || user.photoURL || ''),
        saintName: String(data.saintName || ''),
        roleTitle: String(data.roleTitle || ''),
        phone: String(data.phone || user.phoneNumber || ''),
        linkedStaffId: String(data.linkedStaffId || ''),
        assignedClassIds: Array.isArray(data.assignedClassIds) ? data.assignedClassIds.map(String) : [],
        activeParishId: String(data.activeParishId || DEFAULT_PARISH_ID),
      };
    }
    const initial: UserAccountProfile = {
      uid: user.uid,
      displayName: user.displayName || user.phoneNumber || 'Huynh Trưởng',
      email: user.email || '',
      photoURL: user.photoURL || '',
      saintName: '',
      roleTitle: isBootstrapSuperAdminEmail(user.email) ? 'SuperAdmin · Quản trị hệ thống' : 'Huynh Trưởng / GLV',
      phone: user.phoneNumber || '',
      linkedStaffId: '',
      assignedClassIds: [],
      activeParishId: DEFAULT_PARISH_ID,
    };
    await setDoc(ref, {
      ...initial,
      updatedAt: serverTimestamp(),
    });
    return initial;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function saveUserAccountProfile(profile: UserAccountProfile): Promise<void> {
  const ref = doc(db, 'users', profile.uid);
  try {
    const dedupClasses = Array.from(new Set(profile.assignedClassIds)).slice(0, 50);
    await setDoc(
      ref,
      {
        uid: profile.uid,
        displayName: profile.displayName.slice(0, 120),
        email: (profile.email || '').slice(0, 320),
        photoURL: (profile.photoURL || '').slice(0, 2048),
        saintName: (profile.saintName || '').slice(0, 80),
        roleTitle: (profile.roleTitle || '').slice(0, 160),
        phone: (profile.phone || '').slice(0, 30),
        linkedStaffId: (profile.linkedStaffId || '').slice(0, 64),
        assignedClassIds: dedupClasses,
        activeParishId: (profile.activeParishId || DEFAULT_PARISH_ID).slice(0, 64),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
  }
}

export function subscribeUserAccount(
  uid: string,
  onUpdate: (profile: UserAccountProfile) => void,
): Unsubscribe {
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      onUpdate({
        uid,
        displayName: String(d.displayName || ''),
        email: String(d.email || ''),
        photoURL: String(d.photoURL || ''),
        saintName: String(d.saintName || ''),
        roleTitle: String(d.roleTitle || ''),
        phone: String(d.phone || ''),
        linkedStaffId: String(d.linkedStaffId || ''),
        assignedClassIds: Array.isArray(d.assignedClassIds) ? d.assignedClassIds.map(String) : [],
        activeParishId: String(d.activeParishId || DEFAULT_PARISH_ID),
      });
    },
    (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
  );
}

/* ============================================================
 * MULTI-PARISH TENANTS, PERMISSION MATRIX, MEMBERS & INVITES
 * ============================================================ */

export async function ensureParishTenant(
  parishId: string,
  user: User,
): Promise<ParishTenant> {
  const ref = doc(db, 'parishes', parishId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      return {
        id: parishId,
        name: String(d.name || 'Đoàn TNTT Thuận Phát'),
        diocese: String(d.diocese || 'Tổng Giáo Phận TP.HCM'),
        code: String(d.code || 'TP-01'),
        logoUrl: String(d.logoUrl || ''),
        roleMatrix: parseRoleMatrixJson(d.roleMatrixJson),
        createdByUid: String(d.createdByUid || ''),
      };
    }
    const def = createDefaultParishTenant(parishId);
    if (isBootstrapSuperAdminEmail(user.email)) {
      await setDoc(ref, {
        parishId,
        name: def.name,
        diocese: def.diocese,
        code: def.code,
        roleMatrixJson: JSON.stringify(def.roleMatrix),
        createdByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
    }
    return def;
  } catch {
    return createDefaultParishTenant(parishId);
  }
}

export async function listParishesForUser(isSuperAdmin: boolean, uid: string): Promise<ParishTenant[]> {
  try {
    if (isSuperAdmin) {
      const snap = await getDocs(collection(db, 'parishes'));
      const out = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: d.id,
          name: String(x.name || d.id),
          diocese: String(x.diocese || ''),
          code: String(x.code || ''),
          logoUrl: String(x.logoUrl || ''),
          roleMatrix: parseRoleMatrixJson(x.roleMatrixJson),
          createdByUid: String(x.createdByUid || ''),
        };
      });
      return out.length > 0 ? out : [createDefaultParishTenant()];
    }
    // Regular member: list parishes from own membership records
    const memSnap = await getDocs(query(collection(db, 'parish_members'), where('uid', '==', uid)));
    const parishIds = Array.from(
      new Set(memSnap.docs.map((d) => String(d.data().parishId || DEFAULT_PARISH_ID))),
    );
    if (parishIds.length === 0) return [createDefaultParishTenant()];
    const results: ParishTenant[] = [];
    for (const pid of parishIds) {
      try {
        const pSnap = await getDoc(doc(db, 'parishes', pid));
        if (pSnap.exists()) {
          const x = pSnap.data();
          results.push({
            id: pid,
            name: String(x.name || pid),
            diocese: String(x.diocese || ''),
            code: String(x.code || ''),
            logoUrl: String(x.logoUrl || ''),
            roleMatrix: parseRoleMatrixJson(x.roleMatrixJson),
            createdByUid: String(x.createdByUid || ''),
          });
        }
      } catch {
        // skip inaccessible parish
      }
    }
    return results.length > 0 ? results : [createDefaultParishTenant()];
  } catch {
    return [createDefaultParishTenant()];
  }
}

export async function createParishTenantDoc(
  tenant: Omit<ParishTenant, 'roleMatrix'>,
  uid: string,
): Promise<ParishTenant> {
  const full: ParishTenant = {
    ...tenant,
    roleMatrix: cloneRoleMatrix(DEFAULT_ROLE_MATRIX),
    createdByUid: uid,
  };
  try {
    await setDoc(doc(db, 'parishes', full.id), {
      parishId: full.id.slice(0, 64),
      name: full.name.slice(0, 120),
      diocese: full.diocese.slice(0, 120),
      code: full.code.slice(0, 24),
      ...(full.logoUrl ? { logoUrl: full.logoUrl.slice(0, 150000) } : {}),
      roleMatrixJson: JSON.stringify(full.roleMatrix),
      createdByUid: uid,
      updatedAt: serverTimestamp(),
    });
    return full;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `parishes/${full.id}`);
  }
}

export async function saveParishRoleMatrix(
  parishId: string,
  matrix: RolePermissionMatrix,
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'parishes', parishId),
      {
        parishId,
        roleMatrixJson: JSON.stringify(cloneRoleMatrix(matrix)),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `parishes/${parishId}`);
  }
}

export function subscribeParishTenant(
  parishId: string,
  onUpdate: (tenant: ParishTenant) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'parishes', parishId),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      onUpdate({
        id: parishId,
        name: String(d.name || 'Đoàn TNTT Thuận Phát'),
        diocese: String(d.diocese || 'Tổng Giáo Phận TP.HCM'),
        code: String(d.code || 'TP-01'),
        logoUrl: String(d.logoUrl || ''),
        roleMatrix: parseRoleMatrixJson(d.roleMatrixJson),
        createdByUid: String(d.createdByUid || ''),
      });
    },
    () => {
      // ignore if user is pending and cannot read parish doc yet
    },
  );
}

/**
 * Resolves (or bootstraps/claims) a user's membership in `parish_members/{parishId}__{uid}`:
 * 1. Bootstrap SuperAdmin email -> immediately ACTIVE SUPER_ADMIN.
 * 2. Existing member doc -> returns as-is.
 * 3. Matching invite in `parish_invites` (by email or normalized phone) -> claims invite into ACTIVE member!
 * 4. Otherwise -> creates a PENDING request doc (0 data visibility until approved).
 */
export async function ensureOrClaimParishMember(
  user: User,
  parishId: string,
): Promise<ParishMember> {
  const memberDocId = `${parishId}__${user.uid}`;
  const memRef = doc(db, 'parish_members', memberDocId);
  const emailLower = (user.email || '').trim().toLowerCase();
  const phoneE164 = normalizePhoneE164(user.phoneNumber || '');

  try {
    const existingSnap = await getDoc(memRef);
    if (existingSnap.exists()) {
      const existing = deserializeMember(memberDocId, existingSnap.data() as Record<string, unknown>);
      if (isBootstrapSuperAdminEmail(emailLower) && (existing.role !== 'SUPER_ADMIN' || existing.status !== 'ACTIVE')) {
        const promoted: ParishMember = {
          ...existing,
          role: 'SUPER_ADMIN',
          status: 'ACTIVE',
          scopeType: 'ALL',
        };
        await saveParishMemberDoc(promoted);
        return promoted;
      }
      return existing;
    }

    // 1. Bootstrap SuperAdmin
    if (isBootstrapSuperAdminEmail(emailLower)) {
      const superAdminMember: ParishMember = {
        id: memberDocId,
        parishId,
        uid: user.uid,
        email: emailLower,
        phone: phoneE164,
        displayName: user.displayName || 'SuperAdmin',
        saintName: '',
        photoURL: user.photoURL || '',
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        scopeType: 'ALL',
        divisionIds: [],
        classIds: [],
        linkedStaffId: '',
        requestNote: '',
      };
      await saveParishMemberDoc(superAdminMember);
      return superAdminMember;
    }

    // 2. Check for pre-authorized invite by email or phone
    const candidateInviteIds: string[] = [];
    if (emailLower) candidateInviteIds.push(`${parishId}__${emailLower}`);
    if (phoneE164) candidateInviteIds.push(`${parishId}__tel_${phoneE164.replace(/[^\d]/g, '')}`);

    for (const invId of candidateInviteIds) {
      try {
        const invSnap = await getDoc(doc(db, 'parish_invites', invId));
        if (invSnap.exists()) {
          const inv = deserializeInvite(invId, invSnap.data() as Record<string, unknown>);
          const claimed: ParishMember = {
            id: memberDocId,
            parishId,
            uid: user.uid,
            email: emailLower || inv.email,
            phone: phoneE164 || inv.phone,
            displayName: user.displayName || inv.displayName || phoneE164 || 'Huynh Trưởng',
            saintName: '',
            photoURL: user.photoURL || '',
            role: inv.role,
            status: 'ACTIVE',
            scopeType: inv.scopeType,
            divisionIds: inv.divisionIds,
            classIds: inv.classIds,
            linkedStaffId: inv.linkedStaffId,
            requestNote: '',
          };
          await saveParishMemberDoc(claimed);
          // Consume single-use invite so revoked members cannot re-claim an old invite
          deleteDoc(doc(db, 'parish_invites', invId)).catch(() => {});
          return claimed;
        }
      } catch {
        // invite does not exist or not readable; continue checking
      }
    }

    // 3. No invite -> create PENDING approval request (zero student access until approved)
    const pending: ParishMember = {
      id: memberDocId,
      parishId,
      uid: user.uid,
      email: emailLower,
      phone: phoneE164,
      displayName: user.displayName || phoneE164 || 'Tài khoản mới',
      saintName: '',
      photoURL: user.photoURL || '',
      role: 'CATECHIST',
      status: 'PENDING',
      scopeType: 'CLASSES',
      divisionIds: [],
      classIds: [],
      linkedStaffId: '',
      requestNote: '',
    };
    await saveParishMemberDoc(pending);
    return pending;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `parish_members/${memberDocId}`);
  }
}

export async function saveParishMemberDoc(member: ParishMember): Promise<void> {
  const docId = member.id || `${member.parishId}__${member.uid}`;
  try {
    await setDoc(
      doc(db, 'parish_members', docId),
      {
        parishId: member.parishId.slice(0, 64),
        uid: member.uid.slice(0, 128),
        email: (member.email || '').trim().toLowerCase().slice(0, 320),
        phone: normalizePhoneE164(member.phone) || (member.phone || '').slice(0, 30),
        displayName: (member.displayName || 'Thành viên').slice(0, 120),
        saintName: (member.saintName || '').slice(0, 80),
        photoURL: (member.photoURL || '').slice(0, 2048),
        role: member.role,
        status: member.status,
        scopeType: member.scopeType,
        divisionIds: Array.from(new Set(member.divisionIds || [])).slice(0, 10),
        classIds: Array.from(new Set(member.classIds || [])).slice(0, 50),
        linkedStaffId: (member.linkedStaffId || '').slice(0, 64),
        requestNote: (member.requestNote || '').slice(0, 400),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `parish_members/${docId}`);
  }
}

export async function updateOwnMemberRequest(
  parishId: string,
  uid: string,
  patch: { displayName: string; saintName: string; phone: string; requestNote: string },
): Promise<void> {
  const docId = `${parishId}__${uid}`;
  try {
    await setDoc(
      doc(db, 'parish_members', docId),
      {
        displayName: patch.displayName.slice(0, 120),
        saintName: patch.saintName.slice(0, 80),
        phone: (normalizePhoneE164(patch.phone) || patch.phone || '').slice(0, 30),
        requestNote: patch.requestNote.slice(0, 400),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `parish_members/${docId}`);
  }
}

export async function deleteParishMemberDoc(memberId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'parish_members', memberId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `parish_members/${memberId}`);
  }
}

export function subscribeOwnMembership(
  parishId: string,
  uid: string,
  onUpdate: (member: ParishMember) => void,
): Unsubscribe {
  const docId = `${parishId}__${uid}`;
  return onSnapshot(
    doc(db, 'parish_members', docId),
    (snap) => {
      if (!snap.exists()) return;
      onUpdate(deserializeMember(docId, snap.data() as Record<string, unknown>));
    },
    () => {
      // ignore transient error
    },
  );
}

export function subscribeParishMembers(
  parishId: string,
  onUpdate: (members: ParishMember[]) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'parish_members'), where('parishId', '==', parishId)),
    (snap) => {
      onUpdate(
        snap.docs.map((d) => deserializeMember(d.id, d.data() as Record<string, unknown>)),
      );
    },
    () => {
      // ignore if user does not have permission to list members
    },
  );
}

export async function saveParishInviteDoc(invite: ParishInvite): Promise<void> {
  const docId = invite.id || makeInviteDocId(invite.parishId, invite.email, invite.phone);
  try {
    await setDoc(doc(db, 'parish_invites', docId), {
      parishId: invite.parishId.slice(0, 64),
      email: (invite.email || '').trim().toLowerCase().slice(0, 320),
      phone: normalizePhoneE164(invite.phone) || '',
      displayName: (invite.displayName || '').slice(0, 120),
      role: invite.role,
      scopeType: invite.scopeType,
      divisionIds: Array.from(new Set(invite.divisionIds || [])).slice(0, 10),
      classIds: Array.from(new Set(invite.classIds || [])).slice(0, 50),
      linkedStaffId: (invite.linkedStaffId || '').slice(0, 64),
      createdByUid: (invite.createdByUid || '').slice(0, 128),
      note: (invite.note || '').slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `parish_invites/${docId}`);
  }
}

export async function deleteParishInviteDoc(inviteId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'parish_invites', inviteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `parish_invites/${inviteId}`);
  }
}

export function subscribeParishInvites(
  parishId: string,
  onUpdate: (invites: ParishInvite[]) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'parish_invites'), where('parishId', '==', parishId)),
    (snap) => {
      onUpdate(
        snap.docs.map((d) => deserializeInvite(d.id, d.data() as Record<string, unknown>)),
      );
    },
    () => {
      // ignore if user does not have permission to list invites
    },
  );
}

/* ============================================================
 * SHARED MULTI-PARISH WORKSPACE SYNC (with legacy migration & diff-only writes)
 * ============================================================ */

// Tracks last known server payload per doc so auto-sync ONLY writes documents that actually changed
// (prevents full-workspace write amplification and onSnapshot echo loops).
const syncedDocFingerprints = new Map<string, string>();
const knownParishDocIds = new Map<string, Set<string>>();

function canonicalPayloadFingerprint(payload: Record<string, unknown>): string {
  const keys = Object.keys(payload)
    .filter((k) => k !== 'updatedAt' && k !== 'ownerId' && k !== 'parishId')
    .sort();
  const normalized: Record<string, unknown> = {};
  keys.forEach((k) => {
    normalized[k] = payload[k];
  });
  return JSON.stringify(normalized);
}

function recordRemoteCollectionDocs(
  parishId: string,
  colName: string,
  docs: Array<{ id: string; data: () => Record<string, unknown> }>,
): void {
  const ids = new Set<string>();
  docs.forEach((d) => {
    ids.add(d.id);
    syncedDocFingerprints.set(`${colName}/${d.id}`, canonicalPayloadFingerprint(d.data()));
  });
  knownParishDocIds.set(`${parishId}::${colName}`, ids);
}

export function resetCloudSyncCache(parishId?: string): void {
  if (!parishId) {
    syncedDocFingerprints.clear();
    knownParishDocIds.clear();
    return;
  }
  const prefix = `${parishId}::`;
  Array.from(knownParishDocIds.keys()).forEach((k) => {
    if (k.startsWith(prefix)) knownParishDocIds.delete(k);
  });
  const docPrefix = `${parishId}__`;
  Array.from(syncedDocFingerprints.keys()).forEach((k) => {
    if (k.includes(`/${docPrefix}`)) syncedDocFingerprints.delete(k);
  });
}

async function fetchSnapshotByField(
  fieldName: 'parishId' | 'ownerId',
  fieldValue: string,
): Promise<CloudWorkspaceSnapshot> {
  const [clsSnap, rosterSnap, schSnap, htSnap, holSnap, attSnap, scoreSnap] = await Promise.all([
    getDocs(query(collection(db, 'parish_classes'), where(fieldName, '==', fieldValue))),
    getDocs(query(collection(db, 'parish_rosters'), where(fieldName, '==', fieldValue))),
    getDocs(query(collection(db, 'parish_schedules'), where(fieldName, '==', fieldValue))),
    getDocs(query(collection(db, 'parish_holiday_types'), where(fieldName, '==', fieldValue))),
    getDocs(query(collection(db, 'parish_holidays'), where(fieldName, '==', fieldValue))),
    getDocs(query(collection(db, 'parish_attendance'), where(fieldName, '==', fieldValue))),
    getDocs(query(collection(db, 'parish_scores'), where(fieldName, '==', fieldValue))),
  ]);

  if (fieldName === 'parishId') {
    recordRemoteCollectionDocs(fieldValue, 'parish_classes', clsSnap.docs);
    recordRemoteCollectionDocs(fieldValue, 'parish_rosters', rosterSnap.docs);
    recordRemoteCollectionDocs(fieldValue, 'parish_schedules', schSnap.docs);
    recordRemoteCollectionDocs(fieldValue, 'parish_holiday_types', htSnap.docs);
    recordRemoteCollectionDocs(fieldValue, 'parish_holidays', holSnap.docs);
    recordRemoteCollectionDocs(fieldValue, 'parish_attendance', attSnap.docs);
    recordRemoteCollectionDocs(fieldValue, 'parish_scores', scoreSnap.docs);
  }

  const classes: ParishClass[] = migrateLegacyClassNames(
    clsSnap.docs.map((d) => {
      const x = d.data();
      return {
        id: String(x.classId),
        gradeId: String(x.gradeId),
        division: x.division as ParishClass['division'],
        name: String(x.name),
        short: String(x.short),
        room: String(x.room || ''),
      };
    }),
  );

  const people: Person[] = [];
  rosterSnap.docs.forEach((d) => {
    const raw = String(d.data().recordsJson || '[]');
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) people.push(...(arr as Person[]));
    } catch {
      // ignore malformed bucket
    }
  });

  const schedules: ClassScheduleSession[] = schSnap.docs.map((d) => {
    const x = d.data();
    return {
      id: String(x.sessionId),
      title: String(x.title),
      date: String(x.date),
      startTime: String(x.startTime),
      endTime: String(x.endTime),
      sessionType: x.sessionType as ClassScheduleSession['sessionType'],
      scope: x.scope as ClassScheduleSession['scope'],
      classIds: Array.isArray(x.classIds) ? x.classIds.map(String) : [],
      note: String(x.note || ''),
    };
  });

  const holidayTypes: HolidayType[] = htSnap.docs.map((d) => {
    const x = d.data();
    return {
      id: String(x.typeId),
      name: String(x.name),
      color: x.color as HolidayType['color'],
      skipAttendance: Boolean(x.skipAttendance),
      description: String(x.description || ''),
    };
  });

  const holidays: HolidayEvent[] = holSnap.docs.map((d) => {
    const x = d.data();
    return {
      id: String(x.holidayId),
      title: String(x.title),
      typeId: String(x.typeId),
      startDate: String(x.startDate),
      endDate: String(x.endDate),
      scope: x.scope as HolidayEvent['scope'],
      classIds: Array.isArray(x.classIds) ? x.classIds.map(String) : [],
      skipAttendance: Boolean(x.skipAttendance),
      note: String(x.note || ''),
    };
  });

  const attendance: AttendanceRecord[] = [];
  attSnap.docs.forEach((d) => {
    const raw = String(d.data().recordsJson || '[]');
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) attendance.push(...(arr as AttendanceRecord[]));
    } catch {
      // ignore malformed bucket
    }
  });

  const scores: ClassScoreSheet[] = [];
  scoreSnap.docs.forEach((d) => {
    const raw = String(d.data().sheetJson || '');
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as ClassScoreSheet;
      if (parsed && parsed.id && parsed.classId) scores.push(parsed);
    } catch {
      // ignore malformed score sheet
    }
  });

  return { classes, people, schedules, holidayTypes, holidays, attendance, scores };
}

function hasWorkspaceData(s: CloudWorkspaceSnapshot): boolean {
  return (
    s.classes.length > 0 ||
    s.people.length > 0 ||
    s.schedules.length > 0 ||
    s.holidays.length > 0 ||
    s.attendance.length > 0
  );
}

export async function fetchCloudWorkspace(
  parishId: string,
  legacyOwnerUid?: string,
): Promise<{ snapshot: CloudWorkspaceSnapshot; migratedFromLegacy: boolean }> {
  try {
    const shared = await fetchSnapshotByField('parishId', parishId);
    if (hasWorkspaceData(shared)) {
      return { snapshot: shared, migratedFromLegacy: false };
    }
    // Seamless 1-time migration from legacy per-user ownerId workspace into default shared parish
    if (parishId === DEFAULT_PARISH_ID && legacyOwnerUid) {
      try {
        const legacy = await fetchSnapshotByField('ownerId', legacyOwnerUid);
        if (hasWorkspaceData(legacy)) {
          return { snapshot: legacy, migratedFromLegacy: true };
        }
      } catch {
        // ignore if no legacy data
      }
    }
    return { snapshot: shared, migratedFromLegacy: false };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `parish_workspace/${parishId}`);
  }
}

async function syncParishCollectionDocs<T extends { id: string }>(
  parishId: string,
  uid: string,
  colName: string,
  items: T[],
  serialize: (item: T) => Record<string, unknown>,
  allowDelete = true,
  forceWriteAll = false,
): Promise<{ written: number; deleted: number }> {
  const cacheKey = `${parishId}::${colName}`;
  const keepDocIds = new Set(items.map((item) => `${parishId}__${item.id.slice(0, 64)}`));

  const batch = writeBatch(db);
  let written = 0;
  let deleted = 0;
  const pendingFingerprints: Array<[string, string]> = [];
  const deletedDocIds: string[] = [];

  if (allowDelete) {
    let knownIds = knownParishDocIds.get(cacheKey);
    if (!knownIds) {
      const existingSnap = await getDocs(
        query(collection(db, colName), where('parishId', '==', parishId)),
      );
      recordRemoteCollectionDocs(parishId, colName, existingSnap.docs);
      knownIds = knownParishDocIds.get(cacheKey) || new Set<string>();
    }
    knownIds.forEach((docId) => {
      if (!keepDocIds.has(docId)) {
        batch.delete(doc(db, colName, docId));
        deletedDocIds.push(docId);
        deleted++;
      }
    });
  }

  items.forEach((item) => {
    const docId = `${parishId}__${item.id.slice(0, 64)}`;
    const payload = serialize(item);
    const fp = canonicalPayloadFingerprint(payload);
    const fpKey = `${colName}/${docId}`;
    if (!forceWriteAll && syncedDocFingerprints.get(fpKey) === fp) {
      return;
    }
    batch.set(doc(db, colName, docId), {
      ...payload,
      parishId: parishId.slice(0, 64),
      ownerId: uid,
      updatedAt: serverTimestamp(),
    });
    pendingFingerprints.push([fpKey, fp]);
    written++;
  });

  if (written + deleted > 0) {
    await batch.commit();
    const updatedKnown = new Set(knownParishDocIds.get(cacheKey) || []);
    deletedDocIds.forEach((id) => {
      updatedKnown.delete(id);
      syncedDocFingerprints.delete(`${colName}/${id}`);
    });
    pendingFingerprints.forEach(([fpKey, fp]) => {
      syncedDocFingerprints.set(fpKey, fp);
      const id = fpKey.slice(colName.length + 1);
      updatedKnown.add(id);
    });
    knownParishDocIds.set(cacheKey, updatedKnown);
  }

  return { written, deleted };
}

export function subscribeParishWorkspace(
  parishId: string,
  onPatch: (patch: Partial<CloudWorkspaceSnapshot>) => void,
): Unsubscribe {
  const unsubClasses = onSnapshot(
    query(collection(db, 'parish_classes'), where('parishId', '==', parishId)),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      recordRemoteCollectionDocs(parishId, 'parish_classes', snap.docs);
      const classes: ParishClass[] = migrateLegacyClassNames(
        snap.docs.map((d) => {
          const x = d.data();
          return {
            id: String(x.classId),
            gradeId: String(x.gradeId),
            division: x.division as ParishClass['division'],
            name: String(x.name),
            short: String(x.short),
            room: String(x.room || ''),
          };
        }),
      );
      onPatch({ classes });
    },
    () => {},
  );

  const unsubRosters = onSnapshot(
    query(collection(db, 'parish_rosters'), where('parishId', '==', parishId)),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      recordRemoteCollectionDocs(parishId, 'parish_rosters', snap.docs);
      const people: Person[] = [];
      snap.docs.forEach((d) => {
        const raw = String(d.data().recordsJson || '[]');
        try {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) people.push(...(arr as Person[]));
        } catch {
          // ignore malformed bucket
        }
      });
      onPatch({ people });
    },
    () => {},
  );

  const unsubSchedules = onSnapshot(
    query(collection(db, 'parish_schedules'), where('parishId', '==', parishId)),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      recordRemoteCollectionDocs(parishId, 'parish_schedules', snap.docs);
      const schedules: ClassScheduleSession[] = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: String(x.sessionId),
          title: String(x.title),
          date: String(x.date),
          startTime: String(x.startTime),
          endTime: String(x.endTime),
          sessionType: x.sessionType as ClassScheduleSession['sessionType'],
          scope: x.scope as ClassScheduleSession['scope'],
          classIds: Array.isArray(x.classIds) ? x.classIds.map(String) : [],
          note: String(x.note || ''),
        };
      });
      onPatch({ schedules });
    },
    () => {},
  );

  const unsubHolidays = onSnapshot(
    query(collection(db, 'parish_holidays'), where('parishId', '==', parishId)),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      recordRemoteCollectionDocs(parishId, 'parish_holidays', snap.docs);
      const holidays: HolidayEvent[] = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: String(x.holidayId),
          title: String(x.title),
          typeId: String(x.typeId),
          startDate: String(x.startDate),
          endDate: String(x.endDate),
          scope: x.scope as HolidayEvent['scope'],
          classIds: Array.isArray(x.classIds) ? x.classIds.map(String) : [],
          skipAttendance: Boolean(x.skipAttendance),
          note: String(x.note || ''),
        };
      });
      onPatch({ holidays });
    },
    () => {},
  );

  const unsubAttendance = onSnapshot(
    query(collection(db, 'parish_attendance'), where('parishId', '==', parishId)),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      recordRemoteCollectionDocs(parishId, 'parish_attendance', snap.docs);
      const attendance: AttendanceRecord[] = [];
      snap.docs.forEach((d) => {
        const raw = String(d.data().recordsJson || '[]');
        try {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) attendance.push(...(arr as AttendanceRecord[]));
        } catch {
          // ignore malformed bucket
        }
      });
      onPatch({ attendance });
    },
    () => {},
  );

  const unsubScores = onSnapshot(
    query(collection(db, 'parish_scores'), where('parishId', '==', parishId)),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      recordRemoteCollectionDocs(parishId, 'parish_scores', snap.docs);
      const scores: ClassScoreSheet[] = [];
      snap.docs.forEach((d) => {
        const raw = String(d.data().sheetJson || '');
        if (!raw) return;
        try {
          const parsed = JSON.parse(raw) as ClassScoreSheet;
          if (parsed && parsed.id && parsed.classId) scores.push(parsed);
        } catch {
          // ignore malformed score sheet
        }
      });
      onPatch({ scores });
    },
    () => {},
  );

  return () => {
    unsubClasses();
    unsubRosters();
    unsubSchedules();
    unsubHolidays();
    unsubAttendance();
    unsubScores();
  };
}

export async function pushCloudWorkspace(
  parishId: string,
  uid: string,
  snapshot: CloudWorkspaceSnapshot,
  allowedScopes?: {
    canWriteStructure: boolean;
    canWriteHolidays: boolean;
    canWriteRosters: boolean;
    canWriteAttendance: boolean;
    canWriteScores?: boolean;
    allowDeleteBuckets?: boolean;
    scopedClassIds?: string[] | null;
    forceWriteAll?: boolean;
  },
): Promise<{ writtenDocs: number; deletedDocs: number }> {
  const scopes = allowedScopes || {
    canWriteStructure: true,
    canWriteHolidays: true,
    canWriteRosters: true,
    canWriteAttendance: true,
    allowDeleteBuckets: true,
    scopedClassIds: null,
    forceWriteAll: false,
  };
  const allowDelete = scopes.allowDeleteBuckets !== false;
  const forceWriteAll = Boolean(scopes.forceWriteAll);
  const scopedClassSet =
    Array.isArray(scopes.scopedClassIds) && scopes.scopedClassIds.length > 0
      ? new Set(scopes.scopedClassIds)
      : null;

  let writtenDocs = 0;
  let deletedDocs = 0;
  const acc = (res: { written: number; deleted: number }) => {
    writtenDocs += res.written;
    deletedDocs += res.deleted;
  };

  try {
    if (scopes.canWriteStructure) {
      acc(
        await syncParishCollectionDocs(
          parishId,
          uid,
          'parish_classes',
          snapshot.classes,
          (c) => ({
            classId: c.id.slice(0, 64),
            gradeId: c.gradeId.slice(0, 64),
            division: c.division,
            name: c.name.slice(0, 100),
            short: c.short.slice(0, 12),
            room: (c.room || '').slice(0, 120),
          }),
          allowDelete,
          forceWriteAll,
        ),
      );

      acc(
        await syncParishCollectionDocs(
          parishId,
          uid,
          'parish_schedules',
          snapshot.schedules,
          (s) => ({
            sessionId: s.id.slice(0, 64),
            title: s.title.slice(0, 160),
            date: s.date,
            startTime: s.startTime.slice(0, 10),
            endTime: s.endTime.slice(0, 10),
            sessionType: s.sessionType,
            scope: s.scope,
            classIds: Array.from(new Set(s.classIds)).slice(0, 50),
            note: (s.note || '').slice(0, 500),
          }),
          allowDelete,
          forceWriteAll,
        ),
      );
    }

    if (scopes.canWriteRosters) {
      const buckets = new Map<string, Person[]>();
      snapshot.people.forEach((p) => {
        const bucketId = p.personType !== 'STUDENT' ? 'staff' : p.classId || 'unassigned';
        if (scopedClassSet && bucketId !== 'staff' && !scopedClassSet.has(bucketId)) return;
        if (scopedClassSet && bucketId === 'staff') return;
        if (!buckets.has(bucketId)) buckets.set(bucketId, []);
        buckets.get(bucketId)!.push(p);
      });
      const bucketItems = Array.from(buckets.entries()).map(([bucketId, records]) => ({
        id: bucketId.slice(0, 64),
        bucketId: bucketId.slice(0, 64),
        recordsJson: JSON.stringify(records).slice(0, 250000),
        recordCount: Math.min(300, records.length),
      }));

      acc(
        await syncParishCollectionDocs(
          parishId,
          uid,
          'parish_rosters',
          bucketItems,
          (b) => ({
            bucketId: b.bucketId,
            recordsJson: b.recordsJson,
            recordCount: b.recordCount,
          }),
          allowDelete,
          forceWriteAll,
        ),
      );
    }

    if (scopes.canWriteHolidays) {
      acc(
        await syncParishCollectionDocs(
          parishId,
          uid,
          'parish_holiday_types',
          snapshot.holidayTypes,
          (t) => ({
            typeId: t.id.slice(0, 64),
            name: t.name.slice(0, 100),
            color: t.color,
            skipAttendance: Boolean(t.skipAttendance),
            description: (t.description || '').slice(0, 300),
          }),
          allowDelete,
          forceWriteAll,
        ),
      );

      acc(
        await syncParishCollectionDocs(
          parishId,
          uid,
          'parish_holidays',
          snapshot.holidays,
          (h) => ({
            holidayId: h.id.slice(0, 64),
            title: h.title.slice(0, 160),
            typeId: h.typeId.slice(0, 64),
            startDate: h.startDate,
            endDate: h.endDate >= h.startDate ? h.endDate : h.startDate,
            scope: h.scope,
            classIds: Array.from(new Set(h.classIds)).slice(0, 50),
            skipAttendance: Boolean(h.skipAttendance),
            note: (h.note || '').slice(0, 500),
          }),
          allowDelete,
          forceWriteAll,
        ),
      );
    }

    if (scopes.canWriteAttendance) {
      // Bucket attendance per (sessionId + classId) so concurrent QR scans by different classes NEVER overwrite each other!
      const attBuckets = new Map<string, AttendanceRecord[]>();
      snapshot.attendance.forEach((rec) => {
        if (scopedClassSet && rec.classId && !scopedClassSet.has(rec.classId)) return;
        const clsKey = (rec.classId || 'none').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28);
        const sidKey = rec.sessionId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 34);
        const bucketId = `${sidKey}_${clsKey}`.slice(0, 64);
        if (!attBuckets.has(bucketId)) attBuckets.set(bucketId, []);
        attBuckets.get(bucketId)!.push(rec);
      });
      const attItems = Array.from(attBuckets.entries()).map(([bucketId, records]) => ({
        id: bucketId,
        sessionId: bucketId,
        recordsJson: JSON.stringify(records).slice(0, 350000),
        recordCount: Math.min(1500, records.length),
      }));

      acc(
        await syncParishCollectionDocs(
          parishId,
          uid,
          'parish_attendance',
          attItems,
          (a) => ({
            sessionId: a.sessionId,
            recordsJson: a.recordsJson,
            recordCount: a.recordCount,
          }),
          allowDelete,
          forceWriteAll,
        ),
      );
    }

    if (scopes.canWriteScores && Array.isArray(snapshot.scores)) {
      const scoreItems = snapshot.scores
        .filter((sc) => !scopedClassSet || scopedClassSet.has(sc.classId))
        .map((sc) => ({
          id: sc.id.slice(0, 64),
          sheetId: sc.id.slice(0, 64),
          classId: sc.classId.slice(0, 64),
          academicYear: (sc.academicYear || '2025-2026').slice(0, 24),
          sheetJson: JSON.stringify(sc).slice(0, 350000),
        }));

      acc(
        await syncParishCollectionDocs(
          parishId,
          uid,
          'parish_scores',
          scoreItems,
          (s) => ({
            sheetId: s.sheetId,
            classId: s.classId,
            academicYear: s.academicYear,
            sheetJson: s.sheetJson,
          }),
          allowDelete,
          forceWriteAll,
        ),
      );
    }

    return { writtenDocs, deletedDocs };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `parish_workspace/${parishId}`);
  }
}

export async function clearCloudWorkspace(parishId: string): Promise<void> {
  try {
    const colNames = [
      'parish_classes',
      'parish_rosters',
      'parish_schedules',
      'parish_holiday_types',
      'parish_holidays',
      'parish_attendance',
      'parish_scores',
    ];
    for (const colName of colNames) {
      const snap = await getDocs(
        query(collection(db, colName), where('parishId', '==', parishId)),
      );
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    }
    resetCloudSyncCache(parishId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `parish_workspace/${parishId}`);
  }
}
