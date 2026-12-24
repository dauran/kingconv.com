import { decimalsOf, isPace, resultText, sourceText } from '../lib/convert';
import { bananaText } from '../lib/convert/bananas';
import { isWindUnit, speedToForce } from '../lib/convert/beaufort';
import { formatMoney, formatNumber, formatRate, parseNumber, unpackStyle } from '../lib/number';
import { crossRate } from '../lib/rates/age';
import type { Rates } from '../lib/rates/types';

/** Lists of a category: identifier, label, and symbol when it is not the identifier. */
type Names = Record<string, [id: string, label: string, symbol?: string][]>;

class KingConv extends HTMLElement {
  #rates: Rates | undefined;
  #names: Names = {};
  #loading = new Map<string, Promise<void>>();

  /** The second field was typed last: the first one is then the result. */
  #back = false;

  connectedCallback(): void {
    const { form, value, other, range } = this.#parts;
    form.addEventListener('submit', (event) => event.preventDefault());
    // On the document: the fees are outside the form.
    document.addEventListener('input', ({ target }) => {
      if (target === range) value.value = range.value;
      if (target === other || target === value || target === range) this.#back = target === other;
      this.#update();
    });
    form.addEventListener('click', ({ target }) => {
      const button = (target as Element).closest('button');
      if (button?.name === 'swap') this.#swap();
      else if (button?.name === 'copy') {
        navigator.clipboard.writeText(other.value).then(() => {
          button.textContent = button.dataset.ok ?? '';
          setTimeout(() => {
            button.textContent = button.value;
          }, 2000);
        }, this.#fail);
      } else if (button) {
        value.value = button.textContent;
        this.#back = false;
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
      select?.addEventListener('mousedown', (event) => {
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
    const get = <T extends Element | RadioNodeList | null>(name: string): T =>
      form.elements.namedItem(name) as unknown as T;
    return {
      form,
      category: get<HTMLSelectElement | null>('category'),
      value: get<HTMLInputElement>('value'),
      from: get<HTMLSelectElement>('from'),
      // Missing when the converter shows every unit of a category.
      other: get<HTMLInputElement>('other'),
      to: get<HTMLSelectElement | null>('to'),
      range: get<HTMLInputElement>('range'),
      fee: get<RadioNodeList | null>('fee'),
      output: get<HTMLOutputElement>('result'),
    };
  }

  get #category(): string {
    return this.#parts.category?.value ?? this.dataset.c ?? '';
  }

  #fail = (): void => {
    this.#parts.output.textContent = this.dataset.err ?? '';
  };

  #swap(): void {
    const { from, to } = this.#parts;
    const a = from.selectedOptions[0];
    const b = to?.selectedOptions[0];
    // Before the lists are loaded, each one only holds its own option.
    if (to && a && b) {
      this.#choose(from, b);
      this.#choose(to, a);
      this.#update();
    }
  }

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
  async #fill(choices?: string[]): Promise<void> {
    const category = this.#category;
    await this.#load(category);
    if (category !== this.#category) return;
    const { from, to } = this.#parts;
    const [first, second] = choices ?? [from.value, to?.value];
    for (const [select, choice] of [
      [from, first],
      [to, second],
    ] as const) {
      select?.replaceChildren(
        ...(this.#names[category] ?? []).map(([id, label, symbol]) => {
          const option = new Option(label, id, false, id === choice);
          option.dataset.s = symbol ?? id;
          return option;
        }),
      );
    }
  }

  #changeCategory(): void {
    const category = this.#category;
    const pairs = JSON.parse(this.dataset.pairs ?? '{}') as Record<string, string[]>;
    const king = document.querySelector('.king');
    if (king) king.className = `king k-${category}`;
    const quip = king?.querySelector('p');
    if (quip) quip.textContent = pairs[category]?.[2] ?? '';
    this.#fill(pairs[category]).then(() => this.#update(), this.#fail);
  }

  #update(): void {
    const { value, other, from, to, range, fee, output } = this.#parts;
    const { dataset } = this;
    const style = unpackStyle(dataset.n ?? '');
    const category = this.#category;
    const rates = this.#rates;
    // Until the rates arrive, the result written in the page is the right one.
    if (category === 'currency' && !rates) return;
    const [input, a, b] = this.#back && to ? [other, to, from] : [value, from, to];
    const amount = parseNumber(input.value, style) ?? Number.NaN;
    // The numeric keyboard of phones has no colon.
    value.inputMode = isPace(from.value) ? 'text' : 'decimal';
    if (to) other.inputMode = isPace(to.value) ? 'text' : 'decimal';
    const now = Date.now();
    const request = { category, value: amount, from: a.value, to: a.value };
    const convert = (target = ''): string | undefined =>
      !Number.isNaN(amount) ? resultText({ ...request, to: target }, style, rates, now) : undefined;
    const set = (selector: string, text: (element: HTMLElement) => string | undefined): void => {
      for (const element of document.querySelectorAll<HTMLElement>(selector)) {
        element.textContent = text(element) ?? '–';
      }
    };

    set('[data-u]', ({ dataset: { u } }) => convert(u));
    set('[data-ban]', ({ dataset: { ban = '' } }) => {
      const [unit = '', size] = ban.split(' ');
      return !Number.isNaN(amount)
        ? bananaText(category, amount, a.value, unit, Number(size), style)
        : undefined;
    });
    if (range) {
      const force = isWindUnit(a.value) ? speedToForce(amount, a.value) : Math.round(amount);
      range.max = a.value === 'bft' ? '12' : '130';
      range.value = String(amount);
      document.querySelectorAll('.wind tbody tr').forEach((row, index) => {
        row.classList.toggle('on', index === force);
      });
    }

    const result = b ? convert(b.value) : '';
    if (b) (this.#back ? value : other).value = result ?? '';
    if (fee && to && rates) {
      const rate = this.#back ? 1 : crossRate(rates, a.value, to.value, now)?.rate;
      const share = Number(fee.value) / 100;
      const parts = [1 - share, share];
      set('[data-net]', () => {
        const part = (parts.shift() ?? 0) * amount * (rate ?? Number.NaN);
        return !Number.isNaN(part)
          ? `${formatNumber(part, style, decimalsOf(to.value), decimalsOf(to.value))} ${to.value}`
          : undefined;
      });
    }

    if (!b || !result) {
      output.textContent = (!Number.isNaN(amount) ? b && dataset.na : dataset.nan) || '';
      return;
    }
    const sign = (select: HTMLSelectElement): string => select.selectedOptions[0]?.dataset.s ?? '';
    const source = document.createElement('span');
    const target = document.createElement('b');
    source.textContent = `${sourceText(request, style)} ${sign(a)} = `;
    target.textContent = `${result} ${sign(b)}`;
    output.replaceChildren(source, target);
  }

  /** Rewrites the rates of the page: its HTML can come from an older cache than the rates. */
  #refreshPage(): void {
    const style = unpackStyle(this.dataset.n ?? '');
    const now = Date.now();
    for (const element of document.querySelectorAll<HTMLElement>('[data-fx]')) {
      const [from = '', to = '', amount, decimals] = (element.dataset.fx ?? '').split(' ');
      const cross = this.#rates && crossRate(this.#rates, from, to, now);
      element.textContent = !cross
        ? (this.dataset.na ?? '')
        : amount
          ? decimals
            ? formatNumber(Number(amount) * cross.rate, style, Number(decimals), Number(decimals))
            : formatMoney(Number(amount) * cross.rate, decimalsOf(to), style)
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
