import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { Contact, ContactDetails, SAMPLE_CONTACTS } from './contact';

export const STORAGE_KEY = 'address-book.contacts';

/** Holds the contacts, saves every change to local storage and follows changes made in other tabs. */
@Injectable({ providedIn: 'root' })
export class ContactStore {
  private readonly current = signal(load(SAMPLE_CONTACTS));

  readonly contacts = this.current.asReadonly();
  /** True when the browser refused the last save, for example because storage is full or blocked. */
  readonly saveFailed = signal(false);

  constructor() {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) this.current.set(this.latest());
    };
    window.addEventListener('storage', onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
  }

  add(details: ContactDetails): Contact {
    const contact = { ...details, id: crypto.randomUUID() };
    this.save(contact);
    return contact;
  }

  /** Replaces the contact with the same id, or adds it if there is none. */
  save(contact: Contact): void {
    const contacts = this.latest();
    const exists = contacts.some(({ id }) => id === contact.id);
    this.set(exists ? contacts.map((other) => (other.id === contact.id ? contact : other)) : [...contacts, contact]);
  }

  remove(id: string): void {
    this.set(this.latest().filter((contact) => contact.id !== id));
  }

  /**
   * The saved contacts, read again so that a change here never undoes one made in another tab.
   * After a failed save, the contacts on the page are the only complete copy.
   */
  private latest(): Contact[] {
    return this.saveFailed() ? this.current() : load(this.current());
  }

  private set(contacts: Contact[]): void {
    this.current.set(contacts);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
      this.saveFailed.set(false);
    } catch {
      this.saveFailed.set(true);
    }
  }
}

/** Reads the saved contacts, or returns the fallback if there are none or they cannot be read. */
function load(fallback: Contact[]): Contact[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!Array.isArray(value)) return fallback;
    const contacts = value.map(toContact).filter((contact) => contact !== null);
    return [...new Map(contacts.map((contact) => [contact.id, contact])).values()]; // One contact per id.
  } catch {
    return fallback;
  }
}

/** Checks one saved entry. An id and a name are needed; other missing details become empty. */
function toContact(value: unknown): Contact | null {
  const { id, name, phone, email } = (value ?? {}) as Partial<Record<keyof Contact, unknown>>;
  if (typeof id !== 'string' || typeof name !== 'string') return null;
  return {
    id,
    name,
    phone: typeof phone === 'string' ? phone : '',
    email: typeof email === 'string' ? email : '',
  };
}
