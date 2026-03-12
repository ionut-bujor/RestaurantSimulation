import {
  createOrder,
  addItemToOrder,
  getOrdersByTable,
  confirmOrder,
  getAllOrders,
  markOrderReady,
} from "../api/orderapi";

import { CartItem, CustomerOrderDTO } from "../types";

export async function placeOrder(params: {
  userId: number;
  tableNumber: number;
  cart: CartItem[];
}) {
  const { userId, tableNumber, cart } = params;

  if (!userId) {
    throw new Error("You must be logged in to place an order.");
  }

  if (!Number.isInteger(tableNumber) || tableNumber <= 0) {
    throw new Error("Table number must be a positive integer.");
  }

  if (!cart.length) {
    throw new Error("Your basket is empty.");
  }

  const created = await createOrder({ tableNumber });
  const orderId = created?.id;

  if (!orderId) {
    throw new Error("Backend did not return an order id.");
  }

  let updated = created;

  for (const item of cart) {
    updated = await addItemToOrder(orderId, {
      id: Number(item.id),
      quantity: item.quantity,
    });
  }

  return updated;
}

export async function fetchOrdersByTable(
  tableNumber: number
): Promise<CustomerOrderDTO[]> {
  if (!Number.isInteger(tableNumber) || tableNumber <= 0) {
    throw new Error("Table number must be a positive integer.");
  }

  return getOrdersByTable(tableNumber);
}

export async function confirmTableOrder(
  orderId: number
): Promise<CustomerOrderDTO> {
  return confirmOrder(orderId);
}

// kitchen should see newly placed + in progress
export async function fetchKitchenOrders(): Promise<CustomerOrderDTO[]> {
  const orders = await getAllOrders();

  return orders.filter(
    (order) => order.status === "PLACED" || order.status === "PREPARING"
  );
}

// use your existing confirm endpoint as the "start preparing" action
export async function startPreparingKitchenOrder(
  orderId: number
): Promise<CustomerOrderDTO> {
  return confirmOrder(orderId);
}

export async function readyKitchenOrder(
  orderId: number
): Promise<CustomerOrderDTO> {
  return markOrderReady(orderId);
}