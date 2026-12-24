import { Contact, groupByLetter, letterFor, matches, telHref } from './contact';

const contact = (name: string, phone = '', email = ''): Contact => ({ id: name, name, phone, email });

describe('contacts', () => {
  it('files names under a letter, ignoring case and accents', () => {
    expect(letterFor('élan')).toBe('E');
    expect(letterFor(' bo')).toBe('B');
    expect(letterFor('3 Little Pigs')).toBe('#');
  });

  it('sorts by name and puts "#" last', () => {
    const groups = groupByLetter([contact('42nd Street'), contact('Zoe'), contact('Bob'), contact('Ana'), contact('Ábel')]);
    expect(groups.map((g) => g.letter)).toEqual(['A', 'B', 'Z', '#']);
    expect(groups[0].contacts.map((c) => c.name)).toEqual(['Ábel', 'Ana']);
  });

  it('links a phone number without its spaces and brackets', () => {
    expect(telHref('+1 (555) 010-1234')).toBe('tel:+15550101234');
  });

  it('searches names, emails and phone digits', () => {
    const andres = contact('Andrés', '555-0101', 'corro@example.com');
    expect(matches(andres, 'andres')).toBe(true);
    expect(matches(andres, 'CORRO@')).toBe(true);
    expect(matches(andres, '555 01')).toBe(true);
    expect(matches(andres, 'room 0101')).toBe(false);
    expect(matches(andres, '()')).toBe(false);
    expect(matches(andres, '  ')).toBe(true);
  });
});
