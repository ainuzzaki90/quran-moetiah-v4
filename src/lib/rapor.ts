import { UMMI_RUBRIK } from './helpers';

function escapeHtml(v: any): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c] as string));
}

function avgN(arr: any[]): number {
  const ns = arr.map((r) => Number(r.nilai)).filter((n) => !isNaN(n) && n > 0);
  return ns.length ? Math.round((ns.reduce((a, b) => a + b, 0) / ns.length) * 10) / 10 : 0;
}
function avgF(arr: any[], f: string): number {
  const ns = arr.map((r) => Number(r[f])).filter((n) => !isNaN(n) && n > 0);
  return ns.length ? Math.round((ns.reduce((a, b) => a + b, 0) / ns.length) * 10) / 10 : 0;
}
function predUmum(n: number): string {
  if (n >= 90) return 'Jayyid Jiddan';
  if (n >= 80) return 'Jayyid';
  if (n >= 70) return 'Maqbul';
  return 'Dhoif';
}

function generateCatatan(d: any, byJ: Record<string, any[]>, hariHadir: number, periodeLabel: string): string {
  const nama = String(d.nama).split(' ')[0];
  const avg = d.rata_nilai;
  const total = d.total_setoran;

  const predMap = avg >= 90 ? ['sangat baik', 'Jayyid Jiddan', 'mempertahankan dan terus meningkatkan kualitas bacaan']
    : avg >= 80 ? ['baik', 'Jayyid', 'terus berlatih agar mencapai predikat Jayyid Jiddan']
    : avg >= 70 ? ['cukup', 'Maqbul', 'meningkatkan intensitas latihan dan memperbanyak murojaah']
    : ['perlu perhatian', 'Dhoif', 'meningkatkan frekuensi setoran dan bimbingan intensif'];

  const aktifKet = hariHadir >= 20 ? 'sangat aktif mengikuti kegiatan setoran'
    : hariHadir >= 15 ? 'cukup aktif mengikuti kegiatan setoran'
    : hariHadir >= 8 ? 'hadir cukup, namun perlu ditingkatkan keaktifannya'
    : 'perlu ditingkatkan kehadirannya dalam kegiatan setoran';

  const kalimatJenis: string[] = [];
  const haf = byJ['Hafalan Baru'], mur = byJ['Murojaah'], til = byJ['Tilawah'];
  if (haf.length) {
    const av = avgN(haf);
    kalimatJenis.push(`hafalan baru ${av >= 85 ? 'menunjukkan hasil yang memuaskan' : 'masih perlu ditingkatkan'} dengan rata-rata nilai ${av}`);
  }
  if (mur.length) {
    const av = avgN(mur);
    kalimatJenis.push(`murojaah berjalan ${av >= 85 ? 'dengan baik dan lancar' : 'cukup lancar namun perlu penguatan'} (rata-rata ${av})`);
  }
  if (til.length) {
    const av = avgN(til);
    kalimatJenis.push(`tilawah ${av >= 85 ? 'sudah baik' : 'perlu diperbaiki'} dengan rata-rata nilai ${av}`);
  }

  let ummiKet = '';
  const ummiRows = byJ['Setoran Metode Ummi'];
  if (ummiRows.length) {
    const hh = ummiRows.map((r) => [Number(r.halaman_mulai) || 0, Number(r.halaman_selesai) || 0]).filter((h) => h[0] || h[1]);
    const halAwal = hh.length ? Math.min(...hh.map((h) => h[0])) : null;
    const halAkhir = hh.length ? Math.max(...hh.map((h) => h[1])) : null;
    const avU = avgN(ummiRows);
    const naik = halAwal && halAkhir && halAkhir > halAwal;
    ummiKet = `Pada penilaian Metode Ummi, Ananda ${naik ? `berhasil menyelesaikan halaman ${halAwal} hingga ${halAkhir}` : `telah mengikuti penilaian Metode Ummi`} dengan rata-rata nilai ${avU} (${avU >= 85 ? 'sangat baik' : avU >= 75 ? 'baik' : 'perlu penguatan'}). `;
  }

  const jenisKet = kalimatJenis.length ? `Untuk jenis setoran lainnya: ${kalimatJenis.join('; ')}. ` : '';

  return `Ananda ${nama} ${aktifKet} pada ${periodeLabel} dengan total ${total} setoran dan rata-rata nilai ${avg} (predikat: ${predMap[1]}). ${ummiKet}${jenisKet}Secara keseluruhan perkembangan Ananda ${predMap[0]}, dan diharapkan untuk ${predMap[2]}.`;
}

