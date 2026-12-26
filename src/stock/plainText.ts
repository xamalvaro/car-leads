/** Without accents or capitals, to compare what people type. */
export const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Only its letters and digits, so that "CR-V" and "cr v" are the same. */
export const squeezed = (text: string) => plain(text).replace(/[^a-z0-9]/g, "");
