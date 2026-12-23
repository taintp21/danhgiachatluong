import ExcelJS from 'exceljs';
import { invoke } from '@tauri-apps/api/core';
import { IS_TAURI } from './apiClient';

export interface ExportSavedRecordRow {
  militaryCode: string;
  name: string;
  unit: string;
  score: number;
  classificationLabel: string;
}

export interface ExportUnitComparisonRow {
  unit: string;
  xs: number;
  tot: number;
  kha: number;
  ht: number;
  kht: number;
}

export interface ExportSummaryRow {
  label: string;
  count: number;
  pct: string;
  names: string;
}

export interface ExportReportExcelParams {
  selectedMonth: string;
  selectedMonthShort: string;
  records: ExportSavedRecordRow[];
  unitComparison: ExportUnitComparisonRow[];
  summaryRows: ExportSummaryRow[];
}

const THIN_BLACK_BORDER: Partial<ExcelJS.Border> = {
  style: 'thin',
  color: { argb: 'FF1E293B' },
};

const CELL_BORDER: Partial<ExcelJS.Borders> = {
  top: THIN_BLACK_BORDER,
  left: THIN_BLACK_BORDER,
  bottom: THIN_BLACK_BORDER,
  right: THIN_BLACK_BORDER,
};

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFE2E8F0' },
};

const TOTAL_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF1F5F9' },
};

