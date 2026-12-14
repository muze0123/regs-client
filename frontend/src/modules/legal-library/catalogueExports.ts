import type { Workbook, Worksheet } from 'exceljs';
import type { Regulation } from './regulations';
import { download } from './questionExports';

const searchHeaders = ['区域', '国家/组织', '法规编号', '文件名称', '原文标题', '功能模块', '车辆类型', '发布时间', '生效时间', '法规状态', '版本信息1', '版本信息2', '版本信息3', '版本信息4', '版本信息5'];
const checklistHeaders = ['区域', '国家/组织', '法规编号', '文件名称', '版本', '发布时间', '生效时间', '功能模块', '车辆类型', '动力类型', '整车/部件', '新车型实施时间', '新车辆实施时间', '备注'];
const checklistSheets = [
  ['框架法规', '框架法规'], ['整车准入', '整车准入'], ['回收利用', '回收利用'], ['无线电', '无线电'], ['有害物质', '有害物质'],
  ['碳排放/碳足迹', '碳排放碳足迹'], ['N-CP新车评估', 'N-CAP 新车评估'], ['网络安全和数据保护', '网络安全和数据保护'], ['税收及补贴', '税收及补贴'],
];
const thin = { style: 'thin' } as const;

function addHeader(sheet: Worksheet, headers: string[], widths: number[]) {
  sheet.columns = headers.map((header, i) => ({ header, width: widths[i] }));
  sheet.getRow(1).eachCell(cell => {
    cell.font = { name: '宋体', size: 14, bold: true };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = { top: thin, bottom: thin, left: thin, right: thin };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC0C0C0' } };
  });
}

export function fillRegulationWorkbook(book: Workbook, rows: readonly Regulation[]) {
  const sheet = book.addWorksheet('法规列表');
  addHeader(sheet, searchHeaders, [8, 15, 30, 50, 50, 35, 35, 12, 12, 12, 10, 10, 10, 10, 10]);
  for (const row of rows) {
    sheet.addRow([row.region, row.jurisdiction, row.number, row.title, row.originalTitle, row.modules, row.vehicles,
      row.published, row.effective, row.status, ...row.versions.slice(0, 5)]);
  }
}

export function fillChecklistWorkbook(book: Workbook, rows: readonly Record<string, string>[]) {
  for (const [category, title] of checklistSheets) {
    const sheet = book.addWorksheet(title);
    addHeader(sheet, checklistHeaders, [8, 15, 30, 50, 10, 12, 12, 35, 35, 35, 20, 12, 12, 50]);
    for (const row of rows.filter(item => item['法规类型'] === category)) {
      sheet.addRow(checklistHeaders.map(key => row[key === '整车/部件' ? '适用整车/部件' : key] ?? ''));
    }
  }
}

export async function downloadCatalogueWorkbook(book: Workbook, prefix: string) {
  const stamp = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }).replace(/\D/g, '');
  download(new Blob([await book.xlsx.writeBuffer() as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }), prefix + '_' + stamp + '.xlsx');
}
