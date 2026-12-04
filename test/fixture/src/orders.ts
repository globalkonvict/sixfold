import { EventEmitter } from 'node:events';

/** A single line on an order. Prices are in cents to avoid float drift. */
export interface LineItem {
  readonly sku: string;
  quantity: number;
  unitPrice: number;
}

export type OrderState = 'draft' | 'paid' | 'shipped' | 'cancelled';

const TAX_RATE = 0.0825;
const SKU_PATTERN = /^[A-Z]{3}-\d{4}$/;

export class Order extends EventEmitter {
  #items = new Map<string, LineItem>();
  state: OrderState = 'draft';

  constructor(public readonly id: string, private currency = 'USD') {
    super();
  }

  add(item: LineItem): this {
    if (!SKU_PATTERN.test(item.sku)) throw new RangeError(`bad sku: ${item.sku}`);
    const existing = this.#items.get(item.sku);
    this.#items.set(item.sku, existing ? { ...existing, quantity: existing.quantity + item.quantity } : item);
    this.emit('change', this.total());
    return this;
  }

  total(): number {
    let subtotal = 0;
    for (const { quantity, unitPrice } of this.#items.values()) subtotal += quantity * unitPrice;
    return Math.round(subtotal * (1 + TAX_RATE));
  }

  async pay(gateway: { charge(cents: number, currency: string): Promise<boolean> }) {
    if (this.state !== 'draft') return false;
    const ok = await gateway.charge(this.total(), this.currency);
    this.state = ok ? 'paid' : this.state;
    return ok;
  }
}
