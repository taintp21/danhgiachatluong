import type { SubjectRecord } from '../types/emulation';
import { getMainSubjectCode } from './subjectUtils';

export async function exportPersonnelToExcel(subjects: SubjectRecord[]): Promise<void> {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Danh sách quân nhân');
  worksheet.columns = [
    { header: 'Nhóm', key: 'subjectCode', width: 18 },
    { header: 'Họ và tên', key: 'name', width: 28 },
    { header: 'Cấp bậc', key: 'level', width: 22 },
    { header: 'Chức vụ', key: 'position', width: 24 },
    { header: 'Đơn vị', key: 'group', width: 24 },
    { header: 'Trạng thái', key: 'status', width: 20 },
    { header: 'Ghi chú', key: 'note', width: 30 },
  ];

  const headerRow = worksheet.getRow(1);
  headerRow.height = 24;
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF217346' } };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  headerRow.eachCell((cell) => {
    cell.border = { bottom: { style: 'medium', color: { argb: 'FF185C37' } } };
  });

  subjects.forEach((subject) => {
    const row = worksheet.addRow({
      subjectCode: getMainSubjectCode(subject),
      name: subject.name,
      level: subject.rank,
      position: subject.position,
      group: subject.group,
      status: subject.status,
      note: subject.note || '',
    });
    row.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: row.number % 2 === 0 ? 'FFEAF3ED' : 'FFFFFFFF' },
      };
      cell.border = { bottom: { style: 'hair', color: { argb: 'FFD5E5DA' } } };
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'danh-sach-quan-nhan.xlsx';
  anchor.click();
  URL.revokeObjectURL(url);
}
