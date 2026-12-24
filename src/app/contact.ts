export interface ContactDetails {
  name: string;
  phone: string;
  email: string;
}

export interface Contact extends ContactDetails {
  id: string;
}

export interface ContactGroup {
  letter: string;
  contacts: Contact[];
}

/** Fictional entries shown the first time the app is opened. */
export const SAMPLE_CONTACTS: Contact[] = [
  { id: 'sample-1', name: 'Andrés Corro', phone: '555-0101', email: 'andres@example.com' },
  { id: 'sample-2', name: 'Abby Lantern', phone: '555-0102', email: 'abby@example.com' },
  { id: 'sample-3', name: 'Borja Pinwheel', phone: '555-0103', email: 'borja@example.com' },
  { id: 'sample-4', name: 'Fern Holloway', phone: '555-0104', email: '' },
  { id: 'sample-5', name: 'Milo Teacup', phone: '555-0105', email: 'milo@example.com' },
  { id: 'sample-6', name: 'Marta Quill', phone: '', email: 'marta@example.com' },
  { id: 'sample-7', name: 'Theo Drizzle', phone: '555-0107', email: 'theo@example.com' },
];

/** Lower case with accents removed, so "andres" finds "Andrés". */
function simplify(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** The index tab a name belongs under. Names that do not start with A to Z go under "#". */
export function letterFor(name: string): string {
  const first = simplify(name.trim()).charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : '#';
}

export function matches(contact: Contact, query: string): boolean {
  const text = simplify(query.trim());
  if (!text) return true;
  if (simplify(contact.name).includes(text) || simplify(contact.email).includes(text)) return true;

  // Compare phone numbers by digit, so "5550101" finds "555-0101".
  const isPhoneSearch = /^[\d\s()+.-]+$/.test(text);
  const digits = text.replace(/\D/g, '');
  return isPhoneSearch && digits !== '' && contact.phone.replace(/\D/g, '').includes(digits);
}

/** People who share a name are ordered by id, so they do not swap places when one is edited. */
function byName(a: Contact, b: Contact): number {
  return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

/** A phone link may hold only digits and "+", not the spaces and brackets people type. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

/** Sorts contacts by name and splits them by first letter, with "#" last. */
export function groupByLetter(contacts: Contact[]): ContactGroup[] {
  const groups = new Map<string, Contact[]>();
  for (const contact of [...contacts].sort(byName)) {
    const letter = letterFor(contact.name);
    groups.set(letter, [...(groups.get(letter) ?? []), contact]);
  }
  return [...groups]
    .map(([letter, contacts]) => ({ letter, contacts }))
    .sort((a, b) => Number(a.letter === '#') - Number(b.letter === '#') || a.letter.localeCompare(b.letter));
}
