'use client';

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// ---- Geometri halaman A4 (mm) ----
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_L = 15;
const MARGIN_R = 15;
const MARGIN_T = 12;
const MARGIN_B = 18;                       // 14mm margin + ruang footer
const CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R;   // 180mm
const CONTENT_H = PAGE_H - MARGIN_T - MARGIN_B;   // 267mm
const RENDER_W_PX = 680;                   // 180mm pada 96dpi: lebar tempat rapor dirender
const PAGE_H_PX = (CONTENT_H * RENDER_W_PX) / CONTENT_W; // tinggi isi per halaman dalam px (~1008)
const SCALE = 2.5;                         // ketajaman (~300dpi)

const FOOTER_TEXT = 'Dicetak otomatis oleh Sistem Tahfiz SMP Islam Moetiah — Rapor merupakan rekap ringkas per periode.';

/**
 * Menentukan titik awal tiap halaman (px). Halaman selalu dipotong di batas antar-bagian
 * (anak langsung .tf-rapor-a4), tidak pernah di tengah tabel/kotak/tanda tangan. Bagian yang
 * sendiri lebih tinggi dari satu halaman baru dipotong paksa.
 */
export function hitungAwalHalaman(tops: number[], bottoms: number[], tinggiHalaman: number): number[] {
  const starts = [0];
  let start = 0;
  for (let i = 0; i < tops.length; i++) {
    let guard = 0;
    while (bottoms[i] - start > tinggiHalaman + 0.5 && guard++ < 50) {
      if (tops[i] > start + 1) start = tops[i];   // pindahkan bagian ini ke halaman berikutnya
      else start += tinggiHalaman;                // bagian lebih tinggi dari halaman: potong paksa
      starts.push(start);
    }
  }
  return starts;
}

/**
 * Render satu blok HTML (hasil buildRaporHtml) ke dokumen jsPDF yang sudah ada, dengan margin
 * tetap, pemotongan halaman di batas bagian, dan footer per halaman.
 * Dipakai untuk satu siswa (1 file) maupun banyak siswa digabung (dipanggil berulang).
 */
async function renderHtmlIntoDoc(doc: jsPDF, html: string, isFirstPageOfFile: boolean) {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '0';
  container.style.width = `${RENDER_W_PX}px`;
  container.style.background = '#ffffff';
  container.innerHTML = html;
  document.body.appendChild(container);

  try {
    // gambar (logo) harus selesai dimuat sebelum difoto
    await Promise.all(Array.from(container.querySelectorAll('img')).map((img) =>
      img.complete ? Promise.resolve() : new Promise<void>((res) => { img.onload = () => res(); img.onerror = () => res(); })));

    const root = (container.querySelector('.tf-rapor-a4') as HTMLElement) || container;
    root.querySelectorAll('.rp-footer').forEach((el) => el.remove()); // footer digambar per halaman oleh jsPDF

    const base = container.getBoundingClientRect().top;
    const kids = Array.from(root.children) as HTMLElement[];
    const tops = kids.map((k) => k.getBoundingClientRect().top - base);
    const bottoms = kids.map((k) => k.getBoundingClientRect().bottom - base);
    const endY = Math.max(container.scrollHeight, ...bottoms);
    const starts = hitungAwalHalaman(tops, bottoms, PAGE_H_PX);

    const canvas = await html2canvas(container, { scale: SCALE, useCORS: true, backgroundColor: '#ffffff', width: RENDER_W_PX, windowWidth: RENDER_W_PX });
    const k = canvas.width / RENDER_W_PX; // px canvas per px CSS
    const firstIdx = doc.getNumberOfPages();
    const totalPages = starts.length;

    for (let i = 0; i < totalPages; i++) {
      const y0 = starts[i];
      const y1 = i + 1 < totalPages ? starts[i + 1] : endY;
      const hPx = Math.max(1, Math.round((y1 - y0) * k));
      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = hPx;
      const ctx = slice.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, Math.round(y0 * k), canvas.width, hPx, 0, 0, canvas.width, hPx);

      if (!(isFirstPageOfFile && i === 0)) doc.addPage();
      const hMm = (hPx / canvas.width) * CONTENT_W;
      doc.addImage(slice.toDataURL('image/jpeg', 0.93), 'JPEG', MARGIN_L, MARGIN_T, CONTENT_W, hMm);
    }

    // footer tiap halaman rapor ini (garis, keterangan, nomor halaman bila lebih dari satu)
    for (let i = 0; i < totalPages; i++) {
      doc.setPage(firstIdx + (isFirstPageOfFile ? 0 : 1) + i);
      const yLine = PAGE_H - 12.5;
      doc.setDrawColor(210);
      doc.setLineWidth(0.2);
      doc.line(MARGIN_L, yLine, PAGE_W - MARGIN_R, yLine);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(130);
      doc.text(FOOTER_TEXT, PAGE_W / 2, yLine + 4, { align: 'center' });
      if (totalPages > 1) doc.text(`Halaman ${i + 1} dari ${totalPages}`, PAGE_W - MARGIN_R, yLine + 7.5, { align: 'right' });
    }
  } finally {
    document.body.removeChild(container);
  }
}

/** Download satu file PDF untuk satu blok HTML (satu rapor siswa). */
export async function downloadPdfSingle(html: string, filename: string) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  await renderHtmlIntoDoc(doc, html, true);
  doc.save(filename);
}

/** Download satu file PDF gabungan dari banyak blok HTML (misal 1 kelas = 1 file, siswa demi siswa). */
export async function downloadPdfBundle(htmls: string[], filename: string, onProgress?: (i: number, total: number) => void) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  for (let i = 0; i < htmls.length; i++) {
    onProgress?.(i + 1, htmls.length);
    await renderHtmlIntoDoc(doc, htmls[i], i === 0);
  }
  doc.save(filename);
}
