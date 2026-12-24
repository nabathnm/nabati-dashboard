import { toTitleCase } from "@/lib/utils";

export interface ParsedTransaction {
  amount: number;
  type: "expense" | "income";
  description: string;
  date: string;
  emailId?: string;
  source?: string;
}

function isPhoneNumber(str: string): boolean {
  const cleaned = str.replace(/[\s\-\.]/g, "");
  return /^(\+?62|0)[0-9]{8,13}$/.test(cleaned);
}

interface BriInfo {
  description: string;
  isGajian: boolean;
  transferTo?: string;
}

function parseBriBody(bodyText: string): BriInfo | null {
  const ketRegex = /Ket\.?:?\s*([^\r\n]+)/i;
  const ketMatch = bodyText.match(ketRegex);

  if (!ketMatch) return null;

  const ket = ketMatch[1].trim();

  // Check if salary transfer (KASTUM ABADI)
  if (/kastum\s*abadi/i.test(ket)) {
    const toMatch = ket.match(/\bto\s+(.+)$/i);
    const transferTo = toMatch ? toMatch[1].trim() : undefined;
    return { description: "Gajian", isGajian: true, transferTo };
  }

  // "NBMB SENDER TO RECIPIENT"
  const toMatch = ket.match(/^(.+?)\s+to\s+(.+)$/i);
  if (toMatch) {
    const recipient = toMatch[2].trim();
    return { description: ket, isGajian: false, transferTo: recipient };
  }

  const cleaned = ket.replace(/^nbmb\s+/i, "").trim();
  return { description: cleaned, isGajian: false };
}

function normalizeDescription(
  description: string,
  bodyText: string,
  type: "expense" | "income"
): string {
  if (/siapapun termasuk petugas bri/i.test(description)) {
    const briInfo = parseBriBody(bodyText);
    if (briInfo) {
      if (briInfo.isGajian) return "Gajian";
      if (type === "expense" && briInfo.transferTo) {
        return `Transfer ke ${briInfo.transferTo}`;
      }
      return briInfo.description;
    }
    return type === "income" ? "Transfer Masuk" : "Transfer Keluar";
  }

  if (/\*+\d{4}(?:\s+pada\b.*)?/i.test(description)) {
    const briInfo = parseBriBody(bodyText);
    if (briInfo?.isGajian) return "Gajian";
    if (briInfo?.description) return briInfo.description;
    return "Gajian";
  }

  return description;
}

