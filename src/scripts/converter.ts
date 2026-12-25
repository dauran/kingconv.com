import { decimalsOf, isPace, resultText, sourceText } from '../lib/convert';
import { bananaText } from '../lib/convert/bananas';
import { forceOf } from '../lib/convert/beaufort';
import { isTooCold } from '../lib/convert/units';
import { formatNumber, formatRate, parseNumber, unpackStyle } from '../lib/number';
import { crossRate } from '../lib/rates/age';
import type { Rates } from '../lib/rates/types';

/**
 * Lists of a category: identifier, label, then for units their symbol and the values of the
 * buttons.
 */
type Names = Record<string, [id: string, label: string, symbol?: string, quick?: string[]][]>;

/** Fields of the form, by name. */
interface Parts {
  category?: HTMLSelectElement;
  value: HTMLInputElement;
  from: HTMLSelectElement;
  /** Missing when the converter shows every unit of a category. */
  other: HTMLInputElement;
  to?: HTMLSelectElement;
  range?: HTMLInputElement;
  fee?: RadioNodeList;
  result: HTMLOutputElement;
}

/** An error page is not JSON: it fails like a lost connection. */
const getJson = <T>(url: string): Promise<T> => fetch(url).then((response) => response.json());

class KingConv extends HTMLElement {
  #rates: Rates | undefined;
  #names: Names = {};
  #loading: Record<string, Promise<void> | undefined> = {};
  #style = unpackStyle(this.dataset.n ?? '');

  /** Values of the buttons for each unit. Those of the page win over those of the lists. */
  #quick: Record<string, string[] | undefined> = JSON.parse(this.dataset.q ?? '{}');

  /** The second field was typed last: the first one is then the result. */
  #back = false;

  connectedCallback(): void {
    const { value, from, other, to, category, range } = this.#parts;
    this.addEventListener('submit', (event) => event.preventDefault());
    // On the document: the fees are outside the form.
    document.addEventListener('input', ({ target }) => {
      // The range moves the field typed last: a speed or a force, whichever it shows.
      if (range && target === range) {
        (this.#back ? other : value).value = formatNumber(range.valueAsNumber, this.#style, 0);
      } else if (target === other || target === value) this.#back = target === other;
      this.#update();
    });
    // Another unit, or the end of the typing.
    document.addEventListener('change', ({ target }) => {
      if (category && target === category) this.#changeCategory();
      else this.#adapt();
    });
    this.addEventListener('click', ({ target }) => {
      const button = (target as Element).closest('button');
      if (!button) return;
      if (button.name === 'swap') this.#swap();
      else if (button.name === 'copy') {
        navigator.clipboard.writeText(other.value).then(() => {
          button.textContent = button.dataset.ok ?? '';
          setTimeout(() => {
            button.textContent = button.value;
          }, 2000);
        }, this.#fail);
      } else {
        value.value = button.textContent;
        this.#back = false;
        this.#update();
      }
    });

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
      getJson<Rates>(rates)
        .then((data) => {
          this.#rates = data;
          this.#refreshPage(data);
          this.#update();
        })
        // The figures written in the page stay valid, only the converter needs the file.
        .catch(() => {});
    }
  }

  get #parts(): Parts {
    return (this.querySelector('form') as HTMLFormElement).elements as unknown as Parts;
  }

