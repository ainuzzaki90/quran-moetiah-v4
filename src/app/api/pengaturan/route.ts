import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getToken, jsonOk, withErrorHandling } from '@/lib/api-helpers';
import { getPengaturan } from '@/lib/pengaturan';
import { logAudit, bedaField } from '@/lib/audit';

// GET -> semua role boleh baca (form setoran butuh bobot untuk hitung nilai langsung)
export const GET = withErrorHandling(async (req: NextRequest) => {
  await requireAuth(getToken(req));
  return jsonOk(await getPengaturan());
});

// PUT { bobot: {makharij,tajwid,kelancaran,ketepatan}, poin_per_halaman }  (admin)
export const PUT = withErrorHandling(async (req: NextRequest) => {
  const session = await requireAuth(getToken(req));
  if (session.role !== 'admin') throw new Error('Hanya admin yang bisa mengubah pengaturan');
  const p = await req.json();
  const db = getSupabaseAdmin();
  const lama = await getPengaturan();

  if (p.bobot) {
    const b = {
      makharij: Number(p.bobot.makharij), tajwid: Number(p.bobot.tajwid),
      kelancaran: Number(p.bobot.kelancaran), ketepatan: Number(p.bobot.ketepatan),
    };
    const vals = Object.values(b);
    if (vals.some((v) => isNaN(v) || v < 0)) throw new Error('Bobot harus berupa angka 0 atau lebih');
    const total = vals.reduce((a, c) => a + c, 0);
    if (Math.round(total * 100) / 100 !== 100) throw new Error(`Total bobot harus 100% (saat ini ${total}%)`);
    const { error } = await db.from('pengaturan').upsert({ kunci: 'bobot_penilaian', nilai: b, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
  }
  if (p.poin_per_halaman !== undefined) {
    const v = Number(p.poin_per_halaman);
    if (isNaN(v) || v < 0) throw new Error('Poin per halaman harus angka 0 atau lebih');
    const { error } = await db.from('pengaturan').upsert({ kunci: 'poin_per_halaman', nilai: v, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
  }
  if (p.halaman_per_jilid) {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(p.halaman_per_jilid)) {
      const n = Number(v);
      if (isNaN(n) || n < 1 || n > 500 || !Number.isInteger(n)) throw new Error(`Jumlah halaman ${k} harus bilangan bulat 1-500`);
      out[k] = n;
    }
    const { error } = await db.from('pengaturan').upsert({ kunci: 'halaman_per_jilid', nilai: out, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
  }
  if (p.syarat_ujian) {
    const sy = {
      rata_min: Number(p.syarat_ujian.rata_min), jumlah_setoran: Number(p.syarat_ujian.jumlah_setoran),
      nilai_halaman_akhir: Number(p.syarat_ujian.nilai_halaman_akhir),
    };
    if (Object.values(sy).some((v) => isNaN(v) || v < 0 || v > 100) || sy.jumlah_setoran < 1) throw new Error('Syarat ujian tidak valid (nilai 0-100, jumlah setoran minimal 1)');
    const { error } = await db.from('pengaturan').upsert({ kunci: 'syarat_ujian', nilai: sy, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
  }
  if (p.kepala_sekolah !== undefined) {
    const ks = String(p.kepala_sekolah ?? '').replace(/\s+/g, ' ').trim();
    if (ks.length < 3 || ks.length > 120) throw new Error('Nama kepala sekolah harus 3-120 karakter');
    const { error } = await db.from('pengaturan').upsert({ kunci: 'kepala_sekolah', nilai: ks, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
  }
  const baru = await getPengaturan();
  const d = bedaField(lama as any, baru as any, ['bobot', 'poin_per_halaman', 'halaman_per_jilid', 'syarat_ujian', 'kepala_sekolah']);
  if (d.berubah) {
    const nama: Record<string, string> = { bobot: 'Bobot penilaian', poin_per_halaman: 'Poin per halaman', halaman_per_jilid: 'Halaman per jilid', syarat_ujian: 'Syarat ujian', kepala_sekolah: 'Nama kepala sekolah (rapor)' };
    await logAudit(session, { aksi: 'pengaturan.ubah', ringkasan: `Diubah: ${Object.keys(d.sebelum).map((k) => nama[k] || k).join(', ')}`, sebelum: d.sebelum, sesudah: d.sesudah });
  }
  return jsonOk();
});
