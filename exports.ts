import autoTable from "jspdf-autotable";
import { jsPDF } from "jspdf";

/* CSV — UTF-8 with BOM so Excel / Google Sheets read Bangla correctly. */

export function toCSV(header: string[], rows: (string | number)[][]): string {
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return (
    "\uFEFF" +
    [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
  );
}

export function downloadFile(
  filename: string,
  content: string,
  mime = "text/csv;charset=utf-8;",
) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadCSV(
  filename: string,
  header: string[],
  rows: (string | number)[][],
) {
  downloadFile(filename, toCSV(header, rows));
}

/* PDF — jsPDF + autoTable. Standard fonts are Latin-only, so the PDF is
   rendered in ASCII; the CSV keeps the original Bangla text.            */

const ascii = (v: string | number) =>
  String(v ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[^\u0020-\u007e]/g, "")
    .replace(/\s+/g, " ")
    .trim() || "-";

export function exportPDF(opts: {
  title: string;
  subtitle: string;
  head: string[];
  body: (string | number)[][];
  filename: string;
  foot?: string;
}) {
  const landscape = opts.head.length > 6;
  const doc = new jsPDF({
    orientation: landscape ? "landscape" : "portrait",
    unit: "pt",
    format: "a4",
  });
  const width = doc.internal.pageSize.getWidth();

  doc.setDrawColor(23, 27, 24);
  doc.setLineWidth(2);
  doc.line(36, 44, width - 36, 44);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(12, 80, 73);
  doc.text(ascii(opts.title), 36, 36);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(92, 97, 90);
  doc.text(ascii(opts.subtitle), 36, 62);
  doc.text(
    `Generated ${new Date().toISOString().slice(0, 16).replace("T", " ")}`,
    width - 36,
    62,
    { align: "right" },
  );

  autoTable(doc, {
    head: [opts.head.map(ascii)],
    body: opts.body.map((r) => r.map(ascii)),
    startY: 76,
    margin: { left: 36, right: 36, bottom: 46 },
    styles: {
      font: "helvetica",
      fontSize: 7.5,
      cellPadding: 4,
      textColor: [23, 27, 24],
      lineColor: [207, 200, 180],
      lineWidth: 0.5,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [12, 80, 73],
      textColor: [244, 240, 228],
      fontStyle: "bold",
      fontSize: 7,
      cellPadding: 5,
    },
    alternateRowStyles: { fillColor: [244, 240, 228] },
    didDrawPage: () => {
      const h = doc.internal.pageSize.getHeight();
      doc.setFontSize(7);
      doc.setTextColor(140, 136, 124);
      doc.text(
        ascii(
          opts.foot ??
            "Mirpur Stock Desk — internal store ledger. Bangla text is preserved in the CSV export.",
        ),
        36,
        h - 22,
      );
    },
  });

  doc.save(opts.filename);
}
