import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import type { Content, CustomTableLayout, TDocumentDefinitions } from 'pdfmake/interfaces';
import type {
  ExportSavedRecordRow,
  ExportSummaryRow,
  ExportUnitComparisonRow,
} from './exportReportExcel';

export interface ExportMonthComparisonRow {
  label: string;
  pct: number;
  goodOrAbove: number;
  total: number;
}

export interface ExportReportPdfParams {
  selectedMonth: string;
  selectedMonthShort: string;
  monthComparison: ExportMonthComparisonRow[];
  unitComparison: ExportUnitComparisonRow[];
  summaryRows: ExportSummaryRow[];
  records: ExportSavedRecordRow[];
}

type PdfMakeRuntime = typeof pdfMake & {
  default?: typeof pdfMake;
};

type VfsRuntime = typeof pdfFonts & {
  default?: typeof pdfFonts;
  pdfMake?: { vfs?: typeof pdfFonts };
};

let fontsInitialized = false;

function getPdfMake(): typeof pdfMake {
  const runtime = (pdfMake as PdfMakeRuntime).default ?? pdfMake;
  if (!fontsInitialized) {
    const rawVfs = pdfFonts as VfsRuntime;
    const vfsData = rawVfs.pdfMake?.vfs ?? rawVfs.default ?? rawVfs;
    runtime.addVirtualFileSystem(vfsData);
    runtime.addFonts({
      Roboto: {
        normal: 'Roboto-Regular.ttf',
        bold: 'Roboto-Medium.ttf',
        italics: 'Roboto-Italic.ttf',
        bolditalics: 'Roboto-MediumItalic.ttf',
      },
    });
    fontsInitialized = true;
  }
  return runtime;
}

const BORDERED_TABLE_LAYOUT: CustomTableLayout = {
  hLineWidth: () => 0.75,
  vLineWidth: () => 0.75,
  hLineColor: () => '#334155',
  vLineColor: () => '#334155',
  paddingLeft: () => 6,
  paddingRight: () => 6,
  paddingTop: () => 5,
  paddingBottom: () => 5,
};

function headerCell(text: string, alignment: 'left' | 'center' | 'right' = 'left') {
  return {
    text,
    bold: true,
    fontSize: 9,
    color: '#0F172A',
    fillColor: '#E2E8F0',
    alignment,
  };
}

