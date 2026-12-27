import React, { useEffect, useState } from 'react';
import { BottomSheet } from '../BottomSheet';
import { DIVISIONS, PERSON_TYPES } from '../../data/constants';
import type { ParishClass, Person, PersonType } from '../../types/parish';

interface PersonFormSheetProps {
  open: boolean;
  onClose: () => void;
  existing: Person | null;
  defaultIsStaff: boolean;
  presetClassId: string | null;
  classes: ParishClass[];
  onSave: (person: Omit<Person, 'id' | 'userId' | 'memberCode'>, existingId: string | null) => void;
}

const STAFF_TYPE_LIST: PersonType[] = [
  'PRIEST',
  'RELIGIOUS_SISTER',
  'SEMINARIAN',
  'EXECUTIVE_LEADER',
  'CATECHIST',
];

const ROLE_PLACEHOLDER: Record<PersonType, string> = {
  PRIEST: 'VD: Cha Chánh Xứ / Cha Tuyên Úy Xứ Đoàn',
  RELIGIOUS_SISTER: 'VD: Sơ Đồng Hành Khối Ấu Nhi',
  SEMINARIAN: 'VD: Thầy Giúp Xứ / Phụ trách Khối Thêm Sức',
  EXECUTIVE_LEADER: 'VD: Xứ Đoàn Trưởng / Ban Điều Hành',
  CATECHIST: 'VD: GLV Phụ trách Nghĩa Sĩ 2A',
  STUDENT: '',
};

const ADDRESS_LABEL: Record<PersonType, string> = {
  PRIEST: 'Nhà xứ / Địa chỉ liên hệ',
  RELIGIOUS_SISTER: 'Cộng đoàn / Hội dòng',
  SEMINARIAN: 'Chủng viện / Địa chỉ',
  EXECUTIVE_LEADER: 'Địa chỉ',
  CATECHIST: 'Địa chỉ',
  STUDENT: 'Địa chỉ gia đình',
};

