
import { jsPDF } from 'jspdf';
import { StudyNote, QuestionPaper } from '../types';

export const exportToPDF = (content: StudyNote | QuestionPaper, type: 'note' | 'paper') => {
  const doc = new jsPDF();
  const margin = 20;
  let cursorY = margin;

  // Set font size 11 as requested
  doc.setFontSize(11);
  doc.setFont('helvetica');

  const addText = (text: string, size: number = 11, bold: boolean = false) => {
    doc.setFontSize(size);
    if (bold) doc.setFont('helvetica', 'bold');
    else doc.setFont('helvetica', 'normal');

    const lines = doc.splitTextToSize(text, 170);
    lines.forEach((line: string) => {
      if (cursorY > 280) {
        doc.addPage();
        cursorY = margin;
      }
      doc.text(line, margin, cursorY);
      cursorY += (size / 2) + 1;
    });
    cursorY += 2;
  };

  if (type === 'note') {
    const note = content as StudyNote;
    addText(note.title.toUpperCase(), 16, true);
    cursorY += 5;
    note.sections.forEach(s => {
      addText(s.heading, 13, true);
      addText(s.content, 11);
      cursorY += 5;
    });
  } else {
    const paper = content as QuestionPaper;
    addText(paper.title, 16, true);
    addText(`Time: ${paper.duration} | Total Marks: ${paper.totalMarks}`, 11, true);
    cursorY += 10;

    paper.sections.forEach(sec => {
      addText(sec.name, 13, true);
      sec.questions.forEach((q, idx) => {
        addText(`${idx + 1}. ${q.question} (${q.marks} marks)`, 11);
        if (q.options) {
          q.options.forEach((opt, oIdx) => {
            addText(`   ${String.fromCharCode(97 + oIdx)}) ${opt}`, 11);
          });
        }
        cursorY += 5;
      });
    });
  }

  doc.save(`${content.title.replace(/\s+/g, '_')}.pdf`);
};