/** Daftar guru untuk kolom tanda tangan: satu kolom per guru (unik); label halaqah hanya bila ada 2+ guru. */
function daftarGuruTtd(d: any): { label: string; nama: string }[] {
  const rh: any[] = d.ringkasan_halaqah || [];
  const uniq: { nama: string; halaqah: string[] }[] = [];
  rh.forEach((h) => {
    const nama = String(h.guru_nama || '').trim();
    if (!nama || nama === '-') return;
    const hal = String(h.halaqah_nama || '').replace(/^Halaqah\s+/i, '').trim();
    const ada = uniq.find((u) => u.nama.toLowerCase() === nama.toLowerCase());
    if (ada) { if (hal) ada.halaqah.push(hal); } else uniq.push({ nama, halaqah: hal ? [hal] : [] });
  });
  if (uniq.length === 0) return [{ label: '', nama: String(d.penyimak_nama || '').trim() }];
  if (uniq.length === 1) return [{ label: '', nama: uniq[0].nama }];
  return uniq.map((u) => ({ label: u.halaqah.length ? `Halaqah ${u.halaqah.join(' & ')}` : '', nama: u.nama }));
}

export function buildRaporHtml(
  d: any,
  meta: { periodeLabel: string; periodeRangLabel: string; tahunAjaranLabel: string; kepalaSekolah?: string }
): string {
  const kepalaSekolah = (meta.kepalaSekolah || '').trim() || 'Farid Misbahul Fikri, S.Pd., M.Pd., Gr.';
  const now = new Date();
  const BN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const tglCetak = `Blora, ${now.getDate()} ${BN[now.getMonth()]} ${now.getFullYear()}`;
  const guruNama = d.penyimak_nama || '..............................';

  const jenisAll = ['Setoran Metode Ummi', 'Hafalan Baru', 'Murojaah', 'Tilawah'];
  const byJ: Record<string, any[]> = {};
  jenisAll.forEach((j) => { byJ[j] = (d.detail || []).filter((r: any) => r.jenis === j); });

  const hariHadir = new Set((d.detail || []).map((r: any) => String(r.tanggal || '').split('T')[0]).filter(Boolean)).size;

  const rh: any[] = d.ringkasan_halaqah || [];
  const halaqahBlock = rh.length > 1 ? `
      <section class="rp-block"><div class="rp-sec">Ringkasan per Halaqah</div>
      <table class="rp-table">
        <thead><tr>
          <th style="text-align:left;">Halaqah</th><th style="text-align:left;">Guru Pengampu</th>
          <th>Setoran</th><th>Rata-rata Nilai</th><th>Kehadiran</th>
        </tr></thead>
        <tbody>${rh.map((h) => `<tr>
          <td style="text-align:left;">${escapeHtml(h.halaqah_nama)}</td>
          <td style="text-align:left;">${escapeHtml(h.guru_nama || '-')}</td>
          <td>${h.total_setoran}</td>
          <td>${h.total_setoran ? h.rata_nilai : '-'}</td>
          <td>${h.total_presensi ? h.hadir + '/' + h.total_presensi : '-'}</td>
        </tr>`).join('')}</tbody>
      </table></section>
  ` : '';

  const ummiRows = byJ['Setoran Metode Ummi'];
  let ummiBlock = '';
  if (ummiRows.length) {
    const hh = ummiRows.map((r) => [Number(r.halaman_mulai) || 0, Number(r.halaman_selesai) || 0]).filter((h) => h[0] || h[1]);
    const halAwal = hh.length ? Math.min(...hh.map((h) => h[0])) : '—';
    const halAkhir = hh.length ? Math.max(...hh.map((h) => h[1])) : '—';
    const pFreq: Record<string, number> = {};
    ummiRows.forEach((r) => { if (r.predikat) pFreq[r.predikat] = (pFreq[r.predikat] || 0) + 1; });
    const topP = Object.keys(pFreq).sort((a, b) => pFreq[b] - pFreq[a])[0] || '—';
    const errs = ummiRows.map((r) => {
      const g = UMMI_RUBRIK.find((x) => x.kode === r.predikat || x.label.startsWith(r.predikat || '###'));
      return g ? g.kesalahan : null;
    }).filter((x) => x !== null) as number[];
    const avgErr = errs.length ? Math.round((errs.reduce((a, b) => a + b, 0) / errs.length) * 10) / 10 : '—';
    ummiBlock = `
      <section class="rp-block"><div class="rp-sec">Penilaian Metode Ummi (Per Halaman)</div>
      <div class="rp-ummi-box">
        <div class="rp-ummi-grid">
          <div class="item"><div class="v">Hal. ${halAwal} → ${halAkhir}</div><div class="l">Progres Halaman</div></div>
          <div class="item"><div class="v">${avgN(ummiRows)}</div><div class="l">Rata-rata Nilai</div></div>
          <div class="item"><div class="v">${topP}</div><div class="l">Nilai Terbanyak</div></div>
          <div class="item"><div class="v">${avgErr}</div><div class="l">Rata-rata Kesalahan</div></div>
        </div>
      </div></section>`;
  }

  const badgeCls: Record<string, string> = { 'Setoran Metode Ummi': 'b-ummi', 'Hafalan Baru': 'b-hafalan', 'Murojaah': 'b-murajaah', 'Tilawah': 'b-tilawah' };
  const tabelRows = jenisAll.filter((j) => byJ[j].length).map((j) => {
    const rows = byJ[j], isUmmi = j === 'Setoran Metode Ummi';
    const aTajwid = avgF(rows, 'nilai_tajwid');
    const aMakharij = avgF(rows, 'nilai_makharij') || avgF(rows, 'nilai_fashohah');
    const aKetepatan = avgF(rows, 'nilai_ketepatan');
    const aKelancaran = avgF(rows, 'nilai_kelancaran');
    const showT = isUmmi || !aTajwid ? '—' : aTajwid;
    const showF = isUmmi || !aMakharij ? '—' : aMakharij;
    const showK = isUmmi || !aKelancaran ? '—' : aKelancaran;
    const showE = isUmmi || !aKetepatan ? '—' : aKetepatan;
    const av = avgN(rows); // nilai akhir tiap setoran sudah memuat bobot aspek
    return `<tr>
      <td><span class="tf-badge ${badgeCls[j]}">${j}</span></td>
      <td>${rows.length}</td><td>${av}</td><td>${predUmum(av)}</td>
      <td>${showF}</td><td>${showT}</td><td>${showK}</td><td>${showE}</td>
    </tr>`;
  }).join('');

  const barColors: Record<string, string> = { 'Setoran Metode Ummi': '#7c3aed', 'Hafalan Baru': '#0369a1', 'Murojaah': '#b96d12', 'Tilawah': '#1d5d96' };
  const bars = jenisAll.filter((j) => byJ[j].length).map((j) => {
    const v = avgN(byJ[j]), c = barColors[j];
    return `<div class="rp-prog-row">
      <span class="nm" style="color:${c};font-weight:700;">${j}</span>
      <div class="track"><div class="fill" style="width:${v}%;background:${c};"></div></div>
      <span class="num" style="color:${c};">${v}</span>
    </div>`;
  }).join('');

  const guruTtd = daftarGuruTtd(d);
  const catatanText = generateCatatan(d, byJ, hariHadir, meta.periodeLabel);

  return `
    <div class="tf-rapor-a4">
      <div class="rp-kop">
        <div class="rp-kop-logo"><img src="/assets/logo.png" alt="Logo SMP Islam Moetiah"></div>
        <div class="rp-kop-teks">
          <p class="t1">YAYASAN ENCIK MOETIAH MOELJONO</p>
          <p class="t2">SEKOLAH MENENGAH PERTAMA ISLAM MOETIAH</p>
          <p class="t3">Alamat: Jl. Gunung Lawu Lorong I Nomor 20 Sawahan, Kelurahan Tempelan, Kecamatan Blora<br>
            Kabupaten Blora, Provinsi Jawa Tengah, Kode Pos: 58211, Email: smpIslammoetiah@gmail.com
            &nbsp; Website: yayasanmoetiah.org &nbsp; Telephone: 0851 2103 8591
          </p>
        </div>
      </div>

      <div class="rp-judul">
        <h1>Rapor Perkembangan Pembelajaran Al-Qur'an</h1>
        <p>${meta.tahunAjaranLabel}</p>
      </div>

      <div class="rp-info-box">
        <div class="rp-info-grid">
          <div class="row"><span class="lbl">Nama Siswa</span><span class="col">:</span><span class="val">${escapeHtml(d.nama)}</span></div>
          <div class="row"><span class="lbl">Kelas</span><span class="col">:</span><span class="val">${escapeHtml(d.kelas_nama)}</span></div>
          <div class="row"><span class="lbl">NIS</span><span class="col">:</span><span class="val">${escapeHtml(d.nis)}</span></div>
          <div class="row"><span class="lbl">Level / Jilid Ummi</span><span class="col">:</span><span class="val">${escapeHtml(d.level_ummi)}</span></div>
          <div class="row"><span class="lbl">Halaman Terakhir</span><span class="col">:</span><span class="val">${escapeHtml(d.halaman_terakhir || '-')}</span></div>
          <div class="row"><span class="lbl">Surah Terakhir</span><span class="col">:</span><span class="val">${escapeHtml(d.surah_terakhir || '-')}</span></div>
          <div class="row"><span class="lbl">Guru Pengampu</span><span class="col">:</span><span class="val">${escapeHtml(guruNama)}</span></div>
          <div class="row"><span class="lbl">Periode</span><span class="col">:</span><span class="val">${meta.periodeRangLabel}</span></div>
        </div>
      </div>

      <section class="rp-block"><div class="rp-sec">Ringkasan Setoran Semester</div>
      <div class="rp-cards">
        <div class="rp-card rp-c1"><div class="v">${d.total_setoran}</div><div class="l">Total Setoran</div></div>
        <div class="rp-card rp-c2"><div class="v">${d.rata_nilai}</div><div class="l">Rata-rata Nilai</div></div>
        <div class="rp-card rp-c3"><div class="v">${hariHadir}</div><div class="l">Hari Hadir Setoran</div></div>
        <div class="rp-card rp-c4"><div class="v">${predUmum(d.rata_nilai)}</div><div class="l">Predikat Umum</div></div>
      </div></section>

      ${ummiBlock}

      <section class="rp-block"><div class="rp-sec">Ringkasan per Jenis Setoran</div>
      <table class="rp-table">
        <thead><tr>
          <th style="text-align:left;">Jenis Setoran</th>
          <th>Jumlah</th><th>Rata-rata Nilai</th><th>Predikat</th>
          <th>Makharij</th><th>Tajwid</th><th>Kelancaran</th><th>Ketepatan</th>
        </tr></thead>
        <tbody>${tabelRows || '<tr><td colspan="8" style="text-align:center;">Tidak ada data.</td></tr>'}</tbody>
      </table></section>

      <section class="rp-block"><div class="rp-sec">Grafik Rata-rata Nilai per Jenis</div>
      <div class="rp-bars">${bars}</div></section>

      ${halaqahBlock}

      <section class="rp-block rp-end">
        <div class="rp-sec">Catatan Guru Pengampu</div>
        <div class="rp-catatan">${escapeHtml(catatanText)}</div>

        <div class="rp-ttd">
          <div class="rp-ttd-row" style="grid-template-columns:.9fr 1.5fr repeat(${guruTtd.length || 1},1.2fr);">
            <div class="rp-ttd-date" style="grid-column:3 / span ${guruTtd.length || 1};">${tglCetak}</div>
            <div class="rp-ttd-col rp-ttd-ortu">
              <span class="rp-ttd-l1">Orang Tua/Wali</span><span class="rp-ttd-l2">&nbsp;</span>
              <div class="rp-ttd-space"></div>
              <span class="rp-ttd-dots">..................................</span>
            </div>
            <div class="rp-ttd-col rp-ttd-kepsek">
              <span class="rp-ttd-l1">Mengetahui,</span><span class="rp-ttd-l2">Kepala Sekolah</span>
              <div class="rp-ttd-space"></div>
              <span class="rp-ttd-name">${escapeHtml(kepalaSekolah)}</span>
            </div>
            ${guruTtd.map((g) => `<div class="rp-ttd-col rp-ttd-guru">
              <span class="rp-ttd-l1">Guru Pengampu</span><span class="rp-ttd-l2">${g.label ? escapeHtml(g.label) : '&nbsp;'}</span>
              <div class="rp-ttd-space"></div>
              <span class="rp-ttd-name">${g.nama ? escapeHtml(g.nama) : '..................................'}</span>
            </div>`).join('')}
          </div>
        </div>
      </section>

      <div class="rp-footer">Dicetak otomatis oleh Sistem Tahfiz SMP Islam Moetiah &mdash; Rapor merupakan rekap ringkas per periode.</div>
    </div>
  `;
}