export async function exportClassificationReportPdf({
  selectedMonth,
  selectedMonthShort,
  monthComparison,
  unitComparison,
  summaryRows,
  records,
}: ExportReportPdfParams): Promise<void> {
  const pdfMakeInstance = getPdfMake();

  const unitTotals = unitComparison.reduce(
    (acc, row) => ({
      xs: acc.xs + row.xs,
      tot: acc.tot + row.tot,
      kha: acc.kha + row.kha,
      ht: acc.ht + row.ht,
      kht: acc.kht + row.kht,
    }),
    { xs: 0, tot: 0, kha: 0, ht: 0, kht: 0 },
  );
  const grandTotal =
    unitTotals.xs + unitTotals.tot + unitTotals.kha + unitTotals.ht + unitTotals.kht;

  const content: Content[] = [
    {
      text: 'BÁO CÁO XẾP LOẠI HOÀN THÀNH NHIỆM VỤ',
      fontSize: 15,
      bold: true,
      alignment: 'center',
      color: '#0F172A',
      margin: [0, 0, 0, 4],
    },
    {
      text: `Kỳ báo cáo: Tháng ${selectedMonthShort} · Tổng số hồ sơ đã lưu: ${records.length}`,
      fontSize: 10,
      italics: true,
      alignment: 'center',
      color: '#475569',
      margin: [0, 0, 0, 14],
    },
    {
      text: '1. So sánh tỷ lệ hoàn thành tốt trở lên giữa các tháng',
      fontSize: 11,
      bold: true,
      color: '#0F172A',
      margin: [0, 0, 0, 6],
    },
    {
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: ['*', 95, 85, 80],
        body: [
          [
            headerCell('Kỳ đánh giá', 'left'),
            headerCell('Đạt Tốt trở lên', 'right'),
            headerCell('Tổng hồ sơ', 'right'),
            headerCell('Tỷ lệ %', 'right'),
          ],
          ...monthComparison.map((m) => [
            { text: m.label, fontSize: 9.5 },
            { text: String(m.goodOrAbove), fontSize: 9.5, alignment: 'right' as const },
            { text: String(m.total), fontSize: 9.5, alignment: 'right' as const },
            { text: `${m.pct.toFixed(1)}%`, fontSize: 9.5, bold: true, alignment: 'right' as const },
          ]),
        ],
      },
      layout: BORDERED_TABLE_LAYOUT,
      margin: [0, 0, 0, 14],
    },
    {
      text: `2. So sánh xếp loại theo đơn vị (Tháng ${selectedMonthShort})`,
      fontSize: 11,
      bold: true,
      color: '#0F172A',
      margin: [0, 0, 0, 6],
    },
    {
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: ['*', 50, 42, 42, 62, 54, 46],
        body: [
          [
            headerCell('Đơn vị', 'left'),
            headerCell('Xuất sắc', 'right'),
            headerCell('Tốt', 'right'),
            headerCell('Khá', 'right'),
            headerCell('Hoàn thành', 'right'),
            headerCell('Không HT', 'right'),
            headerCell('Tổng', 'right'),
          ],
          ...unitComparison.map((row) => {
            const rowTotal = row.xs + row.tot + row.kha + row.ht + row.kht;
            return [
              { text: row.unit, fontSize: 9.5 },
              { text: String(row.xs), fontSize: 9.5, alignment: 'right' as const },
              { text: String(row.tot), fontSize: 9.5, alignment: 'right' as const },
              { text: String(row.kha), fontSize: 9.5, alignment: 'right' as const },
              { text: String(row.ht), fontSize: 9.5, alignment: 'right' as const },
              { text: String(row.kht), fontSize: 9.5, alignment: 'right' as const },
              { text: String(rowTotal), fontSize: 9.5, bold: true, alignment: 'right' as const },
            ];
          }),
          [
            { text: 'Tổng cộng', fontSize: 9.5, bold: true, fillColor: '#F1F5F9' },
            { text: String(unitTotals.xs), fontSize: 9.5, bold: true, fillColor: '#F1F5F9', alignment: 'right' as const },
            { text: String(unitTotals.tot), fontSize: 9.5, bold: true, fillColor: '#F1F5F9', alignment: 'right' as const },
            { text: String(unitTotals.kha), fontSize: 9.5, bold: true, fillColor: '#F1F5F9', alignment: 'right' as const },
            { text: String(unitTotals.ht), fontSize: 9.5, bold: true, fillColor: '#F1F5F9', alignment: 'right' as const },
            { text: String(unitTotals.kht), fontSize: 9.5, bold: true, fillColor: '#F1F5F9', alignment: 'right' as const },
            { text: String(grandTotal), fontSize: 9.5, bold: true, fillColor: '#F1F5F9', alignment: 'right' as const },
          ],
        ],
      },
      layout: BORDERED_TABLE_LAYOUT,
      margin: [0, 0, 0, 14],
    },
    {
      text: `3. Bảng tổng hợp chi tiết kết quả xếp loại Tháng ${selectedMonthShort}`,
      fontSize: 11,
      bold: true,
      color: '#0F172A',
      margin: [0, 0, 0, 6],
    },
    {
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: [145, 55, 55, '*'],
        body: [
          [
            headerCell('Mức xếp loại', 'left'),
            headerCell('Số lượng', 'right'),
            headerCell('Tỷ lệ %', 'right'),
            headerCell('Danh sách tiêu biểu', 'left'),
          ],
          ...summaryRows.map((row) => [
            { text: row.label, fontSize: 9.5, bold: true },
            { text: String(row.count), fontSize: 9.5, alignment: 'right' as const },
            { text: row.pct, fontSize: 9.5, alignment: 'right' as const },
            { text: row.names, fontSize: 9 },
          ]),
        ],
      },
      layout: BORDERED_TABLE_LAYOUT,
      margin: [0, 0, 0, 14],
    },
    {
      text: `4. Danh sách chi tiết kết quả xếp loại Tháng ${selectedMonthShort}`,
      fontSize: 11,
      bold: true,
      color: '#0F172A',
      margin: [0, 0, 0, 6],
    },
    {
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: [26, 72, '*', 54, 82, 42, 110],
        body: [
          [
            headerCell('TT', 'center'),
            headerCell('Mã số QN', 'center'),
            headerCell('Họ và tên', 'left'),
            headerCell('Loại', 'center'),
            headerCell('Đơn vị', 'left'),
            headerCell('Điểm', 'right'),
            headerCell('Xếp loại', 'left'),
          ],
          ...(records.length === 0
            ? [
                [
                  {
                    text: 'Chưa có hồ sơ đã lưu trong kỳ báo cáo này.',
                    colSpan: 7,
                    alignment: 'center' as const,
                    italics: true,
                    color: '#64748B',
                    fontSize: 9.5,
                  },
                  {},
                  {},
                  {},
                  {},
                  {},
                  {},
                ],
              ]
            : records.map((record, index) => [
                { text: String(index + 1), fontSize: 9, alignment: 'center' as const },
                { text: record.militaryCode, fontSize: 9, alignment: 'center' as const },
                { text: record.name, fontSize: 9 },
                { text: record.type, fontSize: 9, alignment: 'center' as const },
                { text: record.unit, fontSize: 9 },
                { text: record.score.toFixed(1), fontSize: 9, bold: true, alignment: 'right' as const },
                { text: record.classificationLabel, fontSize: 9 },
              ])),
        ],
      },
      layout: BORDERED_TABLE_LAYOUT,
    },
  ];

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageOrientation: 'portrait',
    pageMargins: [32, 36, 32, 38],
    defaultStyle: {
      font: 'Roboto',
      fontSize: 9.5,
      color: '#0F172A',
    },
    info: {
      title: `Báo cáo xếp loại Tháng ${selectedMonthShort}`,
      creator: 'Hệ thống Quản lý Thi đua Tháng',
    },
    footer: (currentPage, pageCount) => ({
      text: `Trang ${currentPage} / ${pageCount}`,
      alignment: 'right',
      fontSize: 8.5,
      color: '#64748B',
      margin: [32, 8, 32, 0],
    }),
    content,
  };

  const blob = await pdfMakeInstance.createPdf(docDefinition).getBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `bao-cao-xep-loai-${selectedMonth}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
