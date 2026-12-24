import type { SubjectRecord } from '../types/emulation';

export function getMainSubjectCode(subject: SubjectRecord): string {
  if (subject.subjectCode) return subject.subjectCode;
  if (subject.id.startsWith('QNCN')) return 'QNCN';
  return 'SQ';
}

export function getDisplayMilitaryCode(subject: SubjectRecord): string {
  return subject.militaryCode ?? '';
}
