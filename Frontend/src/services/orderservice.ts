import {
  createOrder,
  addItemToOrder,
  getOrdersByTable,
  cancelOrder,
  confirmOrder,
  updateOrderItem,
  deliverOrder,
  getAllOrders,
  markOrderReady,
} from "../api/orderapi";
import { CartItem, CustomerOrderDTO } from "../types";

export async function placeOrder(params: {
  userId: number;
  tableNumber: number;
  cart: CartItem[];
}) {
  const { tableNumber, cart } = params;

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

export async function cancelTableOrder(orderId: number): Promise<CustomerOrderDTO | null> {
  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw new Error("Order id must be a positive integer.");
  }

  return cancelOrder(orderId);
}

export async function confirmTableOrder(orderId: number): Promise<CustomerOrderDTO> {
  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw new Error("Order id must be a positive integer.");
  }

  return confirmOrder(orderId);
}

export async function deliverTableOrder(orderId: number): Promise<CustomerOrderDTO> {
  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw new Error("Order id must be a positive integer.");
  }

  return deliverOrder(orderId);
}

export async function updateTableOrderItem(
  orderId: number,
  menuItemId: number,
  quantityDelta: number,
): Promise<CustomerOrderDTO> {
  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw new Error("Order id must be a positive integer.");
  }

  if (!Number.isInteger(menuItemId) || menuItemId <= 0) {
    throw new Error("Menu item id must be a positive integer.");
  }

  if (!Number.isInteger(quantityDelta) || quantityDelta === 0) {
    throw new Error("Quantity delta must be a non-zero integer.");
  }

  return updateOrderItem(orderId, menuItemId, { quantityDelta });
}

export async function fetchKitchenOrders(): Promise<CustomerOrderDTO[]> {
  const orders = await getAllOrders();
  return orders.filter((order) => order.status === "PREPARING");
}

export async function readyKitchenOrder(orderId: number): Promise<CustomerOrderDTO> {
  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw new Error("Order id must be a positive integer.");
  }

  return markOrderReady(orderId);
}

export async function readyKitchenOrder(
  orderId: number
): Promise<CustomerOrderDTO> {
  return markOrderReady(orderId);
}
>>>>>>> main
