import { afterRenderEffect, Component, computed, ElementRef, input, output, viewChild } from '@angular/core';

const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'];

/** The tabs on the edge of the book. Only letters with people can be chosen. */
@Component({
  selector: 'app-letter-index',
  templateUrl: './letter-index.html',
  styleUrl: './letter-index.css',
})
export class LetterIndex {
  /** The letters that have people. */
  readonly used = input.required<string[]>();
  /** The letter the book is open at. */
  readonly open = input.required<string>();
  readonly chosen = output<string>();

  private readonly index = viewChild.required<ElementRef<HTMLElement>>('index');
  protected readonly tabs = computed(() => {
    const used = new Set(this.used());
    return ALPHABET.map((letter) => ({ letter, used: used.has(letter) }));
  });

  constructor() {
    // Where the index is too long to fit, keep the open tab in view.
    afterRenderEffect(() => {
      const index = this.index().nativeElement;
      const tab = index.querySelector<HTMLElement>(`[data-tab="${this.open()}"]`);
      if (tab) index.scrollLeft = tab.offsetLeft - index.offsetLeft - (index.clientWidth - tab.offsetWidth) / 2;
    });
  }
}
