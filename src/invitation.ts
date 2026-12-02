export const INVITATION = {
  couple: {
    bride: "තමෝද්‍යා",
    groom: "දිනෝද්",
    brideFull: "තමෝද්‍යා ගුණතිලක",
    groomFull: "දිනෝද් හේරත්",
    brideEn: "Thamodya",
    groomEn: "Dineth",
  },
  date: {
    displayNumeric: "11 . 03 . 2027",
    displayLong: "වර්ෂ 2027 ක් වූ මාර්තු මස 11 වන දින",
    countdownTarget: "2027-03-11T10:25:00+05:30",
  },
  time: {
    ceremonyStart: "පෙ.ව. 10:25",
    ceremonyEnd: "ප.ව. 6:30",
    registration: "පෙ.ව. 10:45",
    welcome: "පෙ.ව. 9:30",
  },
  venue: {
    name: "Amaya Grand",
    city: "Giriulla",
    mapQuery: "Amaya Grand, Giriulla, Sri Lanka",
    googleMapsLink: "https://www.google.com/maps/search/?api=1&query=Amaya+Grand+Giriulla+Sri+Lanka",
  },
  // TODO: add RSVP phone numbers, e.g. "Thamodya - +94 7X XXX XXXX"
  rsvpContacts: [] as string[],
};

/* ---------------- Guest personalisation ---------------- */

export const PREFIXES = ["Mr.", "Mrs.", "Miss", "Mr. & Mrs.", "Family", "Dear"] as const;
export type Prefix = (typeof PREFIXES)[number];

/** Sinhala way of addressing the guest(s), placed after the name. */
export const SINHALA_ADDRESS = {
  obata: "ඔබට",
  depalata: "ඔබ දෙපලට",
  samata: "ඔබ සැමට",
  pawula: "ඔබට සහ පවුලේ සැමට",
} as const;
export type SinhalaAddressKey = keyof typeof SINHALA_ADDRESS;

/** Sensible Sinhala addressing for each English prefix (can be overridden in /admin). */
export const DEFAULT_ADDRESS_FOR_PREFIX: Record<Prefix, SinhalaAddressKey> = {
  "Mr.": "obata",
  "Mrs.": "obata",
  Miss: "obata",
  "Mr. & Mrs.": "depalata",
  Family: "samata",
  Dear: "obata",
};

/**
 * Combine prefix + name. "Dear" is NOT added to the name: the greeting
 * already starts with "Dear", so it only selects the greeting style.
 */
export function buildDisplayName(prefix: Prefix, name: string): string {
  const n = name.trim().replace(/\s+/g, " ");
  if (!n) return "";
  switch (prefix) {
    case "Family":
      return `${n} and Family`;
    case "Dear":
      return n;
    default:
      return `${prefix} ${n}`;
  }
}

/** {baseURL}/{displayName}?a={addressKey} — slashes stripped, everything URL-encoded. */
export function buildInviteUrl(baseUrl: string, displayName: string, address: SinhalaAddressKey): string {
  const safe = displayName.replace(/[\/\\]/g, " ").trim();
  return `${baseUrl.replace(/\/$/, "")}/${encodeURIComponent(safe)}?a=${address}`;
}

/** Read the guest from the current URL: path segment (new) or ?to= (old links). */
export function readGuestFromUrl(): { name: string | null; address: string | null } {
  const params = new URLSearchParams(window.location.search);
  let name: string | null = null;
  const seg = window.location.pathname.replace(/^\/+|\/+$/g, "");
  if (seg && seg.toLowerCase() !== "admin" && !seg.includes("/")) {
    try {
      name = decodeURIComponent(seg).trim() || null;
    } catch {
      name = seg;
    }
  }
  if (!name) name = params.get("to");
  const key = params.get("a") as SinhalaAddressKey | null;
  const address = key && key in SINHALA_ADDRESS ? SINHALA_ADDRESS[key] : name ? SINHALA_ADDRESS.obata : null;
  return { name, address };
}

export type MessageLanguage = "en" | "si" | "both";

export function buildMessage(
  displayName: string,
  address: SinhalaAddressKey,
  link: string,
  lang: MessageLanguage,
): string {
  const { brideEn, groomEn, bride, groom } = INVITATION.couple;

  const en = `Dear ${displayName} ❤️

With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin our journey together.

Please view our wedding invitation and all the event details through the link below 🌐:

${link}

Your presence would truly mean the world to us, and we would be honored to celebrate this beautiful moment together.

With love,
❤️ ${groomEn} & ${brideEn}`;

  const si = `ආදරණීය ${displayName} ❤️

අප දෙදෙනාගේ නව ජීවිත ගමනේ ආරම්භය සනිටුහන් කරන, අපගේ ජීවිතයේ සුන්දරතම දිනය සැමරීමට ${displayName} ${SINHALA_ADDRESS[address]} සෙනෙහසින් ආරාධනා කරමු.

අපගේ විවාහ ආරාධනය සහ සියලු විස්තර පහත සබැඳිය හරහා බලන්න 🌐:

${link}

ඔබගේ පැමිණීම අපට මහත් සතුටක් හා ආශීර්වාදයක් වනු ඇත.

ආදරයෙන්,
❤️ ${groom} & ${bride}`;

  if (lang === "en") return en;
  if (lang === "si") return si;
  return `${si}\n\n────────────\n\n${en}`;
}
