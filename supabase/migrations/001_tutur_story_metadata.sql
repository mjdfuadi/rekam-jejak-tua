-- TUTUR: metadata cerita untuk Linimasa dan Pelajaran hidup.
-- Jalankan sekali di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.

alter table voice_stories add column if not exists event_year int;          -- tahun kejadian (dekade, mis. 1970 = "1970an", atau tahun tepat)
alter table voice_stories add column if not exists tag text;                -- id chip: masa-kecil, sabar, ...
alter table voice_stories add column if not exists summary text;            -- pelajaran satu kalimat, ditulis keluarga
alter table voice_stories add column if not exists summary_confirmed boolean not null default false; -- sudah diperiksa Eyang