export function parseEmail(
  subject: string,
  bodyText: string,
  emailDate: Date,
  emailId?: string
): ParsedTransaction | null {
  // 1. Amount extraction
  let amount = 0;
  const rpRegex =
    /(?:Rp|IDR|Nominal)\s*\.?\s*([0-9]+(?:[\.,][0-9]{3})*(?:[\.,][0-9]{2})?)/i;
  const matchRp = bodyText.match(rpRegex) || subject.match(rpRegex);

  if (matchRp) {
    let amtStr = matchRp[1];
    if (amtStr.endsWith(",00") || amtStr.endsWith(".00")) {
      amtStr = amtStr.slice(0, -3);
    }
    amount = parseFloat(amtStr.replace(/[\.,]/g, ""));
  }

  if (!amount || isNaN(amount)) {
    const totalRegex = /Total Transaksi[\s\r\n]+([0-9]+(?:[\.,][0-9]{3})*)/i;
    const matchTotal = bodyText.match(totalRegex);
    if (matchTotal) {
      amount = parseFloat(matchTotal[1].replace(/[\.,]/g, ""));
    }
  }

  if (!amount || isNaN(amount)) return null;

  // 2. Type: expense / income
  let type: "expense" | "income" = "expense";
  const incomeKeywords = [
    "diterima",
    "masuk",
    "incoming",
    "kredit",
    "credit",
    "transfer dari",
    "receive",
    "didapat",
    "diteruskan",
    "ditambahkan",
    "cash-in",
    "cashin",
  ];
  const combinedText = (subject + " " + bodyText).toLowerCase();
  if (incomeKeywords.some(kw => new RegExp(`\\b${kw}\\b`, "i").test(combinedText))) {
    type = "income";
  }

  // 3. Description extraction
  let description = "";
  const briMerchantRegex = /Nama Merchant[ \t]*:?[ \t]*([^\r\n]+)/i;
  const briTujuanRegex =
    /Tujuan[\s\r\n]+(?:\[image:[^\]]+\][\s\r\n]+)?(?:Product\.png[\s\r\n]+)?([^\r\n]+)/i;
  const briTransferRegex = /(?:Ke Rekening|Kepada)[ \t]*:?[ \t]*([^\r\n]+)/i;
  const briJenisRegex = /Jenis Transaksi[ \t]*:?[ \t]*([^\r\n]+)/i;
  const briKetRegex = /Ket\.?[ \t]*:?[ \t]*([^\r\n]+)/i;

  if (briMerchantRegex.test(bodyText)) {
    description = bodyText.match(briMerchantRegex)![1].trim();
  } else if (briTujuanRegex.test(bodyText)) {
    description = bodyText.match(briTujuanRegex)![1].trim();
  } else if (briTransferRegex.test(bodyText)) {
    description = bodyText.match(briTransferRegex)![1].trim();
  } else if (briJenisRegex.test(bodyText)) {
    description = bodyText.match(briJenisRegex)![1].trim();
  } else if (briKetRegex.test(bodyText)) {
    description = bodyText.match(briKetRegex)![1].trim();
  } else if (/shopeepay/i.test(subject) || /shopeepay/i.test(bodyText)) {
    description = "ShopeePay";
  } else {
    const genericRegex =
      /(?:merchant|ke|penerima|ke tujuan|destination|recipient|payee|merchant name|beli di|keterangan)[ \t]*:?[ \t]*([^\r\n]+)/i;
    const matchGeneric = bodyText.match(genericRegex);
    description = matchGeneric
      ? matchGeneric[1].trim()
      : subject.replace(/[\r\n]+/g, " ").trim();
  }

  description = description.replace(/fwd:/i, "").trim();
  if (description.length > 255) description = description.slice(0, 252) + "...";

  description = normalizeDescription(description, bodyText, type);
  description = toTitleCase(description);

  // 4. Date & Time extraction
  const MONTH_MAP: Record<string, string> = {
    jan: "01",
    januari: "01",
    feb: "02",
    februari: "02",
    mar: "03",
    maret: "03",
    apr: "04",
    april: "04",
    mei: "05",
    may: "05",
    jun: "06",
    juni: "06",
    jul: "07",
    juli: "07",
    agu: "08",
    ags: "08",
    agustus: "08",
    aug: "08",
    august: "08",
    sep: "09",
    september: "09",
    okt: "10",
    oktober: "10",
    oct: "10",
    october: "10",
    nov: "11",
    november: "11",
    des: "12",
    desember: "12",
    dec: "12",
    december: "12",
  };

  let dateIso =
    emailDate && !isNaN(emailDate.getTime())
      ? emailDate.toISOString()
      : new Date().toISOString();

  // Pola 1: "02 Nov 2026, 12:19:39 WIB" atau "02 November 2026 12:19:39"
  const dtRegex1 =
    /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:,\s*|\s+)(\d{1,2}):(\d{2}):(\d{2})/i;
  const m1 = bodyText.match(dtRegex1);
  if (m1) {
    const day = m1[1].padStart(2, "0");
    const mKey = m1[2].toLowerCase();
    const month = MONTH_MAP[mKey];
    const year = m1[3];
    const hour = m1[4].padStart(2, "0");
    const min = m1[5];
    const sec = m1[6];
    if (month) {
      dateIso = `${year}-${month}-${day}T${hour}:${min}:${sec}+07:00`;
    }
  } else {
    // Pola 2: "pada 07/09/26 09:44:01"
    const dtRegex2 = /(\d{2})\/(\d{2})\/(\d{2,4})\s+(\d{2}):(\d{2}):(\d{2})/i;
    const m2 = bodyText.match(dtRegex2);
    if (m2) {
      const day = m2[1];
      const month = m2[2];
      let year = m2[3];
      if (year.length === 2) year = `20${year}`;
      const hour = m2[4];
      const min = m2[5];
      const sec = m2[6];
      dateIso = `${year}-${month}-${day}T${hour}:${min}:${sec}+07:00`;
    }
  }

  return {
    amount,
    type,
    description,
    date: dateIso,
    emailId,
    source: "Gmail (Bank Notification)",
  };
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Kopi: [
    "coffee",
    "cafe",
    "kopi",
    "espresso",
    "latte",
    "cappuccino",
    "barista",
    "brewhouse",
    "coffeehouse",
    "jam tujuh",
    "sarijan",
    "cs coffee",
    "tweehander",
    "medcafe",
    "umayumcha",
    "boba",
    "bubble tea",
  ],
  Makanan: [
    "food",
    "makan",
    "resto",
    "restaurant",
    "warung",
    "kantin",
    "starbucks",
    "mcdonald",
    "kfc",
    "pizza",
    "burger",
    "gofood",
    "grabfood",
    "sop",
    "ayam",
    "bakso",
    "geprek",
    "padang",
    "macaroni",
    "sambel",
    "nasi",
    "mie",
    "bakmie",
    "seafood",
    "sate",
    "pecel",
    "rawon",
    "soto",
    "rm ",
    "roda baru",
    "esb restaurant",
    "esb rest",
    "lesehan",
    "cincau",
    "aiciro",
  ],
  Transportasi: [
    "gojek",
    "goride",
    "gocar",
    "grab",
    "uber",
    "taxi",
    "mrt",
    "lrt",
    "krl",
    "kereta",
    "bus",
    "pertamina",
    "shell",
    "bensin",
    "spbu",
    "bbm",
    "toll",
    "tol",
    "parkir",
    "flight",
    "tiket",
  ],
  Belanja: [
    "shopee",
    "tokopedia",
    "lazada",
    "blibli",
    "supermarket",
    "indomaret",
    "alfamart",
    "hypermart",
    "transmart",
    "mall",
    "fashion",
    "baju",
    "pakaian",
    "sepatu",
    "toko ",
  ],
  Tagihan: [
    "listrik",
    "pln",
    "pdam",
    "wifi",
    "internet",
    "indihome",
    "telkomsel",
    "xl ",
    "tri ",
    "axis",
    "pulsa",
    "bpjs",
    "asuransi",
    "insurance",
    "pajak",
    "tagihan",
    "cicilan",
    "angsuran",
    "seabank",
    "bank bri",
    "transfer ke",
  ],
  Hiburan: [
    "netflix",
    "spotify",
    "disney",
    "youtube premium",
    "bioskop",
    "cgv",
    "xxi",
    "cinema",
    "game",
    "steam",
  ],
  Kesehatan: [
    "apotek",
    "apotik",
    "rumah sakit",
    "klinik",
    "dokter",
    "obat",
    "kimia farma",
    "k24",
    "puskesmas",
    "rs ",
  ],
  Pendidikan: [
    "sekolah",
    "kampus",
    "spp",
    "kursus",
    "buku",
    "gramedia",
    "kuliah",
    "fotocopy",
    "fotokopi",
    "print",
    "alat tulis",
  ],
  Perawatan: ["barbershop", "barber", "salon", "spa", "pangkas", "skincare"],
};

