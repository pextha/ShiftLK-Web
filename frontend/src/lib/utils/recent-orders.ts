export interface SavedRecentOrder {
  orderCode: string;
  phone: string;
  whatsappPhone?: string;
  productName: string;
  total: number;
  createdAt: string;
}

const STORAGE_KEY = 'shiftlk_recent_orders';
const MAX_RECENT_ORDERS = 10;

export function getRecentOrders(): SavedRecentOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedRecentOrder =>
        Boolean(item && typeof item.orderCode === 'string' && typeof item.phone === 'string')
    );
  } catch {
    return [];
  }
}

export function saveRecentOrder(order: SavedRecentOrder): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getRecentOrders().filter(
      (item) => item.orderCode.toUpperCase() !== order.orderCode.toUpperCase()
    );
    const updated = [order, ...existing].slice(0, MAX_RECENT_ORDERS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function removeRecentOrder(orderCode: string): SavedRecentOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const updated = getRecentOrders().filter(
      (item) => item.orderCode.toUpperCase() !== orderCode.toUpperCase()
    );
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}
