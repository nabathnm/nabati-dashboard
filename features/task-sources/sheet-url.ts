const ID_PATTERN = /^[A-Za-z0-9_-]{20,}$/;

export function parseSheetUrl(
  input: string
): { spreadsheetId: string; sheetId: number | null } | null {
  const text = input.trim();
  if (ID_PATTERN.test(text)) return { spreadsheetId: text, sheetId: null };

  const id = text.match(
    /^(?:https?:\/\/)?docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,})(?:[/?#]|$)/
  )?.[1];
  if (!id) return null;

  const gid = text.match(/[#?&]gid=(\d+)/)?.[1];
  return { spreadsheetId: id, sheetId: gid ? Number(gid) : null };
}

export function buildSheetUrl(
  spreadsheetId: string,
  sheetId: number,
  row?: number
): string {
  const range = row ? `&range=A${row}` : "";
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit#gid=${sheetId}${range}`;
}

export function getConnectUrl(returnTo: string): string {
  return `/api/gmail/connect?service=sheets&returnTo=${encodeURIComponent(returnTo)}`;
}

/** 0 menjadi A, 26 menjadi AA. */
export function columnLetter(index: number): string {
  let letters = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters;
  }
  return letters;
}