const MATCH_ORDER = [
  "Kopi",
  "Makanan",
  "Transportasi",
  "Belanja",
  "Tagihan",
  "Hiburan",
  "Kesehatan",
  "Pendidikan",
  "Perawatan",
];

export function matchCategoryId(
  description: string,
  categories: { id: string; name: string; type: string }[],
  type: "expense" | "income"
): string | undefined {
  const typedCategories = categories.filter(c => c.type === type);

  if (type === "income") {
    return (
      typedCategories.find(c => c.name.toLowerCase().includes("pemasukan"))?.id ||
      typedCategories[0]?.id
    );
  }

  const descLower = description.toLowerCase().trim();

  if (isPhoneNumber(description)) {
    return (
      typedCategories.find(c => c.name.toLowerCase().includes("tagihan"))?.id ||
      typedCategories.find(c => c.name.toLowerCase().includes("lainnya"))?.id
    );
  }

  for (const catName of MATCH_ORDER) {
    const keywords = CATEGORY_KEYWORDS[catName] ?? [];
    if (keywords.some(kw => descLower.includes(kw.toLowerCase()))) {
      const cat = typedCategories.find(c =>
        c.name.toLowerCase().includes(catName.toLowerCase())
      );
      if (cat) return cat.id;
    }
  }

  return (
    typedCategories.find(c => c.name.toLowerCase().includes("lainnya"))?.id ||
    typedCategories[0]?.id
  );
}
