import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } from 'docx';
import { saveAs } from 'file-saver';
import type { ConsultationRecord } from '../types';

/**
 * 将咨询记录导出为标准 Word (.docx) 文档
 */
export async function exportRecordsToWord(records: ConsultationRecord[], filename?: string): Promise<void> {
  const children: Paragraph[] = [
    new Paragraph({
      text: '邢台市社区人社便民服务咨询记录汇总',
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 360 },
      children: [
        new TextRun({
          text: `导出时间：${new Date().toLocaleString('zh-CN')}    共 ${records.length} 条记录（个人隐私信息已自动隐藏保护）`,
          size: 20,
          color: '476582',
        }),
      ],
    }),
  ];

  records.forEach((rec, idx) => {
    children.push(
      new Paragraph({
        spacing: { before: 240, after: 100 },
        border: {
          bottom: { color: 'C4DAEE', space: 4, style: BorderStyle.SINGLE, size: 6 },
        },
        children: [
          new TextRun({
            text: `${idx + 1}. 记录编号：${rec.code}    时间：${rec.createdAt}    站点：${rec.stationName}`,
            bold: true,
            size: 22,
            color: '1558A0',
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: '咨询问题：', bold: true, size: 21 }),
          new TextRun({ text: rec.question, size: 21 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: '政策答复：', bold: true, size: 21 }),
          new TextRun({ text: rec.answer, size: 21 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 160 },
        children: [
          new TextRun({ text: '官方依据：', bold: true, size: 20, color: '3D5E7E' }),
          new TextRun({
            text: rec.citationDocNo
              ? `${rec.citationTitle || ''}（${rec.citationDocNo}）`
              : '邢台市现行人社便民业务规则',
            size: 20,
            color: '3D5E7E',
          }),
          new TextRun({ text: `    [${rec.maskedPrivacyTag}]`, size: 19, color: '15803D' }),
        ],
      })
    );
  });

  const doc = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  const d = new Date();
  const defaultName = `邢台社区人社咨询记录汇总_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}.docx`;
  saveAs(blob, filename || defaultName);
}
