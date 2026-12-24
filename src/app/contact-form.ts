import { afterNextRender, Component, input, linkedSignal, output } from '@angular/core';
import { email, form, FormField, FormRoot, validate } from '@angular/forms/signals';
import { ContactDetails } from './contact';

const EMPTY: ContactDetails = { name: '', phone: '', email: '' };

/** The form for both adding a contact and editing one. */
@Component({
  selector: 'app-contact-form',
  imports: [FormField, FormRoot],
  templateUrl: './contact-form.html',
  styleUrl: './contact-form.css',
})
export class ContactForm {
  readonly heading = input.required<string>();
  readonly contact = input<ContactDetails>(EMPTY);
  readonly saved = output<ContactDetails>();
  readonly cancelled = output<void>();

  private readonly model = linkedSignal<ContactDetails>(() => {
    const { name, phone, email } = this.contact();
    return { name, phone, email };
  });

  protected readonly form = form(
    this.model,
    (path) => {
      validate(path.name, ({ value }) =>
        value().trim() ? null : { kind: 'required', message: 'Enter a name.' },
      );
      validate(path.phone, ({ value, valueOf }) => {
        const phone = value().trim();
        if (!phone) {
          return valueOf(path.email).trim()
            ? null
            : { kind: 'required', message: 'Enter a phone number or an email.' };
        }
        const digits = phone.replace(/\D/g, '').length;
        return /^[\d\s()+.-]+$/.test(phone) && digits >= 7 && digits <= 15
          ? null
          : { kind: 'phone', message: 'Use 7 to 15 digits. Spaces and + ( ) - . are fine.' };
      });
      email(path.email, { message: 'Enter an email like name@example.com.' });
    },
    {
      submission: {
        action: async () => {
          const { name, phone, email } = this.model();
          this.saved.emit({ name: name.trim(), phone: phone.trim(), email: email.trim() });
        },
        onInvalid: () => this.form().errorSummary()[0]?.fieldTree().focusBoundControl(),
      },
    },
  );

  protected readonly fields = [
    { key: 'name', label: 'Name', type: 'text', field: this.form.name },
    { key: 'phone', label: 'Phone', type: 'tel', field: this.form.phone },
    { key: 'email', label: 'Email', type: 'email', field: this.form.email },
  ] as const;

  constructor() {
    afterNextRender(() => this.form.name().focusBoundControl());
  }
}
