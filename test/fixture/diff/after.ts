import { EventEmitter } from 'node:events';

/** A single line on an order. Prices are in cents to avoid float drift. */
export interface LineItem {
  readonly sku: string;
  quantity: number;
  unitPrice: number;
}

export type OrderState = 'draft' | 'paid' | 'shipped' | 'cancelled';

const TAX_RATE = 0.09;
const MAX_ITEMS = 50;
const SKU_PATTERN = /^[A-Z]{3}-\d{4}$/;

export class Order extends EventEmitter {
  #items = new Map<string, LineItem>();
  createdAt = new Date();
  state: OrderState = 'draft';

  constructor(public readonly id: string, private currency = 'EUR') {
    super();
  }

  add(item: LineItem): this {
    if (!SKU_PATTERN.test(item.sku)) throw new RangeError(`bad sku: ${item.sku}`);
    const existing = this.#items.get(item.sku);
    this.#items.set(item.sku, existing ? { ...existing, quantity: existing.quantity + item.quantity } : item);
    this.emit('change', this.total());
    return this;
  }

