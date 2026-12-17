
const PDFDocument = require("pdfkit");

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN");
};

const formatDuration = (days) => {
  if (days === null || days === undefined) return "N/A";

  return `${Number(days).toFixed(1)} days`;
};

const drawSectionTitle = (doc, title) => {
  doc.moveDown(1);

  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .fillColor("#1e293b")
    .text(title);

  doc.moveDown(0.5);
};

const drawInfo = (doc, label, value) => {
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor("#475569")
    .text(`${label}: `, { continued: true });

  doc
    .font("Helvetica")
    .fillColor("#0f172a")
    .text(String(value ?? "N/A"));
};

const drawTable = (doc, headers, rows, columnWidths) => {
  const startX = 45;
  const rowHeight = 30;

  const drawHeader = () => {
    let x = startX;
    const y = doc.y;

    doc.rect(
      startX,
      y,
      columnWidths.reduce((a, b) => a + b, 0),
      rowHeight
    ).fill("#1e293b");

    headers.forEach((header, index) => {
      doc
        .fillColor("#ffffff")
        .font("Helvetica-Bold")
        .fontSize(8)
        .text(
          header,
          x + 5,
          y + 9,
          {
            width: columnWidths[index] - 10,
            lineBreak: false
          }
        );

      x += columnWidths[index];
    });

    doc.y = y + rowHeight;
  };

  const drawRow = (row) => {
    const totalWidth = columnWidths.reduce((a, b) => a + b, 0);

    if (doc.y + rowHeight > doc.page.height - 55) {
      doc.addPage();
      drawHeader();
    }

    const y = doc.y;

    doc
      .rect(startX, y, totalWidth, rowHeight)
      .fill("#f8fafc");

    let x = startX;

    row.forEach((value, index) => {
      doc
        .fillColor("#334155")
        .font("Helvetica")
        .fontSize(8)
        .text(
          String(value ?? "N/A"),
          x + 5,
          y + 9,
          {
            width: columnWidths[index] - 10,
            height: 18,
            ellipsis: true
          }
        );

      x += columnWidths[index];
    });

    doc.y = y + rowHeight;

    doc
      .moveTo(startX, doc.y)
      .lineTo(startX + totalWidth, doc.y)
      .strokeColor("#e2e8f0")
      .stroke();
  };

  drawHeader();
  rows.forEach(drawRow);

  doc.moveDown(1);
};

const generateProjectHealthPdf = (res, report) => {
  const doc = new PDFDocument({
    size: "A4",
    margins: {
      top: 45,
      bottom: 45,
      left: 45,
      right: 45
    },
    bufferPages: true
  });

  const safeName = (report.projectName || "project")
    .replace(/[^a-z0-9]/gi, "_");

  res.setHeader("Content-Type", "application/pdf");

  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeName}_health_report.pdf"`
  );

  doc.pipe(res);

  // HEADER
  doc
    .font("Helvetica-Bold")
    .fontSize(21)
    .fillColor("#0f172a")
    .text("PROJECT HEALTH REPORT");

  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#64748b")
    .text(`Generated on: ${formatDate(new Date())}`);

  doc.moveDown(1);

  doc
    .moveTo(45, doc.y)
    .lineTo(550, doc.y)
    .strokeColor("#cbd5e1")
    .stroke();

  // PROJECT INFORMATION
  drawSectionTitle(doc, "1. Project Information");

  drawInfo(doc, "Project Name", report.projectName);
  drawInfo(doc, "Project Manager", report.projectManager);
  drawInfo(doc, "Start Date", formatDate(report.startDate));
  drawInfo(doc, "Due Date", formatDate(report.dueDate));
  drawInfo(doc, "Status", report.status);

  // PROGRESS SUMMARY
  drawSectionTitle(doc, "2. Progress Summary");

  drawInfo(doc, "Progress", `${report.progress ?? 0}%`);
  drawInfo(doc, "Total Tasks", report.totalTasks);
  drawInfo(doc, "Completed Tasks", report.completedTasks);
  drawInfo(doc, "Pending Tasks", report.pendingTasks);
  drawInfo(doc, "Overdue Tasks", report.overdueCount);

  // COMPLETION TIME
  drawSectionTitle(doc, "3. Completion Analysis");

  drawInfo(
    doc,
    "Average Completion Time",
    formatDuration(report.averageCompletionTime)
  );

  // MEMBER-WISE PENDING TASKS
  drawSectionTitle(doc, "4. Pending Tasks Per Member");

  const members = report.pendingPerMember || [];

  if (members.length > 0) {
    drawTable(
      doc,
      ["Member Name", "Pending Tasks"],
      members.map((member) => [
        member.name,
        member.pendingCount
      ]),
      [350, 155]
    );
  } else {
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#64748b")
      .text("No pending tasks assigned to members.");
  }

  // FOOTER
  const range = doc.bufferedPageRange();

  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#94a3b8")
      .text(
        `Project Health Report | Page ${i + 1}`,
        45,
        doc.page.height - 30,
        {
          align: "center",
          width: 505
        }
      );
  }

  doc.end();
};

module.exports = {
  generateProjectHealthPdf
};
