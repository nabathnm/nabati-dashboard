export interface NoteTemplate {
  id: string;
  label: string;
  title: string;
  icon: string;
  markdown: string;
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: "meeting",
    label: "Rapat",
    title: "Catatan rapat",
    icon: "📋",
    markdown: `**Tanggal:**

**Peserta:**

## Agenda

1. 

## Keputusan

- 

## Tindak lanjut

- [ ] 
`,
  },
  {
    id: "lecture",
    label: "Kuliah",
    title: "Catatan kuliah",
    icon: "📚",
    markdown: `**Mata kuliah:**

**Dosen:**

## Materi

- 

## Rangkuman

> 

## Perlu dipelajari lagi

- [ ] 
`,
  },
  {
    id: "project",
    label: "Project",
    title: "Rencana project",
    icon: "🛠️",
    markdown: `## Tujuan

## Ruang lingkup

- 

## Tahapan

- [ ] Rancangan
- [ ] Pengerjaan
- [ ] Pengujian

## Risiko

- 
`,
  },
];