function sanitizeCellText(value: string): string {
  const str = String(value ?? '');
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function applyRowBorders(row: ExcelJS.Row, colCount: number): void {
  for (let col = 1; col <= colCount; col += 1) {
    row.getCell(col).border = CELL_BORDER;
  }
}

export async function exportClassificationReportExcel({
  selectedMonth,
  selectedMonthShort,
  records,
  unitComparison,
  summaryRows,
}: ExportReportExcelParams): Promise<string | null> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Phần mềm đánh giá chất lượng cán bộ, đảng viên';
  workbook.created = new Date();

  // Sheet 1: Danh sách kết quả xếp loại chi tiết
  const detailSheet = workbook.addWorksheet('Kết quả xếp loại', {
    views: [{ showGridLines: true }],
  });

  detailSheet.columns = [
    { key: 'index', width: 7 },
    { key: 'code', width: 20 },
    { key: 'name', width: 28 },
    { key: 'unit', width: 22 },
    { key: 'score', width: 16 },
    { key: 'classification', width: 32 },
  ];

  detailSheet.mergeCells('A1:F1');
  const titleCell = detailSheet.getCell('A1');
  titleCell.value = `BÁO CÁO KẾT QUẢ XẾP LOẠI HOÀN THÀNH NHIỆM VỤ - THÁNG ${selectedMonthShort}`;
  titleCell.font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FF0F172A' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  detailSheet.getRow(1).height = 28;

  detailSheet.mergeCells('A2:F2');
  const subtitleCell = detailSheet.getCell('A2');
  subtitleCell.value = `Kỳ báo cáo: Tháng ${selectedMonthShort} · Tổng số hồ sơ đã lưu: ${records.length}`;
  subtitleCell.font = { name: 'Arial', size: 10, italic: true, color: { argb: 'FF475569' } };
  subtitleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  detailSheet.getRow(2).height = 20;

  detailSheet.getRow(3).height = 10;

  const detailHeaderRow = detailSheet.getRow(4);
  const detailHeaders = [
    'TT',
    'Mã số quân nhân',
    'Họ và tên',
    'Đơn vị',
    'Điểm tổng kết',
    'Xếp loại',
  ];
  detailHeaders.forEach((text, idx) => {
    const cell = detailHeaderRow.getCell(idx + 1);
    cell.value = text;
    cell.font = { name: 'Arial', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = HEADER_FILL;
    cell.border = CELL_BORDER;
    cell.alignment = {
      horizontal: idx === 0 || idx === 1 ? 'center' : idx === 4 ? 'right' : 'left',
      vertical: 'middle',
      wrapText: true,
    };
  });
  detailHeaderRow.height = 26;

  if (records.length === 0) {
    const emptyRow = detailSheet.getRow(5);
    detailSheet.mergeCells('A5:F5');
    const emptyCell = emptyRow.getCell(1);
    emptyCell.value = 'Chưa có hồ sơ đã lưu trong kỳ báo cáo này.';
    emptyCell.font = { name: 'Arial', size: 10.5, italic: true, color: { argb: 'FF64748B' } };
    emptyCell.alignment = { horizontal: 'center', vertical: 'middle' };
    applyRowBorders(emptyRow, 6);
    emptyRow.height = 24;
  } else {
    records.forEach((record, index) => {
      const row = detailSheet.getRow(5 + index);
      row.values = [
        index + 1,
        sanitizeCellText(record.militaryCode),
        sanitizeCellText(record.name),
        sanitizeCellText(record.unit),
        Number(record.score.toFixed(1)),
        sanitizeCellText(record.classificationLabel),
      ];

      for (let col = 1; col <= 6; col += 1) {
        const cell = row.getCell(col);
        cell.font = { name: 'Arial', size: 10.5, color: { argb: 'FF0F172A' } };
        cell.border = CELL_BORDER;
        cell.alignment = {
          horizontal: col === 1 || col === 2 ? 'center' : col === 5 ? 'right' : 'left',
          vertical: 'middle',
          wrapText: true,
        };
        if (col === 5) {
          cell.numFmt = '0.0';
        }
        if (col === 6) {
          const label = record.classificationLabel.toLocaleLowerCase('vi');
          const palette = label.includes('xuất sắc')
            ? { fill: 'FFDDF4E5', font: 'FF166534' }
            : label.includes('tốt')
              ? { fill: 'FFDBEAFE', font: 'FF1D4ED8' }
              : label.includes('khá')
                ? { fill: 'FFCFFAFE', font: 'FF0E7490' }
                : label.includes('không')
                  ? { fill: 'FFFEE2E2', font: 'FFB91C1C' }
                  : { fill: 'FFFEF3C7', font: 'FF92400E' };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: palette.fill } };
          cell.font = { name: 'Arial', size: 10.5, bold: true, color: { argb: palette.font } };
          cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        }
      }
      row.height = 22;
    });
  }

  // Sheet 2: Tổng hợp theo đơn vị & mức xếp loại
  const summarySheet = workbook.addWorksheet('Tổng hợp báo cáo', {
    views: [{ showGridLines: true }],
  });

  summarySheet.columns = [
    { key: 'col1', width: 28 },
    { key: 'col2', width: 13 },
    { key: 'col3', width: 13 },
    { key: 'col4', width: 13 },
    { key: 'col5', width: 14 },
    { key: 'col6', width: 13 },
    { key: 'col7', width: 28 },
  ];

  summarySheet.mergeCells('A1:F1');
  const sumTitle = summarySheet.getCell('A1');
  sumTitle.value = `TỔNG HỢP KẾT QUẢ XẾP LOẠI - THÁNG ${selectedMonthShort}`;
  sumTitle.font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FF0F172A' } };
  sumTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  summarySheet.getRow(1).height = 28;

  summarySheet.getRow(2).height = 10;

  summarySheet.mergeCells('A3:G3');
  const sec1Title = summarySheet.getCell('A3');
  sec1Title.value = `1. So sánh xếp loại theo đơn vị (Tháng ${selectedMonthShort})`;
  sec1Title.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FF0F172A' } };
  sec1Title.alignment = { horizontal: 'left', vertical: 'middle' };
  summarySheet.getRow(3).height = 22;

  const unitHeaderRow = summarySheet.getRow(4);
  const unitHeaders = ['Đơn vị', 'Xuất sắc', 'Tốt', 'Khá', 'Hoàn thành', 'Không HT', 'Tổng cộng'];
  unitHeaders.forEach((text, idx) => {
    const cell = unitHeaderRow.getCell(idx + 1);
    cell.value = text;
    cell.font = { name: 'Arial', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = HEADER_FILL;
    cell.border = CELL_BORDER;
    cell.alignment = {
      horizontal: idx === 0 ? 'left' : 'right',
      vertical: 'middle',
      wrapText: true,
    };
  });
  unitHeaderRow.height = 24;

  let currentRowIdx = 5;
  const unitTotals = { xs: 0, tot: 0, kha: 0, ht: 0, kht: 0, total: 0 };

  unitComparison.forEach((u) => {
    const rowTotal = u.xs + u.tot + u.kha + u.ht + u.kht;
    unitTotals.xs += u.xs;
    unitTotals.tot += u.tot;
    unitTotals.kha += u.kha;
    unitTotals.ht += u.ht;
    unitTotals.kht += u.kht;
    unitTotals.total += rowTotal;

    const row = summarySheet.getRow(currentRowIdx);
    row.values = [sanitizeCellText(u.unit), u.xs, u.tot, u.kha, u.ht, u.kht, rowTotal];
    for (let col = 1; col <= 7; col += 1) {
      const cell = row.getCell(col);
      cell.font = {
        name: 'Arial',
        size: 10.5,
        bold: col === 7,
        color: { argb: 'FF0F172A' },
      };
      cell.border = CELL_BORDER;
      cell.alignment = {
        horizontal: col === 1 ? 'left' : 'right',
        vertical: 'middle',
        wrapText: true,
      };
    }
    row.height = 22;
    currentRowIdx += 1;
  });

  const unitTotalRow = summarySheet.getRow(currentRowIdx);
  unitTotalRow.values = [
    'Tổng cộng',
    unitTotals.xs,
    unitTotals.tot,
    unitTotals.kha,
    unitTotals.ht,
    unitTotals.kht,
    unitTotals.total,
  ];
  for (let col = 1; col <= 7; col += 1) {
    const cell = unitTotalRow.getCell(col);
    cell.font = { name: 'Arial', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = TOTAL_FILL;
    cell.border = CELL_BORDER;
    cell.alignment = {
      horizontal: col === 1 ? 'left' : 'right',
      vertical: 'middle',
    };
  }
  unitTotalRow.height = 23;
  currentRowIdx += 2;

  summarySheet.mergeCells(`A${currentRowIdx}:G${currentRowIdx}`);
  const sec2Title = summarySheet.getCell(`A${currentRowIdx}`);
  sec2Title.value = `2. Bảng tổng hợp chi tiết kết quả xếp loại Tháng ${selectedMonthShort}`;
  sec2Title.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FF0F172A' } };
  sec2Title.alignment = { horizontal: 'left', vertical: 'middle' };
  summarySheet.getRow(currentRowIdx).height = 22;
  currentRowIdx += 1;

  const summaryHeaderRow = summarySheet.getRow(currentRowIdx);
  summarySheet.mergeCells(`D${currentRowIdx}:G${currentRowIdx}`);
  summaryHeaderRow.getCell(1).value = 'Mức xếp loại';
  summaryHeaderRow.getCell(2).value = 'Số lượng';
  summaryHeaderRow.getCell(3).value = 'Tỷ lệ %';
  summaryHeaderRow.getCell(4).value = 'Danh sách tiêu biểu';
  for (let col = 1; col <= 7; col += 1) {
    const cell = summaryHeaderRow.getCell(col);
    cell.font = { name: 'Arial', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = HEADER_FILL;
    cell.border = CELL_BORDER;
    cell.alignment = {
      horizontal: col === 2 || col === 3 ? 'right' : 'left',
      vertical: 'middle',
      wrapText: true,
    };
  }
  summaryHeaderRow.height = 24;
  currentRowIdx += 1;

  summaryRows.forEach((item) => {
    const row = summarySheet.getRow(currentRowIdx);
    summarySheet.mergeCells(`D${currentRowIdx}:G${currentRowIdx}`);
    row.getCell(1).value = sanitizeCellText(item.label);
    row.getCell(2).value = item.count;
    row.getCell(3).value = sanitizeCellText(item.pct);
    row.getCell(4).value = sanitizeCellText(item.names);

    for (let col = 1; col <= 7; col += 1) {
      const cell = row.getCell(col);
      cell.font = { name: 'Arial', size: 10.5, color: { argb: 'FF0F172A' } };
      cell.border = CELL_BORDER;
      cell.alignment = {
        horizontal: col === 2 || col === 3 ? 'right' : 'left',
        vertical: 'middle',
        wrapText: true,
      };
    }
    row.height = 24;
    currentRowIdx += 1;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const fileName = `bao-cao-xep-loai-${selectedMonth}.xlsx`;

  if (IS_TAURI) {
    const bytes = Array.from(new Uint8Array(buffer));
    return invoke<string>('save_excel_report', { fileName, bytes });
  }

  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return null;
}
