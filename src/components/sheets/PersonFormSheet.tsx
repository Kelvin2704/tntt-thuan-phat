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
      setPersonType(st ? existing.personType : 'CATECHIST');
      setRoleTitle(existing.roleTitle || '');
      setActiveFrom(existing.activeFrom || '');
      setActiveTo(existing.activeTo || '');
      setIsCurrentActive(Boolean(existing.isCurrentActive));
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
      setPersonType('CATECHIST');
      setRoleTitle('');
      setActiveFrom('');
      setActiveTo('');
      setIsCurrentActive(true);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lastMiddleName.trim() || !firstName.trim()) return;
    const pType: PersonType = isStaff ? personType : 'STUDENT';
    const cls = !isStaff && classId ? classes.find((c) => c.id === classId) : undefined;
    const division = isStaff
      ? ['PRIEST', 'RELIGIOUS_SISTER', 'SEMINARIAN'].includes(pType)
        ? 'CLERGY'
        : 'HUYNH_TRUONG'
      : cls?.division || 'NGHIA_SI';
    const phones = [phone1.trim(), phone2.trim()].filter(Boolean);

    onSave(
      {
        personType: pType,
        division,
        classId: isStaff ? null : classId || null,
        previousClass: isStaff ? '' : previousClass.trim(),
        saintName: saintName.trim(),
        lastMiddleName: lastMiddleName.trim(),
        firstName: firstName.trim(),
        gender,
        dob: dob.trim(),
        birthPlace: birthPlace.trim(),
        address: address.trim(),
        phone: isStaff ? staffPhone.trim() : '',
        email: isStaff ? email.trim() : '',
        roleTitle: isStaff ? roleTitle.trim() : '',
        activeFrom: isStaff ? activeFrom.trim() : '',
        activeTo: isStaff && !isCurrentActive ? activeTo.trim() : '',
        isCurrentActive: isStaff ? isCurrentActive : false,
        assignedClasses: existing?.assignedClasses || [],
        guardians: isStaff ? null : { father: father.trim(), mother: mother.trim(), phones },
        sacraments: {
          baptism: { date: bapDate.trim(), parish: bapParish.trim() },
          firstCommunion: { date: fcDate.trim(), parish: fcParish.trim() },
          confirmation: { date: cfDate.trim(), parish: cfParish.trim() },
        },
        status: existing?.status || (isStaff ? 'Đang phục vụ' : 'Đang sinh hoạt'),
        notes: notes.trim(),
        yearEndDecision: existing?.yearEndDecision,
        classHistory: existing?.classHistory,
      },
      existing?.id || null,
    );
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={existing ? 'Chỉnh sửa hồ sơ' : 'Thêm hồ sơ mới'}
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
        {/* Segmented Control */}
        <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
          <button
            type="button"
            onClick={() => setIsStaff(false)}
            className={`py-2.5 rounded-full text-[15px] font-semibold transition cursor-pointer ${
              !isStaff ? 'p-surface p-shadow' : 'p-muted'
            }`}
          >
            Thiếu nhi
          </button>
          <button
            type="button"
            onClick={() => setIsStaff(true)}
            className={`py-2.5 rounded-full text-[15px] font-semibold transition cursor-pointer ${
              isStaff ? 'p-surface p-shadow' : 'p-muted'
            }`}
          >
            Cha · Sơ · Thầy · GLV
          </button>
        </div>

        {/* Section 1: Basic Info */}
        <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
          <div className="text-[13px] font-bold uppercase tracking-wider p-muted">1. Thông tin cơ bản</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block p-muted mb-1.5">Tên Thánh</label>
              <input value={saintName} onChange={(e) => setSaintName(e.target.value)} placeholder="Maria, Giuse..." className="p-input" />
            </div>
            <div>
              <label className="block p-muted mb-1.5">Giới tính</label>
              <select value={gender} onChange={(e) => setGender(e.target.value as 'Nam' | 'Nữ')} className="p-input">
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </div>
            <div>
              <label className="block p-muted mb-1.5">Họ &amp; tên đệm *</label>
              <input required value={lastMiddleName} onChange={(e) => setLastMiddleName(e.target.value)} placeholder="Nguyễn Minh" className="p-input" />
            </div>
            <div>
              <label className="block p-muted mb-1.5">Tên riêng *</label>
              <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="An" className="p-input" />
            </div>
            <div>
              <label className="block p-muted mb-1.5">Ngày sinh</label>
              <input value={dob} onChange={(e) => setDob(e.target.value)} placeholder="18/04/2012" className="p-input" />
            </div>
            <div>
              <label className="block p-muted mb-1.5">Nơi sinh</label>
              <input value={birthPlace} onChange={(e) => setBirthPlace(e.target.value)} placeholder="TP.HCM" className="p-input" />
            </div>
            <div className="col-span-2">
              <label className="block p-muted mb-1.5">Địa chỉ</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Số nhà, đường, phường, quận..." className="p-input" />
            </div>
          </div>
        </div>

        {/* Section 2: Staff OR Student */}
        {isStaff ? (
          <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
            <div className="text-[13px] font-bold uppercase tracking-wider p-muted">2. Vai trò &amp; Thời gian hoạt động</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block p-muted mb-1.5">Phân cấp nhân sự</label>
                <select value={personType} onChange={(e) => setPersonType(e.target.value as PersonType)} className="p-input">
                  {STAFF_TYPE_LIST.map((k) => (
                    <option key={k} value={k}>
                      {PERSON_TYPES[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block p-muted mb-1.5">Chức vụ / Lớp phụ trách</label>
                <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="VD: GLV Phụ trách Nghĩa Sĩ 2A" className="p-input" />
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
                  <span>Đang hoạt động đến hiện tại</span>
                </label>
              </div>
              <div>
                <label className="block p-muted mb-1.5">Số điện thoại</label>
                <input value={staffPhone} onChange={(e) => setStaffPhone(e.target.value)} placeholder="090xxxxxxx" className="p-input font-mono" />
              </div>
              <div>
                <label className="block p-muted mb-1.5">Email</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ten@gxthuanphat.org" className="p-input" />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
              <div className="text-[13px] font-bold uppercase tracking-wider p-muted">2. Ngành &amp; Lớp giáo lý</div>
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

            <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
              <div className="text-[13px] font-bold uppercase tracking-wider p-muted">3. Gia đình &amp; Phụ huynh</div>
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
          </div>
        )}

        {/* Sacraments */}
        <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
          <div className="text-[13px] font-bold uppercase tracking-wider p-muted">
            {isStaff ? '3. Hành trình Bí tích' : '4. Hành trình Bí tích'}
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

        {/* Notes */}
        <div className="rounded-[18px] p-4 space-y-2" style={{ border: '1px solid var(--p-border)' }}>
          <div className="text-[13px] font-bold uppercase tracking-wider p-muted">
            {isStaff ? '4. Ghi chú mục vụ' : '5. Ghi chú mục vụ'}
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