export const PersonFormSheet: React.FC<PersonFormSheetProps> = ({
  open,
  onClose,
  existing,
  defaultIsStaff,
  presetClassId,
  classes,
  onSave,
}) => {
  const [isStaff, setIsStaff] = useState(defaultIsStaff);
  const [saintName, setSaintName] = useState('');
  const [gender, setGender] = useState<'Nam' | 'Nữ'>('Nam');
  const [lastMiddleName, setLastMiddleName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [dob, setDob] = useState('');
  const [birthPlace, setBirthPlace] = useState('TP.HCM');
  const [address, setAddress] = useState('');
  const [personType, setPersonType] = useState<PersonType>('CATECHIST');
  const [roleTitle, setRoleTitle] = useState('');
  const [activeFrom, setActiveFrom] = useState('');
  const [activeTo, setActiveTo] = useState('');
  const [isCurrentActive, setIsCurrentActive] = useState(true);
  const [assignedClasses, setAssignedClasses] = useState<string[]>([]);
  const [staffPhone, setStaffPhone] = useState('');
  const [email, setEmail] = useState('');
  const [classId, setClassId] = useState('');
  const [previousClass, setPreviousClass] = useState('');
  const [father, setFather] = useState('');
  const [mother, setMother] = useState('');
  const [phone1, setPhone1] = useState('');
  const [phone2, setPhone2] = useState('');
  const [bapDate, setBapDate] = useState('');
  const [bapParish, setBapParish] = useState('');
  const [fcDate, setFcDate] = useState('');
  const [fcParish, setFcParish] = useState('');
  const [cfDate, setCfDate] = useState('');
  const [cfParish, setCfParish] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (existing) {
      const st = PERSON_TYPES[existing.personType].isStaff;
      setIsStaff(st);
      setSaintName(existing.saintName || '');
      setGender(existing.gender || 'Nam');
      setLastMiddleName(existing.lastMiddleName || '');
      setFirstName(existing.firstName || '');
      setDob(existing.dob || '');
      setBirthPlace(existing.birthPlace || '');
      setAddress(existing.address || '');
      setPersonType(st ? existing.personType : 'STUDENT');
      setRoleTitle(existing.roleTitle || '');
      setActiveFrom(existing.activeFrom || '');
      setActiveTo(existing.activeTo || '');
      setIsCurrentActive(Boolean(existing.isCurrentActive));
      setAssignedClasses(existing.assignedClasses || []);
      setStaffPhone(existing.phone || '');
      setEmail(existing.email || '');
      setClassId(existing.classId || '');
      setPreviousClass(existing.previousClass || '');
      setFather(existing.guardians?.father || '');
      setMother(existing.guardians?.mother || '');
      setPhone1(existing.guardians?.phones?.[0] || '');
      setPhone2(existing.guardians?.phones?.[1] || '');
      setBapDate(existing.sacraments?.baptism?.date || '');
      setBapParish(existing.sacraments?.baptism?.parish || '');
      setFcDate(existing.sacraments?.firstCommunion?.date || '');
      setFcParish(existing.sacraments?.firstCommunion?.parish || '');
      setCfDate(existing.sacraments?.confirmation?.date || '');
      setCfParish(existing.sacraments?.confirmation?.parish || '');
      setNotes(existing.notes || '');
    } else {
      setIsStaff(defaultIsStaff);
      setSaintName('');
      setGender('Nam');
      setLastMiddleName('');
      setFirstName('');
      setDob('');
      setBirthPlace('TP.HCM');
      setAddress('');
      setPersonType(defaultIsStaff ? 'CATECHIST' : 'STUDENT');
      setRoleTitle('');
      setActiveFrom('');
      setActiveTo('');
      setIsCurrentActive(true);
      setAssignedClasses([]);
      setStaffPhone('');
      setEmail('');
      setClassId(presetClassId || classes[0]?.id || '');
      setPreviousClass('');
      setFather('');
      setMother('');
      setPhone1('');
      setPhone2('');
      setBapDate('');
      setBapParish('');
      setFcDate('');
      setFcParish('');
      setCfDate('');
      setCfParish('');
      setNotes('');
    }
  }, [open, existing, defaultIsStaff, presetClassId, classes]);

  // Effective role based on strict separation between Student and Staff
  const effectiveType: PersonType = isStaff
    ? personType === 'STUDENT'
      ? 'CATECHIST'
      : personType
    : 'STUDENT';

  const isPriest = effectiveType === 'PRIEST';
  const isSister = effectiveType === 'RELIGIOUS_SISTER';
  const isSeminarian = effectiveType === 'SEMINARIAN';
  const isClergy = isPriest || isSister || isSeminarian;
  const isLayLeader = effectiveType === 'EXECUTIVE_LEADER' || effectiveType === 'CATECHIST';
  const showGenderSelect = !isClergy; // Priest/Seminarian=Nam, Sister=Nữ automatically
  const showBirthPlace = !isClergy;
  const showAssignedClassPicker = isStaff && !isPriest;
  const showSacramentsSection = !isStaff || isLayLeader;

  const handleStaffTypeChange = (nextType: PersonType) => {
    setPersonType(nextType);
    if (nextType === 'PRIEST' || nextType === 'SEMINARIAN') setGender('Nam');
    else if (nextType === 'RELIGIOUS_SISTER') setGender('Nữ');
  };

  const toggleAssignedClass = (cid: string) => {
    if (cid === 'ALL') {
      setAssignedClasses((prev) => (prev.includes('ALL') ? [] : ['ALL']));
      return;
    }
    setAssignedClasses((prev) => {
      const cleaned = prev.filter((id) => id !== 'ALL');
      return cleaned.includes(cid) ? cleaned.filter((id) => id !== cid) : [...cleaned, cid];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lastMiddleName.trim() || !firstName.trim()) return;

    const pType = effectiveType;
    const resolvedGender: 'Nam' | 'Nữ' = isPriest || isSeminarian ? 'Nam' : isSister ? 'Nữ' : gender;
    const cls = !isStaff && classId ? classes.find((c) => c.id === classId) : undefined;
    const division = isStaff
      ? isClergy
        ? 'CLERGY'
        : 'HUYNH_TRUONG'
      : cls?.division || 'NGHIA_SI';
    const phones = [phone1.trim(), phone2.trim()].filter(Boolean);
    const resolvedAssignedClasses = !isStaff
      ? []
      : isPriest
        ? ['ALL']
        : assignedClasses;

    onSave(
      {
        personType: pType,
        division,
        classId: isStaff ? null : classId || null,
        previousClass: isStaff ? '' : previousClass.trim(),
        saintName: saintName.trim(),
        lastMiddleName: lastMiddleName.trim(),
        firstName: firstName.trim(),
        gender: resolvedGender,
        dob: dob.trim(),
        birthPlace: showBirthPlace ? birthPlace.trim() : existing?.birthPlace || '',
        address: address.trim(),
        phone: isStaff ? staffPhone.trim() : '',
        email: isStaff ? email.trim() : '',
        roleTitle: isStaff ? roleTitle.trim() : '',
        activeFrom: isStaff ? activeFrom.trim() : '',
        activeTo: isStaff && !isCurrentActive ? activeTo.trim() : '',
        isCurrentActive: isStaff ? isCurrentActive : false,
        assignedClasses: resolvedAssignedClasses,
        guardians: isStaff ? null : { father: father.trim(), mother: mother.trim(), phones },
        sacraments: showSacramentsSection
          ? {
              baptism: { date: bapDate.trim(), parish: bapParish.trim() },
              firstCommunion: { date: fcDate.trim(), parish: fcParish.trim() },
              confirmation: { date: cfDate.trim(), parish: cfParish.trim() },
            }
          : existing?.sacraments || {
              baptism: { date: '', parish: '' },
              firstCommunion: { date: '', parish: '' },
              confirmation: { date: '', parish: '' },
            },
        status: existing?.status || (isStaff ? 'Đang phục vụ' : 'Đang sinh hoạt'),
        notes: notes.trim(),
        yearEndDecision: !isStaff ? existing?.yearEndDecision : undefined,
        classHistory: !isStaff ? existing?.classHistory : undefined,
      },
      existing?.id || null,
    );
  };

  const sheetTitle = existing
    ? isStaff
      ? `Chỉnh sửa · ${PERSON_TYPES[effectiveType].label}`
      : 'Chỉnh sửa hồ sơ Thiếu nhi'
    : 'Thêm hồ sơ mới';

  const sheetSubtitle = existing
    ? `${existing.userId} · Vai trò: ${PERSON_TYPES[effectiveType].label}`
    : undefined;

  let sectionIndex = 0;
  const nextSection = (label: string) => {
    sectionIndex += 1;
    return `${sectionIndex}. ${label}`;
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={sheetTitle}
      subtitle={sheetSubtitle}
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            form="person-react-form"
            className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer"
          >
            {existing ? 'Lưu thay đổi' : 'Tạo hồ sơ'}
          </button>
        </div>
      }
    >
      <form id="person-react-form" onSubmit={handleSubmit} className="space-y-4 text-sm pb-4">
        {/* Role Switcher ONLY when creating a new profile (locked when editing existing profile!) */}
        {!existing && !presetClassId && (
          <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
            <button
              type="button"
              onClick={() => {
                setIsStaff(false);
                setPersonType('STUDENT');
              }}
              className={`py-2.5 rounded-full text-[15px] font-semibold transition cursor-pointer ${
                !isStaff ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              Thiếu nhi
            </button>
            <button
              type="button"
              onClick={() => {
                setIsStaff(true);
                if (personType === 'STUDENT') setPersonType('CATECHIST');
              }}
              className={`py-2.5 rounded-full text-[15px] font-semibold transition cursor-pointer ${
                isStaff ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              Cha · Sơ · Thầy · GLV
            </button>
          </div>
        )}

        {/* Staff Role Picker (shown at top for Staff so fields below adapt cleanly to role) */}
        {isStaff && (
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider p-muted">
              Vai trò nhân sự
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {STAFF_TYPE_LIST.map((k) => {
                const active = effectiveType === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleStaffTypeChange(k)}
                    className={`div-CLERGY filter-grid-chip ${active ? 'is-active' : ''}`}
                  >
                    <span className="clamp-1">{PERSON_TYPES[k].label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 1: Basic Info (tailored to role) */}
        <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
          <div className="text-[13px] font-bold uppercase tracking-wider p-muted">
            {nextSection(isStaff ? `Thông tin ${PERSON_TYPES[effectiveType].label}` : 'Thông tin thiếu nhi')}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className={showGenderSelect ? '' : 'col-span-2'}>
              <label className="block p-muted mb-1.5">Tên Thánh</label>
              <input value={saintName} onChange={(e) => setSaintName(e.target.value)} placeholder="Maria, Giuse..." className="p-input" />
            </div>
            {showGenderSelect && (
              <div>
                <label className="block p-muted mb-1.5">Giới tính</label>
                <select value={gender} onChange={(e) => setGender(e.target.value as 'Nam' | 'Nữ')} className="p-input">
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                </select>
              </div>
            )}
            <div>
              <label className="block p-muted mb-1.5">Họ &amp; tên đệm *</label>
              <input required value={lastMiddleName} onChange={(e) => setLastMiddleName(e.target.value)} placeholder="Nguyễn Minh" className="p-input" />
            </div>
            <div>
              <label className="block p-muted mb-1.5">Tên riêng *</label>
              <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="An" className="p-input" />
            </div>
            <div className={showBirthPlace ? '' : 'col-span-2'}>
              <label className="block p-muted mb-1.5">Ngày sinh</label>
              <input value={dob} onChange={(e) => setDob(e.target.value)} placeholder="18/04/2012" className="p-input" />
            </div>
            {showBirthPlace && (
              <div>
                <label className="block p-muted mb-1.5">Nơi sinh</label>
                <input value={birthPlace} onChange={(e) => setBirthPlace(e.target.value)} placeholder="TP.HCM" className="p-input" />
              </div>
            )}
            {!isStaff && (
              <div className="col-span-2">
                <label className="block p-muted mb-1.5">{ADDRESS_LABEL.STUDENT}</label>
                <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Số nhà, đường, phường, quận..." className="p-input" />
              </div>
            )}
          </div>
        </div>

        {/* Role-Specific Sections: STAFF vs STUDENT */}
        {isStaff ? (
          <>
            {/* Staff Service & Assignment Section */}
            <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
              <div className="text-[13px] font-bold uppercase tracking-wider p-muted">
                {nextSection(isPriest ? 'Sứ vụ & Thời gian phục vụ' : 'Nhiệm vụ & Thời gian phục vụ')}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block p-muted mb-1.5">
                    {isPriest ? 'Chức vụ / Nhiệm sở' : isSister || isSeminarian ? 'Chức vụ / Hội dòng · Chủng viện' : 'Chức vụ / Phân công'}
                  </label>
                  <input
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder={ROLE_PLACEHOLDER[effectiveType]}
                    className="p-input"
                  />
                </div>
                <div>
                  <label className="block p-muted mb-1.5">Hoạt động từ</label>
                  <input value={activeFrom} onChange={(e) => setActiveFrom(e.target.value)} placeholder="09/2022" className="p-input" />
                </div>
                <div>
                  <label className="block p-muted mb-1.5">Đến</label>
                  <input
                    value={isCurrentActive ? '' : activeTo}
                    disabled={isCurrentActive}
                    onChange={(e) => setActiveTo(e.target.value)}
                    placeholder="06/2027"
                    className={`p-input ${isCurrentActive ? 'opacity-45' : ''}`}
                  />
                </div>
                <div className="col-span-2">
                  <label className="inline-flex items-center gap-2.5 text-[15px] cursor-pointer select-none">
                    <input type="checkbox" className="w-4 h-4" checked={isCurrentActive} onChange={(e) => setIsCurrentActive(e.target.checked)} />
                    <span>Đang phục vụ đến hiện tại</span>
                  </label>
                </div>

                {showAssignedClassPicker && classes.length > 0 && (
                  <div className="col-span-2 space-y-1.5 pt-1">
                    <label className="block p-muted">
                      {isSister || isSeminarian ? 'Lớp đồng hành (tùy chọn)' : 'Lớp phụ trách'}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => toggleAssignedClass('ALL')}
                        className={`div-ALL filter-grid-chip ${assignedClasses.includes('ALL') ? 'is-active' : ''}`}
                      >
                        <span className="clamp-1">Toàn Xứ Đoàn</span>
                      </button>
                      {classes.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleAssignedClass(c.id)}
                          className={`div-${c.division} filter-grid-chip ${assignedClasses.includes(c.id) ? 'is-active' : ''}`}
                        >
                          <span className="clamp-1">{c.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Staff Contact Section */}
            <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
              <div className="text-[13px] font-bold uppercase tracking-wider p-muted">
                {nextSection('Thông tin liên hệ')}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block p-muted mb-1.5">Số điện thoại</label>
                  <input value={staffPhone} onChange={(e) => setStaffPhone(e.target.value)} placeholder="090xxxxxxx" className="p-input font-mono" />
                </div>
                <div>
                  <label className="block p-muted mb-1.5">Email</label>
                  <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ten@gxthuanphat.org" className="p-input" />
                </div>
                <div className="col-span-2">
                  <label className="block p-muted mb-1.5">{ADDRESS_LABEL[effectiveType]}</label>
                  <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Số nhà, đường, phường..." className="p-input" />
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Student Class & Division */}
            <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
              <div className="text-[13px] font-bold uppercase tracking-wider p-muted">
                {nextSection('Ngành & Lớp giáo lý')}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block p-muted mb-1.5">Lớp hiện tại</label>
                  <select value={classId} onChange={(e) => setClassId(e.target.value)} className="p-input">
                    <option value="">Chưa xếp lớp</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({DIVISIONS[c.division].shortName})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block p-muted mb-1.5">Lớp cũ (năm trước)</label>
                  <input value={previousClass} onChange={(e) => setPreviousClass(e.target.value)} placeholder="Nghĩa Sĩ 1A" className="p-input" />
                </div>
              </div>
            </div>

            {/* Student Family & Guardians */}
            <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
              <div className="text-[13px] font-bold uppercase tracking-wider p-muted">
                {nextSection('Gia đình & Phụ huynh')}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block p-muted mb-1.5">Họ tên Cha</label>
                  <input value={father} onChange={(e) => setFather(e.target.value)} className="p-input" />
                </div>
                <div>
                  <label className="block p-muted mb-1.5">Họ tên Mẹ</label>
                  <input value={mother} onChange={(e) => setMother(e.target.value)} className="p-input" />
                </div>
                <div>
                  <label className="block p-muted mb-1.5">SĐT Phụ huynh 1</label>
                  <input value={phone1} onChange={(e) => setPhone1(e.target.value)} placeholder="090xxxxxxx" className="p-input font-mono" />
                </div>
                <div>
                  <label className="block p-muted mb-1.5">SĐT Phụ huynh 2</label>
                  <input value={phone2} onChange={(e) => setPhone2(e.target.value)} placeholder="Tùy chọn" className="p-input font-mono" />
                </div>
              </div>
            </div>
          </>
        )}

        {/* Sacraments (shown for Students and Lay Leaders/Catechists only — hidden for Priests/Sisters/Seminarians) */}
        {showSacramentsSection && (
          <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
            <div className="text-[13px] font-bold uppercase tracking-wider p-muted">
              {nextSection(isStaff ? 'Hành trình Bí tích (tùy chọn)' : 'Hành trình Bí tích')}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block p-muted mb-1.5">Ngày Rửa Tội</label>
                <input value={bapDate} onChange={(e) => setBapDate(e.target.value)} placeholder="DD/MM/YYYY" className="p-input" />
              </div>
              <div>
                <label className="block p-muted mb-1.5">Nơi Rửa Tội</label>
                <input value={bapParish} onChange={(e) => setBapParish(e.target.value)} placeholder="GX Thuận Phát" className="p-input" />
              </div>
              <div>
                <label className="block p-muted mb-1.5">Ngày Rước Lễ</label>
                <input value={fcDate} onChange={(e) => setFcDate(e.target.value)} placeholder="11/06/2023" className="p-input" />
              </div>
              <div>
                <label className="block p-muted mb-1.5">Nơi Rước Lễ</label>
                <input value={fcParish} onChange={(e) => setFcParish(e.target.value)} placeholder="GX Thuận Phát" className="p-input" />
              </div>
              <div>
                <label className="block p-muted mb-1.5">Ngày Thêm Sức</label>
                <input value={cfDate} onChange={(e) => setCfDate(e.target.value)} placeholder="06/07/2025" className="p-input" />
              </div>
              <div>
                <label className="block p-muted mb-1.5">Nơi Thêm Sức</label>
                <input value={cfParish} onChange={(e) => setCfParish(e.target.value)} placeholder="GX Thuận Phát" className="p-input" />
              </div>
            </div>
          </div>
        )}

        {/* Notes */}
        <div className="rounded-[18px] p-4 space-y-2" style={{ border: '1px solid var(--p-border)' }}>
          <div className="text-[13px] font-bold uppercase tracking-wider p-muted">
            {nextSection('Ghi chú mục vụ')}
          </div>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ghi chú riêng cho Ban Giáo Lý..."
            className="p-input"
          />
        </div>
      </form>
    </BottomSheet>
  );
};
