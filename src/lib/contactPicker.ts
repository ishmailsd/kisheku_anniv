/*
 * Contact Picker API helpers (client-only).
 *
 * Real support today: Chrome / Chromium on Android (HTTPS + user gesture).
 * iPhone Chrome/Safari: not available (WebKit; Contact Picker disabled / absent).
 * Desktop browsers: generally unsupported.
 *
 * Frontend: feature-detect → show “Pick from contacts”; always keep manual fields.
 */

export type PickedContact = {
  displayName: string;
  phone: string;
  email: string;
};

type ContactInfo = {
  name?: string[];
  tel?: string[];
  email?: string[];
};

type ContactsManager = {
  select: (
    properties: string[],
    options?: { multiple?: boolean }
  ) => Promise<ContactInfo[]>;
  getProperties?: () => Promise<string[]>;
};

function contactsManager(): ContactsManager | null {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as Navigator & { contacts?: ContactsManager };
  if (!nav.contacts || typeof nav.contacts.select !== "function") return null;
  return nav.contacts;
}

/** True when the browser can open a native contact picker. */
export function isContactPickerSupported(): boolean {
  return contactsManager() !== null && "ContactsManager" in window;
}

function preferPhone(numbers: string[]): string {
  if (numbers.length === 0) return "";
  // Prefer numbers that look mobile / local (start with 0 or +) over short codes
  const ranked = [...numbers].sort((a, b) => b.replace(/\D/g, "").length - a.replace(/\D/g, "").length);
  return ranked[0] ?? "";
}

/**
 * Opens the system contact picker (must run from a click handler).
 * Returns null if unsupported, cancelled, or no contact chosen.
 */
export async function pickContactFromDevice(): Promise<PickedContact | null> {
  const manager = contactsManager();
  if (!manager) return null;

  let properties = ["name", "tel", "email"];
  try {
    if (typeof manager.getProperties === "function") {
      const available = await manager.getProperties();
      properties = properties.filter((p) => available.includes(p));
      if (!properties.includes("tel") && !properties.includes("name")) {
        return null;
      }
    }
  } catch {
    /* use defaults */
  }

  try {
    const selected = await manager.select(properties, { multiple: false });
    const contact = selected?.[0];
    if (!contact) return null;

    const displayName = (contact.name ?? []).map((n) => n.trim()).filter(Boolean).join(" ");
    const phone = preferPhone((contact.tel ?? []).map((t) => t.trim()).filter(Boolean));
    const email = (contact.email ?? []).map((e) => e.trim()).filter(Boolean)[0] ?? "";

    if (!displayName && !phone && !email) return null;

    return { displayName, phone, email };
  } catch {
    // User cancelled or permission denied
    return null;
  }
}
