import { Injectable, signal } from '@angular/core';
import { Contact, ContactDetails, SAMPLE_CONTACTS } from './contact';

export const STORAGE_KEY = 'address-book.contacts';

/** Holds the contacts and saves every change to local storage. */
@Injectable({ providedIn: 'root' })
export class ContactStore {
  private readonly saved = signal<Contact[]>(load());

  readonly contacts = this.saved.asReadonly();
  /** True when the browser refused the last save, for example because storage is full or blocked. */
  readonly saveFailed = signal(false);

  add(details: ContactDetails): Contact {
    const contact = { ...details, id: crypto.randomUUID() };
    this.set([...this.saved(), contact]);
    return contact;
  }

  update(id: string, details: ContactDetails): void {
    this.set(this.saved().map((contact) => (contact.id === id ? { ...details, id } : contact)));
  }

  remove(id: string): void {
    this.set(this.saved().filter((contact) => contact.id !== id));
  }

  restore(contact: Contact): void {
    this.set([...this.saved(), contact]);
  }

  private set(contacts: Contact[]): void {
    this.saved.set(contacts);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
      this.saveFailed.set(false);
    } catch {
      this.saveFailed.set(true);
    }
  }
}

function load(): Contact[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    return Array.isArray(value) ? value.filter(isContact) : SAMPLE_CONTACTS;
  } catch {
    return SAMPLE_CONTACTS;
  }
}

function isContact(value: unknown): value is Contact {
  const contact = value as Partial<Contact> | null;
  return [contact?.id, contact?.name, contact?.phone, contact?.email].every((field) => typeof field === 'string');
}
