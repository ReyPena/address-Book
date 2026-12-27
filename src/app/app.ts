import { afterNextRender, afterRenderEffect, Component, computed, ElementRef, inject, Injector, signal } from '@angular/core';
import { Contact, ContactDetails, groupByLetter, matches, telHref } from './contact';
import { ContactForm } from './contact-form';
import { ContactStore } from './contact-store';
import { LetterIndex } from './letter-index';

/** How far below the top of the window a letter counts as open, in pixels. */
const OPEN_LINE = 72;

@Component({
  selector: 'app-root',
  imports: [ContactForm, LetterIndex],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(window:scroll)': 'findOpenLetter()', '(window:resize)': 'findOpenLetter()' },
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
  protected readonly letters = computed(() => this.groups().map((group) => group.letter));
  /** The letter the book is open at. */
  protected readonly open = signal('');
  /** The last letter jumped to, which stays open until the page scrolls away from where the jump ended. */
  private jump: { letter: string; scrollY: number } | null = null;

  protected readonly count = computed(() => {
    const total = this.store.contacts().length;
    const noun = total === 1 ? 'contact' : 'contacts';
    return this.query().trim() ? `${this.visible().length} of ${total} ${noun}` : `${total} ${noun}`;
  });

  constructor() {
    afterRenderEffect(() => {
      this.groups();
      this.adding();
      this.findOpenLetter();
    });
  }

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
    const heading = this.heading(letter);
    heading?.closest('section')?.scrollIntoView({ block: 'start' });
    heading?.focus({ preventScroll: true });
    this.jump = { letter, scrollY: window.scrollY };
    this.open.set(letter);
  }

  protected findOpenLetter(): void {
    if (this.jump?.scrollY === window.scrollY && this.heading(this.jump.letter)) return;
    this.jump = null;

    // The last letters cannot reach the top of the window, so the line moves down to meet them
    // over the last screenful.
    const { scrollHeight, clientHeight } = document.documentElement;
    const end = scrollHeight - clientHeight;
    const span = Math.min(clientHeight, end);
    const progress = span > 0 ? Math.max(0, (window.scrollY - end + span) / span) : 0;
    const line = OPEN_LINE + progress * clientHeight;

    const sections = [...this.host.nativeElement.querySelectorAll('section')];
    const passed = sections.filter((section) => section.getBoundingClientRect().top <= line).length;
    this.open.set(this.groups()[Math.max(0, passed - 1)]?.letter ?? '');
  }

  private heading(letter: string): HTMLElement | null {
    return this.host.nativeElement.querySelector(`[data-letter="${letter}"]`);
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