  get #category(): string {
    return this.#parts.category?.value ?? this.dataset.c ?? '';
  }

  #fail = (): void => {
    this.#parts.result.textContent = this.dataset.err ?? '';
  };

  #swap(): void {
    const { from, to, value, other } = this.#parts;
    const a = from.selectedOptions[0];
    const b = to?.selectedOptions[0];
    // Before the lists are loaded, each one only holds its own option.
    if (to && a && b) {
      this.#choose(from, b);
      this.#choose(to, a);
      // Every other number makes sense in the other unit, but 30 km/h is not a force of 30.
      if (from.value === 'bft' && !this.#back) value.value = other.value;
      this.#adapt();
    }
  }

  #choose(select: HTMLSelectElement, option: HTMLOptionElement): void {
    select.value = option.value;
    // Nothing is selected when the list does not have it.
    if (!select.value) {
      select.append(option.cloneNode(true));
      select.value = option.value;
    }
  }

  /** Writes the buttons and the typed value the way their unit wants: "7:30" or 7.5. */
  #adapt(): void {
    const texts = this.#quick[this.#parts.from.value];
    if (texts) {
      // The stylesheet hides a button left empty: some lists are shorter than others.
      this.querySelectorAll('.quick :not([name])').forEach((button, index) => {
        button.textContent = texts[index] ?? '';
      });
    }
    this.#update(true);
  }

  /** Downloads the names if needed. Units and currencies are two files. */
  #load(category: string): Promise<void> {
    const file = category === 'currency' ? 'currency' : 'units';
    this.#loading[file] ??= getJson<Names>(`${this.dataset.names}${file}.json`).then(
      (names) => {
        Object.assign(this.#names, names);
        for (const [id, , , quick] of Object.values(names).flat()) this.#quick[id] ??= quick;
      },
      (error) => {
        // The next click tries again.
        this.#loading[file] = undefined;
        throw error;
      },
    );
    return this.#loading[file];
  }

  /** Writes the full lists, and keeps the current choices unless others are given. */
  async #fill(choices?: string[]): Promise<void> {
    const category = this.#category;
    await this.#load(category);
    if (category !== this.#category) return;
    const { from, to } = this.#parts;
    [from, to].forEach((select, index) => {
      const choice = choices?.[index] ?? select?.value;
      select?.replaceChildren(
        ...(this.#names[category] ?? []).map(([id, label, symbol]) => {
          const option = new Option(label, id, false, id === choice);
          option.dataset.s = symbol ?? id;
          return option;
        }),
      );
    });
  }

  #changeCategory(): void {
    const category = this.#category;
    const pairs = JSON.parse(this.dataset.pairs ?? '{}') as Record<string, string[]>;
    const king = document.querySelector('.king');
    if (king) {
      king.className = `king k-${category}`;
      const quip = king.querySelector('p');
      if (quip) quip.textContent = pairs[category]?.[2] ?? '';
    }
    this.#fill(pairs[category]).then(() => this.#adapt(), this.#fail);
  }

  /** `rewrite`: nobody is typing, so the typed value can take the format of its unit. */
  #update(rewrite = false): void {
    const { value, other, from, to, range, fee, result: output } = this.#parts;
    const { dataset } = this;
    const style = this.#style;
    const category = this.#category;
    const rates = this.#rates;
    // Until the rates arrive, the result written in the page is the right one.
    if (category === 'currency' && !rates) return;
    const [input, a, b] = this.#back && to ? [other, to, from] : [value, from, to];
    const amount = parseNumber(input.value, style) ?? Number.NaN;
    // The numeric keyboard of phones has no colon.
    value.inputMode = isPace(from.value) ? 'text' : 'decimal';
    if (to) other.inputMode = isPace(to.value) ? 'text' : 'decimal';
    const cold = isTooCold(category, amount, a.value);
    const valid = !cold && !Number.isNaN(amount);
    const now = Date.now();
    const request = { category, value: amount, from: a.value };
    const convert = (target = ''): string | undefined =>
      valid ? resultText({ ...request, to: target }, style, rates, now) : undefined;
    if (
      rewrite &&
      amount >= 0 &&
      (isPace(a.value) || a.value === 'bft' || input.value.includes(':'))
    ) {
      input.value = convert(a.value) ?? input.value;
      // What is computed is always what is shown.
      this.#update();
      return;
    }
    const set = (selector: string, text: (element: HTMLElement) => string | undefined): void => {
      for (const element of document.querySelectorAll<HTMLElement>(selector)) {
        element.textContent = text(element) ?? '–';
      }
    };

    set('[data-u]', ({ dataset: { u } }) => convert(u));
    set('[data-ban]', ({ dataset: { ban = '' } }) => {
      const [unit = '', size] = ban.split(' ');
      return valid ? bananaText(category, amount, a.value, unit, Number(size), style) : undefined;
    });
    if (range) {
      const force = forceOf(amount, a.value);
      range.max = a.value === 'bft' ? '12' : '130';
      range.value = String(amount);
      document.querySelectorAll('.wind tbody tr').forEach((row, index) => {
        row.classList.toggle('on', index === force);
      });
    }

    const result = b ? convert(b.value) : '';
    if (b) (this.#back ? value : other).value = result ?? '';
    if (fee && to && rates) {
      const total = this.#back
        ? amount
        : amount * (crossRate(rates, a.value, to.value, now)?.rate ?? Number.NaN);
      const bank = (total * Number(fee.value)) / 100;
      const parts = [total - bank, bank];
      const decimals = decimalsOf(to.value);
      set('[data-net]', () => {
        const part = formatNumber(parts.shift() ?? 0, style, decimals, decimals);
        return Number.isNaN(total) ? undefined : `${part} ${to.value}`;
      });
    }

    const sign = (select: HTMLSelectElement): string => select.selectedOptions[0]?.dataset.s ?? '';
    if (!b || !result) {
      let message = valid ? b && dataset.na : dataset.nan;
      if (cold) {
        const zero = resultText({ category, value: 0, from: 'k', to: a.value }, style, rates, now);
        message = dataset.cold?.replace('{zero}', `${zero}\u00a0${sign(a)}`);
      }
      output.textContent = message || '';
      return;
    }
    const source = document.createElement('span');
    const target = document.createElement('b');
    source.textContent = `${sourceText(request, style)} ${sign(a)} = `;
    target.textContent = `${result} ${sign(b)}`;
    output.replaceChildren(source, target);
  }

  /** Rewrites the rates of the page: its HTML can come from an older cache than the rates. */
  #refreshPage(rates: Rates): void {
    const style = this.#style;
    const now = Date.now();
    for (const element of document.querySelectorAll<HTMLElement>('[data-fx]')) {
      const [from = '', to = '', amount] = (element.dataset.fx ?? '').split(' ');
      const cross = crossRate(rates, from, to, now);
      const value = Number(amount);
      element.textContent =
        (cross &&
          (amount
            ? resultText({ category: 'currency', value, from, to }, style, rates, now)
            : formatRate(cross.rate, style))) ??
        this.dataset.na ??
        '';
    }
    const time = document.querySelector<HTMLTimeElement>('[data-fx-date]');
    const [from = '', to = ''] = (time?.dataset.fxDate ?? '').split(' ');
    const date = crossRate(rates, from, to, now)?.updatedAt;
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
