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
  AttendanceRecord,
  ClassScheduleSession,
  HolidayEvent,
  HolidayType,
  ParishClass,
  Person,
  UserAccountProfile,
} from '../types/parish';

export interface CloudWorkspaceSnapshot {
  classes: ParishClass[];
  people: Person[];
  schedules: ClassScheduleSession[];
  holidayTypes: HolidayType[];
  holidays: HolidayEvent[];
  attendance: AttendanceRecord[];
}

export async function ensureUserAccountDoc(user: User): Promise<UserAccountProfile> {
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'Huynh Trưởng'),
        email: String(data.email || user.email || ''),
        photoURL: String(data.photoURL || user.photoURL || ''),
        saintName: String(data.saintName || ''),
        roleTitle: String(data.roleTitle || ''),
        phone: String(data.phone || ''),
        linkedStaffId: String(data.linkedStaffId || ''),
        assignedClassIds: Array.isArray(data.assignedClassIds) ? data.assignedClassIds.map(String) : [],
      };
    }
    const initial: UserAccountProfile = {
      uid: user.uid,
      displayName: user.displayName || 'Huynh Trưởng',
      email: user.email || '',
      photoURL: user.photoURL || '',
      saintName: '',
      roleTitle: 'Huynh Trưởng / GLV',
      phone: '',
      linkedStaffId: '',
      assignedClassIds: [],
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
        email: profile.email.slice(0, 320),
        photoURL: (profile.photoURL || '').slice(0, 2048),
        saintName: (profile.saintName || '').slice(0, 80),
        roleTitle: (profile.roleTitle || '').slice(0, 160),
        phone: (profile.phone || '').slice(0, 30),
        linkedStaffId: (profile.linkedStaffId || '').slice(0, 64),
        assignedClassIds: dedupClasses,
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
      });
    },
    (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
  );
}

export async function fetchCloudWorkspace(uid: string): Promise<CloudWorkspaceSnapshot> {
  try {
    const [clsSnap, rosterSnap, schSnap, htSnap, holSnap, attSnap] = await Promise.all([
      getDocs(query(collection(db, 'parish_classes'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'parish_rosters'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'parish_schedules'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'parish_holiday_types'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'parish_holidays'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'parish_attendance'), where('ownerId', '==', uid))),
    ]);

    const classes: ParishClass[] = clsSnap.docs.map((d) => {
      const x = d.data();
      return {
        id: String(x.classId),
        gradeId: String(x.gradeId),
        division: x.division as ParishClass['division'],
        name: String(x.name),
        short: String(x.short),
        room: String(x.room || ''),
      };
    });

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

    return { classes, people, schedules, holidayTypes, holidays, attendance };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'parish_workspace');
  }
}

async function syncCollectionDocs<T extends { id: string }>(
  uid: string,
  colName: string,
  items: T[],
  serialize: (item: T) => Record<string, unknown>,
): Promise<void> {
  const existingSnap = await getDocs(query(collection(db, colName), where('ownerId', '==', uid)));
  const keepDocIds = new Set(items.map((item) => `${uid}_${item.id.slice(0, 64)}`));

  const batch = writeBatch(db);
  let ops = 0;

  existingSnap.docs.forEach((d) => {
    if (!keepDocIds.has(d.id)) {
      batch.delete(d.ref);
      ops++;
    }
  });

  items.forEach((item) => {
    const docId = `${uid}_${item.id.slice(0, 64)}`;
    batch.set(doc(db, colName, docId), {
      ...serialize(item),
      ownerId: uid,
      updatedAt: serverTimestamp(),
    });
    ops++;
  });

  if (ops > 0) await batch.commit();
}

export async function pushCloudWorkspace(uid: string, snapshot: CloudWorkspaceSnapshot): Promise<void> {
  try {
    await syncCollectionDocs(uid, 'parish_classes', snapshot.classes, (c) => ({
      classId: c.id.slice(0, 64),
      gradeId: c.gradeId.slice(0, 64),
      division: c.division,
      name: c.name.slice(0, 100),
      short: c.short.slice(0, 12),
      room: (c.room || '').slice(0, 120),
    }));

    const buckets = new Map<string, Person[]>();
    snapshot.people.forEach((p) => {
      const bucketId = p.personType !== 'STUDENT' ? 'staff' : p.classId || 'unassigned';
      if (!buckets.has(bucketId)) buckets.set(bucketId, []);
      buckets.get(bucketId)!.push(p);
    });
    const bucketItems = Array.from(buckets.entries()).map(([bucketId, records]) => ({
      id: bucketId.slice(0, 64),
      bucketId: bucketId.slice(0, 64),
      recordsJson: JSON.stringify(records).slice(0, 250000),
      recordCount: Math.min(300, records.length),
    }));

    await syncCollectionDocs(uid, 'parish_rosters', bucketItems, (b) => ({
      bucketId: b.bucketId,
      recordsJson: b.recordsJson,
      recordCount: b.recordCount,
    }));

    await syncCollectionDocs(uid, 'parish_schedules', snapshot.schedules, (s) => ({
      sessionId: s.id.slice(0, 64),
      title: s.title.slice(0, 160),
      date: s.date,
      startTime: s.startTime.slice(0, 10),
      endTime: s.endTime.slice(0, 10),
      sessionType: s.sessionType,
      scope: s.scope,
      classIds: Array.from(new Set(s.classIds)).slice(0, 50),
      note: (s.note || '').slice(0, 500),
    }));

    await syncCollectionDocs(uid, 'parish_holiday_types', snapshot.holidayTypes, (t) => ({
      typeId: t.id.slice(0, 64),
      name: t.name.slice(0, 100),
      color: t.color,
      skipAttendance: Boolean(t.skipAttendance),
      description: (t.description || '').slice(0, 300),
    }));

    await syncCollectionDocs(uid, 'parish_holidays', snapshot.holidays, (h) => ({
      holidayId: h.id.slice(0, 64),
      title: h.title.slice(0, 160),
      typeId: h.typeId.slice(0, 64),
      startDate: h.startDate,
      endDate: h.endDate >= h.startDate ? h.endDate : h.startDate,
      scope: h.scope,
      classIds: Array.from(new Set(h.classIds)).slice(0, 50),
      skipAttendance: Boolean(h.skipAttendance),
      note: (h.note || '').slice(0, 500),
    }));

    // Group attendance records per session bucket (fast & minimal Firestore doc count!)
    const attBuckets = new Map<string, AttendanceRecord[]>();
    snapshot.attendance.forEach((rec) => {
      const sid = rec.sessionId.slice(0, 64);
      if (!attBuckets.has(sid)) attBuckets.set(sid, []);
      attBuckets.get(sid)!.push(rec);
    });
    const attItems = Array.from(attBuckets.entries()).map(([sessionId, records]) => ({
      id: sessionId,
      sessionId,
      recordsJson: JSON.stringify(records).slice(0, 350000),
      recordCount: Math.min(1500, records.length),
    }));

    await syncCollectionDocs(uid, 'parish_attendance', attItems, (a) => ({
      sessionId: a.sessionId,
      recordsJson: a.recordsJson,
      recordCount: a.recordCount,
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'parish_workspace');
  }
}

export async function clearCloudWorkspace(uid: string): Promise<void> {
  try {
    const colNames = [
      'parish_classes',
      'parish_rosters',
      'parish_schedules',
      'parish_holiday_types',
      'parish_holidays',
      'parish_attendance',
    ];
    for (const colName of colNames) {
      const snap = await getDocs(query(collection(db, colName), where('ownerId', '==', uid)));
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'parish_workspace');
  }
}
