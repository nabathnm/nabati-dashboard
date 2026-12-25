import { en } from "@blocknote/core/locales";

const GROUPS: Record<string, string> = {
  Headings: "Judul",
  Subheadings: "Judul kecil",
  "Basic blocks": "Blok dasar",
  Advanced: "Lanjutan",
  Media: "Media",
  Others: "Lainnya",
};

const SLASH_ITEMS: Record<string, [title: string, subtext: string]> = {
  heading: ["Judul 1", "Judul bagian besar"],
  heading_2: ["Judul 2", "Judul bagian"],
  heading_3: ["Judul 3", "Judul subbagian"],
  heading_4: ["Judul 4", "Judul kecil"],
  heading_5: ["Judul 5", "Judul lebih kecil"],
  heading_6: ["Judul 6", "Judul paling kecil"],
  toggle_heading: ["Judul lipat 1", "Judul besar yang bisa dilipat"],
  toggle_heading_2: ["Judul lipat 2", "Judul bagian yang bisa dilipat"],
  toggle_heading_3: ["Judul lipat 3", "Judul subbagian yang bisa dilipat"],
  quote: ["Kutipan", "Kutipan atau cuplikan"],
  toggle_list: ["Daftar lipat", "Isi bisa dibuka dan ditutup"],
  numbered_list: ["Daftar bernomor", "Daftar berurutan"],
  bullet_list: ["Daftar poin", "Daftar tanpa urutan"],
  check_list: ["Daftar centang", "Daftar dengan kotak centang"],
  paragraph: ["Teks", "Paragraf biasa"],
  code_block: ["Kode", "Potongan kode program"],
  table: ["Tabel", "Tabel yang bisa diedit"],
  image: ["Gambar", "Unggah gambar atau pakai URL"],
  emoji: ["Emoji", "Cari dan sisipkan emoji"],
  divider: ["Garis pemisah", "Pisahkan bagian catatan"],
};

const slashMenu = Object.fromEntries(
  Object.entries(en.slash_menu).map(([key, item]) => {
    const [title, subtext] = SLASH_ITEMS[key] ?? [item.title, item.subtext];
    return [
      key,
      {
        ...item,
        title,
        subtext,
        // Istilah Inggris tetap bisa dicari.
        aliases: [...item.aliases, item.title.toLowerCase()],
        group: GROUPS[item.group] ?? item.group,
      },
    ];
  })
) as typeof en.slash_menu;

const toolbar = en.formatting_toolbar;

export const editorDictionary: typeof en = {
  ...en,
  slash_menu: slashMenu,
  placeholders: {
    ...en.placeholders,
    default: "Tulis sesuatu, atau ketik / untuk pilihan blok",
    heading: "Judul",
    toggleListItem: "Daftar lipat",
    bulletListItem: "Daftar",
    numberedListItem: "Daftar",
    checkListItem: "Daftar",
  },
  side_menu: { add_block_label: "Tambah blok", drag_handle_label: "Buka menu blok" },
  drag_handle: {
    ...en.drag_handle,
    delete_menuitem: "Hapus",
    colors_menuitem: "Warna",
    header_row_menuitem: "Baris judul",
    header_column_menuitem: "Kolom judul",
  },
  suggestion_menu: { ...en.suggestion_menu, no_items_title: "Tidak ada blok yang cocok" },
  toggle_blocks: {
    ...en.toggle_blocks,
    add_block_button: "Masih kosong. Klik untuk menambah blok.",
    toggle_button: "Buka atau tutup",
  },
  formatting_toolbar: {
    ...toolbar,
    bold: { ...toolbar.bold, tooltip: "Tebal" },
    italic: { ...toolbar.italic, tooltip: "Miring" },
    underline: { ...toolbar.underline, tooltip: "Garis bawah" },
    strike: { ...toolbar.strike, tooltip: "Coret" },
    code: { ...toolbar.code, tooltip: "Kode" },
    colors: { ...toolbar.colors, tooltip: "Warna" },
    link: { ...toolbar.link, tooltip: "Buat tautan" },
    nest: { ...toolbar.nest, tooltip: "Masukkan ke dalam" },
    unnest: { ...toolbar.unnest, tooltip: "Keluarkan" },
    file_caption: { tooltip: "Ubah keterangan", input_placeholder: "Keterangan gambar" },
    file_replace: { tooltip: { ...toolbar.file_replace.tooltip, image: "Ganti gambar" } },
    file_rename: {
      tooltip: { ...toolbar.file_rename.tooltip, image: "Teks alternatif" },
      input_placeholder: {
        ...toolbar.file_rename.input_placeholder,
        image: "Teks alternatif",
      },
    },
    file_download: {
      tooltip: { ...toolbar.file_download.tooltip, image: "Unduh gambar" },
    },
    file_delete: { tooltip: { ...toolbar.file_delete.tooltip, image: "Hapus gambar" } },
    align_left: { ...toolbar.align_left, tooltip: "Rata kiri" },
    align_center: { ...toolbar.align_center, tooltip: "Rata tengah" },
    align_right: { ...toolbar.align_right, tooltip: "Rata kanan" },
  },
  link_toolbar: {
    ...en.link_toolbar,
    delete: { tooltip: "Hapus tautan" },
    edit: { text: "Ubah tautan", tooltip: "Ubah" },
    open: { tooltip: "Buka di tab baru" },
    form: { title_placeholder: "Teks tautan", url_placeholder: "URL" },
  },
  file_panel: {
    ...en.file_panel,
    upload: {
      ...en.file_panel.upload,
      title: "Unggah",
      file_placeholder: {
        ...en.file_panel.upload.file_placeholder,
        image: "Pilih gambar",
      },
      upload_error: "Gambar gagal diunggah.",
    },
    embed: {
      ...en.file_panel.embed,
      title: "Dari URL",
      embed_button: { ...en.file_panel.embed.embed_button, image: "Sisipkan gambar" },
      url_placeholder: "Tempel URL gambar",
    },
  },
  file_blocks: {
    ...en.file_blocks,
    add_button_text: { ...en.file_blocks.add_button_text, image: "Tambah gambar" },
  },
  color_picker: {
    ...en.color_picker,
    text_title: "Teks",
    background_title: "Latar",
    colors: {
      ...en.color_picker.colors,
      default: "Otomatis",
      gray: "Abu-abu",
      brown: "Cokelat",
      red: "Merah",
      orange: "Oranye",
      yellow: "Kuning",
      green: "Hijau",
      blue: "Biru",
      purple: "Ungu",
      pink: "Merah muda",
    },
  },
  table_handle: {
    ...en.table_handle,
    delete_column_menuitem: "Hapus kolom",
    delete_row_menuitem: "Hapus baris",
    add_left_menuitem: "Tambah kolom di kiri",
    add_right_menuitem: "Tambah kolom di kanan",
    add_above_menuitem: "Tambah baris di atas",
    add_below_menuitem: "Tambah baris di bawah",
    background_color_menuitem: "Warna latar",
  },
};
