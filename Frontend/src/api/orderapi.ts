import { CustomerOrderDTO, UpdateOrderItemRequest } from "../types";

export type CreateOrderRequest = {
  tableNumber: number;
};

export type AddItemRequest = {
  id: number;
  quantity: number;
};

const BASE_URL = "http://localhost:8080";
const API_PREFIX = "/api/v1";

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${API_PREFIX}${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    ...init,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} ${res.statusText}: ${text}`);
  }

  return res.json();
}

export async function createOrder(req: CreateOrderRequest): Promise<any> {
  return http<any>("/orders", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export async function addItemToOrder(
  orderId: number,
  item: AddItemRequest
): Promise<any> {
  return http<any>(`/orders/${orderId}/items`, {
    method: "POST",
    body: JSON.stringify(item),
  });
}

export async function getOrdersByTable(tableNumber: number): Promise<any[]> {
  return http<any[]>(`/waiterDashboard/table/${tableNumber}`, {
    method: "GET",
  });
}

export async function cancelOrder(orderId: number): Promise<any | null> {
  const res = await fetch(`${BASE_URL}${API_PREFIX}/waiterDashboard/cancelOrder/${orderId}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} ${res.statusText}: ${text}`);
  }

  if (res.status === 204) {
    return null;
  }

  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export async function confirmOrder(orderId: number): Promise<any> {
  return http<any>(`/waiterDashboard/confirmOrder/${orderId}`, {
    method: "POST",
  });
}

export async function deliverOrder(orderId: number): Promise<CustomerOrderDTO> {
  return http<CustomerOrderDTO>(`/waiterDashboard/deliverOrder/${orderId}`, {
    method: "POST",
  });
}

export async function updateOrderItem(
  orderId: number,
  menuItemId: number,
  req: UpdateOrderItemRequest
): Promise<CustomerOrderDTO> {
  return http<CustomerOrderDTO>(`/waiterDashboard/orders/${orderId}/items/${menuItemId}`, {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export async function getAllOrders(): Promise<any[]> {
  return http<any[]>("/orders/allOrders", {
    method: "GET",
  });
}

export async function markOrderReady(orderId: number): Promise<any> {
  return http<any>(`/kitchenDashboard/readyOrder/${orderId}`, {
    method: "POST",
  });
}
