import { afterNextRender, Component, computed, ElementRef, inject, Injector, signal } from '@angular/core';
import { Contact, ContactDetails, groupByLetter, matches, telHref } from './contact';
import { ContactForm } from './contact-form';
import { ContactStore } from './contact-store';

const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'];

@Component({
  selector: 'app-root',
  imports: [ContactForm],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly store = inject(ContactStore);

  protected readonly query = signal('');
  protected readonly adding = signal(false);
  /** The contact being edited, as it was when editing started. */
  protected readonly editing = signal<Contact | null>(null);
  protected readonly deleted = signal<Contact | null>(null);
  protected readonly message = signal('');
  protected readonly telHref = telHref;

  // The contact being edited stays in the list unchanged, so that neither a search nor another tab
  // can discard what is being typed.
  private readonly visible = computed(() => {
    const editing = this.editing();
    const others = this.store
      .contacts()
      .filter((contact) => contact.id !== editing?.id && matches(contact, this.query()));
    return editing ? [...others, editing] : others;
  });
  protected readonly groups = computed(() => groupByLetter(this.visible()));
  protected readonly tabs = computed(() => {
    const used = new Set(this.groups().map((group) => group.letter));
    return ALPHABET.map((letter) => ({ letter, used: used.has(letter) }));
  });
  protected readonly count = computed(() => {
    const total = this.store.contacts().length;
    const noun = total === 1 ? 'contact' : 'contacts';
    return this.query().trim() ? `${this.visible().length} of ${total} ${noun}` : `${total} ${noun}`;
  });

  protected startAdding(): void {
    this.editing.set(null);
    this.adding.set(true);
  }

  protected startEditing(contact: Contact): void {
    this.adding.set(false);
    this.editing.set(contact);
  }

  protected add(details: ContactDetails): void {
    if (!this.adding()) return; // A double click can submit again before the form leaves the page.
    const contact = this.store.add(details);
    this.adding.set(false);
    this.query.set(''); // Otherwise a search could hide the contact that was just added.
    this.announce(`Added ${contact.name}.`);
    this.focus(`edit-${contact.id}`);
  }

  protected update(id: string, details: ContactDetails): void {
    this.store.save({ ...details, id });
    this.announce(`Saved ${details.name}.`);
    this.closeEditor(id);
  }

  protected closeAdding(): void {
    this.adding.set(false);
    this.focus('add-contact');
  }

  protected closeEditor(id: string): void {
    this.editing.set(null);
    this.focus(`edit-${id}`, 'search');
  }

  protected remove(contact: Contact): void {
    this.store.remove(contact.id);
    this.announce(`Deleted ${contact.name}.`, contact);
    this.focus('undo');
  }

  protected undo(contact: Contact): void {
    this.store.save(contact);
    this.announce(`Restored ${contact.name}.`);
    this.focus(`edit-${contact.id}`, 'search');
  }

  protected jumpTo(letter: string): void {
    const heading = this.host.nativeElement.querySelector<HTMLElement>(`[data-letter="${letter}"]`);
    heading?.scrollIntoView({ block: 'start' });
    heading?.focus({ preventScroll: true });
  }

  private announce(message: string, deleted: Contact | null = null): void {
    this.message.set(message);
    this.deleted.set(deleted);
  }

  /** Moves focus to the first element with one of these ids that exists once the view has updated. */
  private focus(...ids: string[]): void {
    afterNextRender(
      () => {
        ids
          .map((id) => document.getElementById(id))
          .find((element) => element !== null)
          ?.focus();
      },
      { injector: this.injector },
    );
  }
}
