import React, { useEffect, useRef, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { FloatingNav } from './components/FloatingNav';
import { Toast } from './components/Toast';
import { AddStudentsToClassSheet } from './components/sheets/AddStudentsToClassSheet';
import { ClassFormSheet } from './components/sheets/ClassFormSheet';
import { ImportSheet } from './components/sheets/ImportSheet';
import { PersonFormSheet } from './components/sheets/PersonFormSheet';
import {
  DataControlSheet,
  ExportClassSheet,
  FilterSheet,
  InfoSheet,
  QrSheet,
  ShareClassSheet,
} from './components/sheets/UtilitySheets';
import { YearEndSheet } from './components/sheets/YearEndSheet';
import { DEFAULT_CLASSES, PERSON_TYPES } from './data/constants';
import { createDemoPeople } from './data/demoGenerator';
import { ClassDetailPage } from './pages/ClassDetailPage';
import { ClassesPage } from './pages/ClassesPage';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { StaffPage } from './pages/StaffPage';
import { StudentsPage } from './pages/StudentsPage';
import type {
  AppTab,
  DivisionCode,
  EnrichedImportData,
  InfoKey,
  ParishClass,
  Person,
  StaffTabKey,
  StudentDivisionCode,
  StudentSort,
  YearEndOutcome,
} from './types/parish';
import { generateNextUserId, getFullName } from './utils/formatters';
import {
  loadStoredClasses,
  loadStoredDarkTheme,
  loadStoredPeople,
  saveStoredClasses,
  saveStoredDarkTheme,
  saveStoredPeople,
} from './utils/storage';

export function App() {
  const [classes, setClasses] = useState<ParishClass[]>(() => loadStoredClasses());
  const [people, setPeople] = useState<Person[]>(() => loadStoredPeople());
  const [dark, setDark] = useState<boolean>(() => loadStoredDarkTheme());

  // Navigation state
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [classPageId, setClassPageId] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [returnTab, setReturnTab] = useState<AppTab>('classes');
  const [returnClassId, setReturnClassId] = useState<string | null>(null);

  // Filters & Search state
  const [classesDiv, setClassesDiv] = useState<DivisionCode>('ALL');
  const [classesSearch, setClassesSearch] = useState('');
  const [classSearch, setClassSearch] = useState('');
  const [studentDiv, setStudentDiv] = useState<DivisionCode>('ALL');
  const [studentGrade, setStudentGrade] = useState('ALL');
  const [studentClass, setStudentClass] = useState('ALL');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentSort, setStudentSort] = useState<StudentSort>('NAME_ASC');
  const [staffTab, setStaffTab] = useState<StaffTabKey>('ALL');
  const [staffSearch, setStaffSearch] = useState('');

  // Sheets state
  const [personFormState, setPersonFormState] = useState<{
    open: boolean;
    existing: Person | null;
    defaultIsStaff: boolean;
    presetClassId: string | null;
  }>({ open: false, existing: null, defaultIsStaff: false, presetClassId: null });

  const [classFormState, setClassFormState] = useState<{ open: boolean; existing: ParishClass | null }>({
    open: false,
    existing: null,
  });

  const [importOpen, setImportOpen] = useState(false);
  const [yearEndState, setYearEndState] = useState<{
    open: boolean;
    classId: string | null;
    singlePersonId: string | null;
  }>({ open: false, classId: null, singlePersonId: null });

  const [addStudentsClassId, setAddStudentsClassId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [exportClassId, setExportClassId] = useState<string | null>(null);
  const [shareClassId, setShareClassId] = useState<string | null>(null);
  const [qrPersonId, setQrPersonId] = useState<string | null>(null);
  const [dataControlOpen, setDataControlOpen] = useState(false);
  const [infoKey, setInfoKey] = useState<InfoKey | null>(null);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600);
  };

  useEffect(() => {
    saveStoredClasses(classes);
  }, [classes]);

  useEffect(() => {
    saveStoredPeople(people);
  }, [people]);

  useEffect(() => {
    saveStoredDarkTheme(dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#140F11' : '#FAF5F0');
  }, [dark]);

  const isEmpty = classes.length === 0 && people.length === 0;
  const studentCount = people.filter((p) => !PERSON_TYPES[p.personType].isStaff).length;
  const staffCount = people.length - studentCount;

  const handleCopy = (text: string, msg: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast(msg);
  };

  // Demo Data / Clean Reset
  const handleLoadDemo = () => {
    const nextClasses = DEFAULT_CLASSES.map((c) => ({ ...c }));
    const nextPeople = createDemoPeople(nextClasses);
    setClasses(nextClasses);
    setPeople(nextPeople);
    setProfileId(null);
    setClassPageId(null);
    setStudentDiv('NGHIA_SI');
    const sCount = nextPeople.filter((p) => !PERSON_TYPES[p.personType].isStaff).length;
    showToast(`Đã nạp dữ liệu mẫu: ${nextClasses.length} lớp · ${sCount} thiếu nhi!`);
  };

  const handleClearAll = () => {
    setClasses([]);
    setPeople([]);
    setProfileId(null);
    setClassPageId(null);
    setClassesDiv('ALL');
    setStudentDiv('ALL');
    setStudentGrade('ALL');
    setStudentClass('ALL');
    showToast('Đã xóa sạch toàn bộ dữ liệu.');
  };

  // Navigation helpers
  const selectMainTab = (tab: AppTab) => {
    setActiveTab(tab);
    setProfileId(null);
    setClassPageId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openClassDetail = (cid: string) => {
    setReturnTab(activeTab);
    setProfileId(null);
    setClassPageId(cid);
    setClassSearch('');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const backFromClassDetail = () => {
    setClassPageId(null);
    setActiveTab(returnTab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openProfile = (pid: string) => {
    if (!profileId) {
      setReturnTab(activeTab);
      setReturnClassId(classPageId);
    }
    setProfileId(pid);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const backFromProfile = () => {
    setProfileId(null);
    if (returnClassId) setClassPageId(returnClassId);
    else setActiveTab(returnTab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // CRUD: People
  const handleSavePerson = (
    draft: Omit<Person, 'id' | 'userId' | 'memberCode'>,
    existingId: string | null,
  ) => {
    if (existingId) {
      setPeople((prev) =>
        prev.map((p) => (p.id === existingId ? { ...p, ...draft, id: p.id, userId: p.userId, memberCode: p.memberCode } : p)),
      );
      setPersonFormState((s) => ({ ...s, open: false }));
      openProfile(existingId);
      showToast('Đã lưu cập nhật hồ sơ!');
    } else {
      const uid = generateNextUserId(draft.personType, people);
      const created: Person = { ...draft, id: uid, userId: uid, memberCode: uid };
      setPeople((prev) => [created, ...prev]);
      setPersonFormState((s) => ({ ...s, open: false }));
      openProfile(created.id);
      showToast('Đã tạo hồ sơ mới!');
    }
  };

  const handleDeletePerson = (id: string) => {
    const target = people.find((p) => p.id === id);
    if (!target) return;
    setPeople((prev) => prev.filter((p) => p.id !== id));
    backFromProfile();
    showToast(`Đã xóa hồ sơ ${getFullName(target)}.`);
  };

  // CRUD: Classes
  const handleSaveClass = (
    draft: Omit<ParishClass, 'id'>,
    staffIds: string[],
    existingId: string | null,
  ) => {
    const clsId = existingId || `cls-${Date.now()}`;
    if (existingId) {
      setClasses((prev) => prev.map((c) => (c.id === existingId ? { ...c, ...draft } : c)));
    } else {
      setClasses((prev) => [...prev, { id: clsId, ...draft }]);
    }

    const staffSet = new Set(staffIds);
    setPeople((prev) =>
      prev.map((p) => {
        if (!PERSON_TYPES[p.personType].isStaff && p.classId === clsId) {
          return { ...p, division: draft.division };
        }
        if (PERSON_TYPES[p.personType].isStaff && !(p.assignedClasses || []).includes('ALL')) {
          const set = new Set(p.assignedClasses || []);
          if (staffSet.has(p.id)) set.add(clsId);
          else set.delete(clsId);
          return { ...p, assignedClasses: Array.from(set) };
        }
        return p;
      }),
    );

    setClassFormState({ open: false, existing: null });
    if (!existingId) {
      setClassesDiv(draft.division);
      openClassDetail(clsId);
      showToast(`Đã tạo lớp ${draft.name}!`);
    } else {
      showToast(`Đã cập nhật lớp ${draft.name}!`);
    }
  };

  const handleDeleteClass = (cid: string, transferToClassId: string | null) => {
    const cls = classes.find((c) => c.id === cid);
    if (!cls) return;
    const targetCls = transferToClassId ? classes.find((c) => c.id === transferToClassId) : null;

    setPeople((prev) =>
      prev.map((p) => {
        if (!PERSON_TYPES[p.personType].isStaff && p.classId === cid) {
          return targetCls
            ? { ...p, classId: targetCls.id, division: targetCls.division }
            : { ...p, classId: null };
        }
        if (PERSON_TYPES[p.personType].isStaff && Array.isArray(p.assignedClasses)) {
          return { ...p, assignedClasses: p.assignedClasses.filter((id) => id !== cid) };
        }
        return p;
      }),
    );
    setClasses((prev) => prev.filter((c) => c.id !== cid));
    setClassFormState({ open: false, existing: null });
    backFromClassDetail();
    showToast(`Đã xóa lớp ${cls.name}.`);
  };

  // Add existing students to class
  const handleConfirmAddStudents = (cid: string, studentIds: string[]) => {
    const cls = classes.find((c) => c.id === cid);
    if (!cls || !studentIds.length) return;
    const idSet = new Set(studentIds);
    setPeople((prev) =>
      prev.map((p) => {
        if (!idSet.has(p.id)) return p;
        const oldCls = classes.find((c) => c.id === p.classId);
        return {
          ...p,
          previousClass: oldCls && !p.previousClass ? oldCls.name : p.previousClass,
          classId: cls.id,
          division: cls.division,
        };
      }),
    );
    setAddStudentsClassId(null);
    showToast(`Đã thêm ${studentIds.length} thiếu nhi vào lớp ${cls.name}!`);
  };

  // Year-End Promotion / Retention
  const handleYearEndSubmit = (payload: {
    selectedIds: string[];
    outcome: YearEndOutcome;
    nextClassId: string;
    reason: string;
    applyMoveNow: boolean;
  }) => {
    const { selectedIds, outcome, nextClassId, reason, applyMoveNow } = payload;
    const nextClsObj = nextClassId === 'GRADUATED' ? null : classes.find((c) => c.id === nextClassId) ?? null;
    const nextClassName =
      nextClassId === 'GRADUATED' ? 'Hoàn tất Hiệp Sĩ / Dự Trưởng' : nextClsObj?.name || '—';
    const todayStr = new Date().toLocaleDateString('vi-VN');
    const idSet = new Set(selectedIds);

    setPeople((prev) =>
      prev.map((p) => {
        if (!idSet.has(p.id)) return p;
        const oldCls = classes.find((c) => c.id === p.classId);
        const decision = {
          year: '2026–2027',
          outcome,
          nextClassId,
          nextClassName,
          reason,
          decidedAt: todayStr,
        };
        if (!applyMoveNow) {
          return { ...p, yearEndDecision: decision };
        }
        const historyEntry = {
          year: '2026–2027',
          className: oldCls?.name || '—',
          outcome,
          reason,
          nextClassName,
        };
        return {
          ...p,
          yearEndDecision: decision,
          classHistory: [historyEntry, ...(p.classHistory || [])],
          previousClass: oldCls ? oldCls.name : p.previousClass,
          classId: nextClsObj ? nextClsObj.id : p.classId,
          division: nextClsObj ? nextClsObj.division : p.division,
          status: nextClsObj
            ? outcome === 'PROMOTED'
              ? 'Đã lên lớp'
              : 'Học lại'
            : nextClassId === 'GRADUATED'
              ? 'Hoàn tất Hiệp Sĩ'
              : p.status,
        };
      }),
    );

    setYearEndState({ open: false, classId: null, singlePersonId: null });
    const label = outcome === 'PROMOTED' ? `Lên lớp → ${nextClassName}` : `Ở lại (${nextClassName})`;
    showToast(`Đã ghi nhận "${label}" cho ${selectedIds.length} thiếu nhi!`);
  };

  // PDF / CSV Import Confirm
  const handleConfirmImport = (
    data: EnrichedImportData,
    config: {
      targetClassId: string;
      className: string;
      division: StudentDivisionCode;
      gradeId: string;
      short: string;
      room: string;
    },
  ) => {
    let targetCls: ParishClass | undefined;
    let nextClasses = [...classes];

    if (config.targetClassId === 'NEW') {
      targetCls = {
        id: `cls-${Date.now()}`,
        gradeId: config.gradeId,
        division: config.division,
        name: config.className.trim() || data.className,
        short: (config.short.trim() || data.short || 'NEW').toUpperCase(),
        room: config.room.trim() || 'Nhà Mục Vụ',
      };
      nextClasses = [...nextClasses, targetCls];
    } else {
      targetCls = nextClasses.find((c) => c.id === config.targetClassId);
    }
    if (!targetCls) return;
    const resolvedClass = targetCls;

    const nextPeople: Person[] = people.map((p) => ({ ...p }));

    // 1. Staff
    data.staffPreview.forEach((st) => {
      const existing = st.matchedUserId ? nextPeople.find((p) => p.userId === st.matchedUserId) : null;
      if (existing) {
        const list = existing.assignedClasses ? [...existing.assignedClasses] : [];
        if (!list.includes(resolvedClass.id) && !list.includes('ALL')) list.push(resolvedClass.id);
        existing.assignedClasses = list;
      } else {
        const uid = generateNextUserId(st.personType, nextPeople);
        const isClergy = ['PRIEST', 'RELIGIOUS_SISTER', 'SEMINARIAN'].includes(st.personType);
        nextPeople.push({
          id: uid,
          userId: uid,
          memberCode: uid,
          personType: st.personType,
          division: isClergy ? 'CLERGY' : 'HUYNH_TRUONG',
          classId: null,
          saintName: st.saintName,
          lastMiddleName: st.lastMiddleName,
          firstName: st.firstName,
          gender: st.personType === 'RELIGIOUS_SISTER' || /^ch[ịi]/i.test(st.raw) ? 'Nữ' : 'Nam',
          dob: '',
          birthPlace: '',
          phone: '',
          email: '',
          address: '',
          roleTitle: `GLV Phụ trách lớp ${resolvedClass.name}`,
          assignedClasses: [resolvedClass.id],
          activeFrom: '09/2026',
          activeTo: '',
          isCurrentActive: true,
          status: 'Đang phục vụ',
          sacraments: {
            baptism: { date: '', parish: '' },
            firstCommunion: { date: '', parish: '' },
            confirmation: { date: '', parish: '' },
          },
          notes: `Tự động nhập từ file ${data.sourceFile}.`,
        });
      }
    });

    // 2. Students
    let added = 0;
    let updated = 0;
    data.studentPreview.forEach((s) => {
      const existing = s.matchedUserId ? nextPeople.find((p) => p.userId === s.matchedUserId) : null;
      if (existing) {
        existing.classId = resolvedClass.id;
        existing.division = resolvedClass.division;
        if (s.saintName && !existing.saintName) existing.saintName = s.saintName;
        if (s.dob && !existing.dob) existing.dob = s.dob;
        if (s.birthPlace && !existing.birthPlace) existing.birthPlace = s.birthPlace;
        if (s.address && !existing.address) existing.address = s.address;
        if (s.previousClass && !existing.previousClass) existing.previousClass = s.previousClass;
        if (s.guardians) {
          const g = existing.guardians ? { ...existing.guardians } : { father: '', mother: '', phones: [] };
          if (s.guardians.father && !g.father) g.father = s.guardians.father;
          if (s.guardians.mother && !g.mother) g.mother = s.guardians.mother;
          if (s.guardians.phones?.length && !g.phones?.length) g.phones = s.guardians.phones;
          existing.guardians = g;
        }
        if (s.sacraments) {
          existing.sacraments = {
            baptism: existing.sacraments.baptism.date ? existing.sacraments.baptism : s.sacraments.baptism,
            firstCommunion: existing.sacraments.firstCommunion.date
              ? existing.sacraments.firstCommunion
              : s.sacraments.firstCommunion,
            confirmation: existing.sacraments.confirmation.date
              ? existing.sacraments.confirmation
              : s.sacraments.confirmation,
          };
        }
        updated++;
      } else {
        const uid = generateNextUserId('STUDENT', nextPeople);
        nextPeople.push({
          id: uid,
          userId: uid,
          memberCode: uid,
          personType: 'STUDENT',
          division: resolvedClass.division,
          classId: resolvedClass.id,
          previousClass: s.previousClass || '',
          saintName: s.saintName || '',
          lastMiddleName: s.lastMiddleName || '',
          firstName: s.firstName || '',
          gender: s.gender || 'Nam',
          dob: s.dob || '',
          birthPlace: s.birthPlace || '',
          sacraments: s.sacraments || {
            baptism: { date: '', parish: '' },
            firstCommunion: { date: '', parish: '' },
            confirmation: { date: '', parish: '' },
          },
          guardians: s.guardians || { father: '', mother: '', phones: [] },
          address: s.address || '',
          status: 'Đang sinh hoạt',
          notes: '',
        });
        added++;
      }
    });

    setClasses(nextClasses);
    setPeople(nextPeople);
    setImportOpen(false);
    setClassesDiv(resolvedClass.division);
    openClassDetail(resolvedClass.id);
    showToast(`Đã nhập lớp ${resolvedClass.name}: +${added} mới${updated ? `, ${updated} cập nhật` : ''}!`);
  };

  // Active sub-page lookup
  const activeProfile = profileId ? people.find((p) => p.id === profileId) ?? null : null;
  const activeClass = !activeProfile && classPageId ? classes.find((c) => c.id === classPageId) ?? null : null;
  const showHeader = !activeProfile && !activeClass;
  const navMode: 'main' | 'class' | 'hidden' = activeProfile ? 'hidden' : activeClass ? 'class' : 'main';

  const exportCls = exportClassId ? classes.find((c) => c.id === exportClassId) ?? null : null;
  const shareCls = shareClassId ? classes.find((c) => c.id === shareClassId) ?? null : null;
  const addStudentsCls = addStudentsClassId ? classes.find((c) => c.id === addStudentsClassId) ?? null : null;
  const qrPerson = qrPersonId ? people.find((p) => p.id === qrPersonId) ?? null : null;

  return (
    <div id="app-shell" className={`flex flex-col ${dark ? 'theme-dark' : ''}`}>
      <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col">
        {showHeader && (
          <AppHeader
            isEmpty={isEmpty}
            dark={dark}
            onDemoBtnClick={() => (isEmpty ? handleLoadDemo() : setDataControlOpen(true))}
            onToggleTheme={() => setDark((d) => !d)}
            onOpenAbout={() => setInfoKey('about')}
            onGoHome={() => selectMainTab('home')}
          />
        )}

        <main className="flex-1 flex flex-col">
          {activeProfile ? (
            <ProfilePage
              key={activeProfile.id}
              person={activeProfile}
              classes={classes}
              people={people}
              onBack={backFromProfile}
              onEdit={() =>
                setPersonFormState({
                  open: true,
                  existing: activeProfile,
                  defaultIsStaff: PERSON_TYPES[activeProfile.personType].isStaff,
                  presetClassId: activeProfile.classId,
                })
              }
              onDelete={() => handleDeletePerson(activeProfile.id)}
              onOpenQr={() => setQrPersonId(activeProfile.id)}
              onOpenYearEnd={() =>
                setYearEndState({ open: true, classId: activeProfile.classId, singlePersonId: activeProfile.id })
              }
              onOpenClassDetail={openClassDetail}
              onOpenProfile={openProfile}
              onOpenInfo={setInfoKey}
              onCopy={handleCopy}
            />
          ) : activeClass ? (
            <ClassDetailPage
              key={activeClass.id}
              cls={activeClass}
              people={people}
              search={classSearch}
              onSearchChange={setClassSearch}
              onBack={backFromClassDetail}
              onEditClass={() => setClassFormState({ open: true, existing: activeClass })}
              onOpenImport={() => setImportOpen(true)}
              onOpenProfile={openProfile}
            />
          ) : activeTab === 'home' ? (
            <HomePage
              classes={classes}
              people={people}
              onLoadDemo={handleLoadDemo}
              onOpenDataControl={() => setDataControlOpen(true)}
              onOpenImport={() => setImportOpen(true)}
              onOpenCreateClass={() => setClassFormState({ open: true, existing: null })}
              onOpenCreatePerson={() =>
                setPersonFormState({ open: true, existing: null, defaultIsStaff: false, presetClassId: null })
              }
              onGoClasses={(div) => {
                setClassesDiv(div);
                selectMainTab('classes');
              }}
              onGoStudents={() => selectMainTab('students')}
              onGoStaff={() => selectMainTab('staff')}
              onOpenClassDetail={openClassDetail}
              onOpenProfile={openProfile}
            />
          ) : activeTab === 'classes' ? (
            <ClassesPage
              classes={classes}
              people={people}
              selectedDiv={classesDiv}
              search={classesSearch}
              onSelectDiv={setClassesDiv}
              onSearchChange={setClassesSearch}
              onOpenClassDetail={openClassDetail}
              onOpenImport={() => setImportOpen(true)}
              onOpenCreateClass={() => setClassFormState({ open: true, existing: null })}
              onLoadDemo={handleLoadDemo}
            />
          ) : activeTab === 'students' ? (
            <StudentsPage
              classes={classes}
              people={people}
              selectedDiv={studentDiv}
              selectedGrade={studentGrade}
              selectedClass={studentClass}
              search={studentSearch}
              sort={studentSort}
              onSelectDiv={(div) => {
                setStudentDiv(div);
                setStudentGrade('ALL');
                setStudentClass('ALL');
              }}
              onSelectGrade={(g) => {
                setStudentGrade(g);
                setStudentClass('ALL');
              }}
              onSelectClass={setStudentClass}
              onSearchChange={setStudentSearch}
              onOpenFilterSheet={() => setFilterOpen(true)}
              onOpenClassDetail={openClassDetail}
              onOpenProfile={openProfile}
              onLoadDemo={handleLoadDemo}
              onOpenImport={() => setImportOpen(true)}
            />
          ) : (
            <StaffPage
              isEmpty={isEmpty}
              people={people}
              selectedTab={staffTab}
              search={staffSearch}
              onSelectTab={setStaffTab}
              onSearchChange={setStaffSearch}
              onOpenProfile={openProfile}
              onLoadDemo={handleLoadDemo}
              onOpenCreatePerson={() =>
                setPersonFormState({ open: true, existing: null, defaultIsStaff: true, presetClassId: null })
              }
            />
          )}
        </main>
      </div>

      {/* Floating Split-Pill Navigation + Detached FAB */}
      <FloatingNav
        mode={navMode}
        activeTab={activeTab}
        onSelectTab={selectMainTab}
        onMainFab={() => {
          if (activeTab === 'classes') setClassFormState({ open: true, existing: null });
          else {
            setPersonFormState({
              open: true,
              existing: null,
              defaultIsStaff: activeTab === 'staff',
              presetClassId: studentClass !== 'ALL' ? studentClass : null,
            });
          }
        }}
        onClassYearEnd={() =>
          activeClass && setYearEndState({ open: true, classId: activeClass.id, singlePersonId: null })
        }
        onClassExport={() => activeClass && setExportClassId(activeClass.id)}
        onClassShare={() => activeClass && setShareClassId(activeClass.id)}
        onClassAddStudent={() => activeClass && setAddStudentsClassId(activeClass.id)}
      />

      {/* Interactive Bottom Sheets */}
      <PersonFormSheet
        open={personFormState.open}
        onClose={() => setPersonFormState((s) => ({ ...s, open: false }))}
        existing={personFormState.existing}
        defaultIsStaff={personFormState.defaultIsStaff}
        presetClassId={personFormState.presetClassId}
        classes={classes}
        onSave={handleSavePerson}
      />

      <ClassFormSheet
        open={classFormState.open}
        onClose={() => setClassFormState({ open: false, existing: null })}
        existing={classFormState.existing}
        classes={classes}
        people={people}
        onSave={handleSaveClass}
        onDelete={handleDeleteClass}
      />

      <ImportSheet
        open={importOpen}
        onClose={() => setImportOpen(false)}
        classes={classes}
        people={people}
        onConfirmImport={handleConfirmImport}
        onToast={showToast}
      />

      <YearEndSheet
        open={yearEndState.open}
        onClose={() => setYearEndState({ open: false, classId: null, singlePersonId: null })}
        classId={yearEndState.classId}
        singlePersonId={yearEndState.singlePersonId}
        classes={classes}
        people={people}
        onSubmit={handleYearEndSubmit}
      />

      <AddStudentsToClassSheet
        open={Boolean(addStudentsCls)}
        onClose={() => setAddStudentsClassId(null)}
        cls={addStudentsCls}
        classes={classes}
        people={people}
        onConfirmAdd={handleConfirmAddStudents}
        onCreateNewStudent={(cid) => {
          setAddStudentsClassId(null);
          setPersonFormState({ open: true, existing: null, defaultIsStaff: false, presetClassId: cid });
        }}
      />

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        selectedDiv={studentDiv}
        selectedGrade={studentGrade}
        selectedClass={studentClass}
        sort={studentSort}
        classes={classes}
        people={people}
        onChangeSort={setStudentSort}
        onChangeGrade={(g) => {
          setStudentGrade(g);
          setStudentClass('ALL');
        }}
        onChangeClass={setStudentClass}
        onReset={() => {
          setStudentGrade('ALL');
          setStudentClass('ALL');
          setStudentSort('NAME_ASC');
        }}
      />

      <ExportClassSheet
        cls={exportCls}
        students={
          exportCls
            ? people.filter((p) => !PERSON_TYPES[p.personType].isStaff && p.classId === exportCls.id)
            : []
        }
        onClose={() => setExportClassId(null)}
        onToast={showToast}
      />

      <ShareClassSheet
        cls={shareCls}
        students={
          shareCls
            ? people.filter((p) => !PERSON_TYPES[p.personType].isStaff && p.classId === shareCls.id)
            : []
        }
        staff={
          shareCls
            ? people.filter(
                (p) => PERSON_TYPES[p.personType].isStaff && (p.assignedClasses || []).includes(shareCls.id),
              )
            : []
        }
        onClose={() => setShareClassId(null)}
        onCopy={handleCopy}
      />

      <QrSheet person={qrPerson} onClose={() => setQrPersonId(null)} onCopy={handleCopy} />

      <DataControlSheet
        open={dataControlOpen}
        onClose={() => setDataControlOpen(false)}
        classCount={classes.length}
        studentCount={studentCount}
        staffCount={staffCount}
        onLoadDemo={handleLoadDemo}
        onClearAll={handleClearAll}
      />

      <InfoSheet
        infoKey={infoKey}
        onClose={() => setInfoKey(null)}
        isEmpty={isEmpty}
        onLoadDemo={handleLoadDemo}
        onClearAll={handleClearAll}
      />

      <Toast message={toastMsg} />
    </div>
  );
}

export default App;
