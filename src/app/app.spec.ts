import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';
import { STORAGE_KEY } from './contact-store';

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
});
