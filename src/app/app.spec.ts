import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';
import { SAMPLE_CONTACTS } from './contact';
import { ContactStore, STORAGE_KEY } from './contact-store';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let page: HTMLElement;

  const names = () => [...page.querySelectorAll('h3')].map((h) => h.textContent);
  const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!);

  async function open() {
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    await fixture.whenStable();
  }

  async function click(selector: string) {
    page.querySelector<HTMLElement>(selector)!.click();
    await fixture.whenStable();
  }

  async function type(selector: string, value: string) {
    const input = page.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  /** Changes the saved contacts the way another open tab would. */
  async function saveInAnotherTab(contacts: unknown) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ id: 'ana', name: 'Ana', phone: '555-0110', email: '' }]),
    );
    await open();
  });

  it('adds a contact and saves it', async () => {
    await click('#add-contact');
    await type('#contact-name', '  Bo  ');
    await type('#contact-email', 'bo@example.com');
    await click('button[type=submit]');
    expect(names()).toEqual(['Ana', 'Bo']);
    expect(saved()[1]).toMatchObject({ name: 'Bo', phone: '', email: 'bo@example.com' });
  });

  it('adds one contact when Save is double-clicked', async () => {
    await click('#add-contact');
    await type('#contact-name', 'Bo');
    await type('#contact-phone', '555-0111');
    const save = page.querySelector<HTMLElement>('button[type=submit]')!;
    save.click();
    await Promise.resolve(); // The first submission finishes before the form leaves the page.
    save.click();
    await fixture.whenStable();
    expect(names()).toEqual(['Ana', 'Bo']);
  });

  it('explains what is wrong and does not save an invalid contact', async () => {
    await click('#add-contact');
    await type('#contact-name', '   ');
    await type('#contact-email', 'nope');
    await type('#contact-phone', '12');
    await click('button[type=submit]');
    expect(page.querySelectorAll('.error').length).toBe(3);
    expect(saved().length).toBe(1);

    await type('#contact-phone', '');
    await type('#contact-email', '');
    expect(page.querySelector('#error-phone')!.textContent).toContain('phone number or an email');
  });

  it('edits a contact, and leaves it alone on cancel', async () => {
    await click('#edit-ana');
    await type('#contact-name', 'Changed');
    await click('app-contact-form button[type=button]');
    expect(names()).toEqual(['Ana']);

    await click('#edit-ana');
    await type('#contact-name', 'Anna');
    await click('button[type=submit]');
    expect(names()).toEqual(['Anna']);
    expect(saved()).toEqual([{ id: 'ana', name: 'Anna', phone: '555-0110', email: '' }]);
  });

  it('deletes a contact and can undo it', async () => {
    await click('[aria-label="Delete Ana"]');
    expect(saved()).toEqual([]);
    await click('#undo');
    expect(names()).toEqual(['Ana']);
    expect(saved().length).toBe(1);
  });

  it('filters by the search text', async () => {
    await type('#search', 'zzz');
    expect(names()).toEqual([]);
    expect(page.textContent).toContain('No contact matches');
  });

  it('offers index tabs only for letters with people and opens the book at the chosen one', async () => {
    await saveInAnotherTab([...saved(), { id: 'bo', name: 'Bo', phone: '555-0111', email: '' }]);
    const tabs = [...page.querySelectorAll<HTMLElement>('nav button')];
    expect(tabs.map((tab) => tab.textContent!.trim())).toEqual(['A', 'B']);

    Element.prototype.scrollIntoView ??= () => undefined; // jsdom does not have it.
    for (const letter of ['A', 'B']) {
      await click(`[data-tab="${letter}"]`);
      expect(page.querySelector('[aria-current]')!.textContent!.trim()).toBe(letter);
      expect(document.activeElement!.textContent).toBe(letter);
    }
  });

  it('shows contacts saved in another tab', async () => {
    await saveInAnotherTab([...saved(), { id: 'bo', name: 'Bo', phone: '555-0111', email: '' }]);
    expect(names()).toEqual(['Ana', 'Bo']);
  });

  it('keeps contacts from another tab even if it was not told about them', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([...saved(), { id: 'bo', name: 'Bo', phone: '555-0111', email: '' }]),
    );
    await click('[aria-label="Delete Ana"]');
    expect(saved().map((contact: { id: string }) => contact.id)).toEqual(['bo']);
  });

  it('keeps what is being typed when another tab changes or deletes the contact', async () => {
    await click('#edit-ana');
    await type('#contact-name', 'Anna');
    await saveInAnotherTab([{ id: 'ana', name: 'Zoe', phone: '555-0110', email: '' }]);
    expect(page.querySelector<HTMLInputElement>('#contact-name')!.value).toBe('Anna');
    await saveInAnotherTab([]);
    expect(page.querySelector<HTMLInputElement>('#contact-name')!.value).toBe('Anna');

    await click('button[type=submit]');
    expect(names()).toEqual(['Anna']);
    expect(saved()).toEqual([{ id: 'ana', name: 'Anna', phone: '555-0110', email: '' }]);
  });

  it('warns when the browser cannot save, and keeps the unsaved changes on the page', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    try {
      await click('[aria-label="Delete Ana"]');
      expect(page.querySelector('[role=alert]')!.textContent).toContain('could not save');
      await click('#undo');
      expect(names()).toEqual(['Ana']);
    } finally {
      setItem.mockRestore();
    }
  });

  it('does not close the form when Escape only cancels text composition', async () => {
    await click('#add-contact');
    const escape = { key: 'Escape', bubbles: true };
    const input = page.querySelector('#contact-name')!;
    input.dispatchEvent(new KeyboardEvent('keydown', { ...escape, isComposing: true }));
    await fixture.whenStable();
    expect(page.querySelector('form')).not.toBeNull();
    input.dispatchEvent(new KeyboardEvent('keydown', escape));
    await fixture.whenStable();
    expect(page.querySelector('form')).toBeNull();
  });

  it.each([
    ['911', '', true],
    ['+44 (0)20 7946 0958', '', true],
    ['12', '', false],
    ['1234567890123456', '', false],
    ['555-0101 home', '', false],
    ['', 'ana.b+c@mail.example.com', true],
    ['', 'ana@example', false],
    ['', 'ana@example.', false],
  ])('checks phone "%s" and email "%s"', async (phone, email, accepted) => {
    await click('#add-contact');
    await type('#contact-name', 'Bo');
    await type('#contact-phone', phone);
    await type('#contact-email', email);
    await click('button[type=submit]');
    expect(names().includes('Bo')).toBe(accepted);
  });
});

describe('saved contacts', () => {
  const load = (value: string) => {
    localStorage.setItem(STORAGE_KEY, value);
    return TestBed.inject(ContactStore).contacts();
  };

  it('keeps a contact that has no phone or email field', () => {
    expect(load('[{"id":"a","name":"Ana"},{"id":"b","name":"Bo","phone":null,"email":"bo@example.com"}]')).toEqual([
      { id: 'a', name: 'Ana', phone: '', email: '' },
      { id: 'b', name: 'Bo', phone: '', email: 'bo@example.com' },
    ]);
  });

  it('skips entries that are not contacts and repeated ids', () => {
    expect(load('[null,1,"x",{"id":1,"name":"No"},{"id":"a","name":"Ana"},{"id":"a","name":"Ana"}]').length).toBe(1);
  });

  it.each(['{oops', '{"a":1}', 'null'])('shows the sample contacts when %s is saved', (value) => {
    expect(load(value)).toEqual(SAMPLE_CONTACTS);
  });
});
