import { decimalsOf, resultText, sourceText } from '../lib/convert';
import { formatMoney, formatRate, parseNumber, unpackStyle } from '../lib/number';
import { crossRate } from '../lib/rates/age';
import type { Rates } from '../lib/rates/types';

/** Lists of a category: identifier, label, and symbol when it is not the identifier. */
type Names = Record<string, [id: string, label: string, symbol?: string][]>;

class KingConv extends HTMLElement {
  #rates: Rates | undefined;
  #names: Names = {};
  #loading = new Map<string, Promise<void>>();

  connectedCallback(): void {
    const { form, swap } = this.#parts;
    form.addEventListener('submit', (event) => event.preventDefault());
    form.addEventListener('input', () => this.#update());
    swap.addEventListener('click', () => {
      const { from, to } = this.#parts;
      const { selectedOptions: a } = from;
      const { selectedOptions: b } = to;
      // Before the lists are loaded, each one only holds its own option.
      if (a[0] && b[0]) {
        const [first, second] = [a[0], b[0]];
        this.#choose(from, second);
        this.#choose(to, first);
        this.#update();
      }
    });

    const { from, to, category } = this.#parts;
    category?.addEventListener('change', () => this.#changeCategory());
    // Lists are heavy: they are only fetched when someone is about to use them.
    const prepare = (): void => void this.#fill().catch(() => {});
    for (const type of ['pointerover', 'focusin'] as const) {
      this.addEventListener(type, prepare, { once: true });
    }
    document.addEventListener('touchstart', prepare, { once: true, passive: true });
    for (const select of [from, to]) {
      select.addEventListener('mousedown', (event) => {
        if (this.#names[this.#category]) return;
        event.preventDefault();
        this.#fill().then(() => {
          select.focus();
          // Not in every browser: the list then opens at the next click.
          try {
            select.showPicker();
          } catch {}
        }, this.#fail);
      });
    }

    const { rates } = this.dataset;
    if (rates) {
      fetch(rates)
        .then((response) => response.json())
        .then((data: Rates) => {
          this.#rates = data;
          this.#refreshPage();
          this.#update();
        })
        // The figures written in the page stay valid, only the converter needs the file.
        .catch(() => {});
    }
  }

  get #parts() {
    const form = this.querySelector('form') as HTMLFormElement;
    const get = <T extends Element | null>(name: string): T =>
      form.elements.namedItem(name) as unknown as T;
    return {
      form,
      category: get<HTMLSelectElement | null>('category'),
      value: get<HTMLInputElement>('value'),
      from: get<HTMLSelectElement>('from'),
      to: get<HTMLSelectElement>('to'),
      output: get<HTMLOutputElement>('result'),
      swap: this.querySelector('button') as HTMLButtonElement,
    };
  }

  get #category(): string {
    return this.#parts.category?.value ?? this.dataset.c ?? '';
  }

  #fail = (): void => {
    this.#parts.output.textContent = this.dataset.err ?? '';
  };

  #choose(select: HTMLSelectElement, option: HTMLOptionElement): void {
    if (![...select.options].some(({ value }) => value === option.value)) {
      select.append(option.cloneNode(true));
    }
    select.value = option.value;
  }

  /** Downloads the names if needed. Units and currencies are two files. */
  #load(category: string): Promise<void> {
    const file = category === 'currency' ? 'currency' : 'units';
    let promise = this.#loading.get(file);
    if (!promise) {
      promise = fetch(`${this.dataset.names}${file}.json`)
        .then((response) => {
          if (!response.ok) throw new Error(response.statusText);
          return response.json();
        })
        .then((names: Names) => {
          Object.assign(this.#names, names);
        });
      promise.catch(() => this.#loading.delete(file));
      this.#loading.set(file, promise);
    }
    return promise;
  }

  /** Writes the full lists, and keeps the current choices unless others are given. */
  async #fill(choices?: [from: string, to: string]): Promise<void> {
    const category = this.#category;
    await this.#load(category);
    if (category !== this.#category) return;
    const { from, to } = this.#parts;
    const [first, second] = choices ?? [from.value, to.value];
    for (const [select, choice] of [
      [from, first],
      [to, second],
    ] as const) {
      select.replaceChildren(
        ...(this.#names[category] ?? []).map(([id, label, symbol]) => {
          const option = new Option(label, id, false, id === choice);
          option.dataset.s = symbol ?? id;
          return option;
        }),
      );
    }
  }

  #changeCategory(): void {
    const pairs = JSON.parse(this.dataset.pairs ?? '{}') as Record<string, [string, string]>;
    this.#fill(pairs[this.#category]).then(() => this.#update(), this.#fail);
  }

  #update(): void {
    const { value, from, to, output } = this.#parts;
    const { dataset } = this;
    const style = unpackStyle(dataset.n ?? '');
    const amount = parseNumber(value.value, style);
    const category = this.#category;
    // Until the rates arrive, the result written in the page is the right one.
    if (category === 'currency' && !this.#rates) return;
    if (amount === undefined) {
      output.textContent = dataset.nan ?? '';
      return;
    }
    const request = { category, value: amount, from: from.value, to: to.value };
    const result = resultText(request, style, this.#rates, Date.now());
    if (result === undefined) {
      output.textContent = dataset.na ?? '';
      return;
    }
    const sign = (select: HTMLSelectElement): string => select.selectedOptions[0]?.dataset.s ?? '';
    const source = document.createElement('span');
    const target = document.createElement('b');
    source.textContent = `${sourceText(request, style)} ${sign(from)} = `;
    target.textContent = `${result} ${sign(to)}`;
    output.replaceChildren(source, target);
  }

  /** Rewrites the rates of the page: its HTML can come from an older cache than the rates. */
  #refreshPage(): void {
    const style = unpackStyle(this.dataset.n ?? '');
    const now = Date.now();
    for (const element of document.querySelectorAll<HTMLElement>('[data-fx]')) {
      const [from = '', to = '', amount] = (element.dataset.fx ?? '').split(' ');
      const cross = this.#rates && crossRate(this.#rates, from, to, now);
      element.textContent = !cross
        ? (this.dataset.na ?? '')
        : amount
          ? formatMoney(Number(amount) * cross.rate, decimalsOf(to), style)
          : formatRate(cross.rate, style);
    }
    const time = document.querySelector<HTMLTimeElement>('[data-fx-date]');
    const [from = '', to = ''] = (time?.dataset.fxDate ?? '').split(' ');
    const date = this.#rates && crossRate(this.#rates, from, to, now)?.updatedAt;
    if (time && date && date !== time.dateTime) {
      time.dateTime = date;
      const { lang } = document.documentElement;
      time.textContent = Intl.DateTimeFormat.supportedLocalesOf(lang).length
        ? new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(
            new Date(date),
          )
        : date.slice(0, 10);
    }
  }
}

customElements.define('king-conv', KingConv);
