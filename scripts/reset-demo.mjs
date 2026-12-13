#!/usr/bin/env node
// TUTUR · reset data demo (khusus admin).
//
// Menghapus keluarga beserta anggota, cerita, dan file suaranya di bucket "voice-notes".
// Dijalankan dari laptop admin dengan kunci rahasia Supabase (service role / secret key).
// Kunci itu TIDAK pernah masuk ke aplikasi: namanya sengaja tanpa awalan VITE_.
//
//   npm run admin:reset                 → tampilkan daftar, ketik HAPUS untuk menghapus semua
//   npm run admin:reset -- --dry-run    → hanya tampilkan apa yang akan dihapus
//   npm run admin:reset -- --keep 3     → simpan 3 keluarga terbaru, hapus sisanya
//   npm run admin:reset -- --yes        → tanpa konfirmasi (hati-hati)
//
// Kunci dibaca dari variabel lingkungan atau .env.local:
//   VITE_SUPABASE_URL=...            (sudah ada)
//   SUPABASE_SERVICE_ROLE_KEY=...    (Supabase → Project Settings → API Keys → secret / service_role)

import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { createClient } from '@supabase/supabase-js';

const BUCKET = 'voice-notes';
const CHUNK = 100;

function readEnvLocal() {
  try {
    const text = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
    const env = {};
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
    return env;
  } catch {
    return {};
  }
}

function parseArgs(argv) {
  const args = { dryRun: false, yes: false, keep: 0 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') args.dryRun = true;
    else if (a === '--yes' || a === '-y') args.yes = true;
    else if (a === '--keep') args.keep = Math.max(0, Number.parseInt(argv[++i] ?? '0', 10) || 0);
    else if (a === '--help' || a === '-h') args.help = true;
    else throw new Error(`Argumen tidak dikenal: ${a}`);
  }
  return args;
}

const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

async function selectAll(db, table, columns) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(columns).range(from, from + 999);
    if (error) throw new Error(`Gagal membaca ${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

/** Isi satu folder bucket. Supabase menandai subfolder dengan id = null. */
async function listItems(db, folder) {
  const items = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(BUCKET).list(folder, { limit: 1000, offset });
    if (error) throw new Error(`Gagal membaca folder ${folder || '/'}: ${error.message}`);
    items.push(...data);
    if (data.length < 1000) return items;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 15).join('\n').replace(/^\/\/ ?/gm, ''));
    return;
  }

  const fileEnv = readEnvLocal();
  const url = process.env.VITE_SUPABASE_URL || fileEnv.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || fileEnv.SUPABASE_SERVICE_ROLE_KEY;
  if (!url) throw new Error('VITE_SUPABASE_URL tidak ditemukan (di .env.local).');
  if (!key) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY belum diisi.\n' +
        'Ambil dari Supabase → Project Settings → API Keys (secret / service_role),\n' +
        'lalu tambahkan baris ini ke .env.local:\n  SUPABASE_SERVICE_ROLE_KEY=...'
    );
  }

  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const [families, participants, stories] = await Promise.all([
    selectAll(db, 'families', 'id, family_name, created_at'),
    selectAll(db, 'participants', 'id, family_id'),
    selectAll(db, 'voice_stories', 'id, family_id'),
  ]);

  const count = (rows, familyId) => rows.filter((r) => r.family_id === familyId).length;
  families.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))); // terbaru dulu
  const kept = families.slice(0, args.keep);
  const doomed = families.slice(args.keep);

  console.log(`\nTUTUR · ${families.length} keluarga, ${participants.length} anggota, ${stories.length} cerita di database.\n`);
  for (const f of families) {
    const mark = kept.includes(f) ? 'simpan' : 'HAPUS ';
    console.log(`  [${mark}] ${f.family_name.padEnd(26)} ${String(count(participants, f.id)).padStart(3)} anggota  ${String(count(stories, f.id)).padStart(3)} cerita`);
  }

  const doomedIds = new Set(doomed.map((f) => f.id));
  const keptIds = new Set(kept.map((f) => f.id));
  // Folder audio: milik keluarga yang dihapus, plus folder yatim (keluarganya sudah tidak ada).
  const rootFolders = (await listItems(db, '')).filter((item) => item.id === null).map((item) => item.name);
  const folders = rootFolders.filter((name) => !keptIds.has(name));
  const orphanFolders = folders.filter((name) => !doomedIds.has(name));

  const doomedParticipants = participants.filter((p) => doomedIds.has(p.family_id)).length;
  const doomedStories = stories.filter((s) => doomedIds.has(s.family_id)).length;
  console.log(
    `\nAkan dihapus: ${doomed.length} keluarga, ${doomedParticipants} anggota, ${doomedStories} cerita, ` +
      `file suara di ${folders.length} folder${orphanFolders.length ? ` (${orphanFolders.length} folder yatim)` : ''}.`
  );

  if (doomed.length === 0 && folders.length === 0) {
    console.log('Tidak ada yang perlu dihapus.');
    return;
  }
  if (args.dryRun) {
    console.log('(--dry-run: tidak ada yang dihapus)');
    return;
  }
  if (!args.yes) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question('Ketik HAPUS untuk melanjutkan: ');
    rl.close();
    if (answer.trim() !== 'HAPUS') {
      console.log('Dibatalkan. Tidak ada yang dihapus.');
      return;
    }
  }

  // 1. File suara (lewat Storage API; SQL tidak boleh menghapus isi storage langsung).
  let files = 0;
  for (const folder of folders) {
    const paths = (await listItems(db, folder)).filter((item) => item.id !== null).map((item) => `${folder}/${item.name}`);
    for (const part of chunks(paths, CHUNK)) {
      const { error } = await db.storage.from(BUCKET).remove(part);
      if (error) throw new Error(`Gagal menghapus file suara di ${folder}: ${error.message}`);
      files += part.length;
    }
  }

  // 2. Baris database: cerita → anggota → keluarga (urutan aman untuk foreign key).
  const ids = [...doomedIds];
  for (const [table, column] of [['voice_stories', 'family_id'], ['participants', 'family_id'], ['families', 'id']]) {
    for (const part of chunks(ids, CHUNK)) {
      const { error } = await db.from(table).delete().in(column, part);
      if (error) throw new Error(`Gagal menghapus ${table}: ${error.message}`);
    }
  }

  console.log(`\nSelesai: ${doomed.length} keluarga, ${doomedParticipants} anggota, ${doomedStories} cerita, ${files} file suara dihapus.`);
  console.log('Layar QR dan Pohon Tutur akan ikut diperbarui dalam beberapa detik.');
}

main().catch((err) => {
  console.error(`\n✗ ${err.message}`);
  process.exitCode = 1;
});
