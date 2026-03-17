import React, { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import CustomerDashboardHeader from "../components/CustomerDashboardHeader";
import Footer from "../components/Footer";
import TableNumberForm from "../components/TableNumberForm";
import AlertCard from "../components/AlertCard";
import CreateAlertForm, { CreateAlertFormValues } from "../components/CreateAlertForm";
import { useAuth } from "../context/AuthContext";
import {
  fetchOrdersByTable,
  cancelTableOrder,
  confirmTableOrder,
  deliverTableOrder,
  updateTableOrderItem,
} from "../services/orderservice";
import { CustomerOrderDTO, ItemDTOHelper, Alert } from "../types";

const DELIVERED_REMOVE_DELAY_MS = 4000;

const WaiterDashboard: React.FC = () => {
  const { isWaiter } = useAuth();
  const [tableNumber, setTableNumber] = useState("");
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [orders, setOrders] = useState<CustomerOrderDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<number | null>(null);
  const [confirmingOrderId, setConfirmingOrderId] = useState<number | null>(null);
  const [deliveringOrderId, setDeliveringOrderId] = useState<number | null>(null);
  const [editingItemMap, setEditingItemMap] = useState<Record<string, boolean>>({});
  const deliveryTimersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    return () => {
      Object.values(deliveryTimersRef.current).forEach(clearTimeout);
    };
  }, []);

  const [activeTab, setActiveTab] = useState<'orders' | 'alerts'>('orders');
  const [alerts, setAlerts] = useState<Alert[]>(() => {
    const saved = localStorage.getItem('waiterAlerts');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse alerts from localStorage", e);
      }
    }
    return [];
  });

  // Save to localStorage whenever alerts change
  React.useEffect(() => {
    localStorage.setItem('waiterAlerts', JSON.stringify(alerts));
  }, [alerts]);

  if (!isWaiter()) {
    return <Navigate to="/" replace />;
  }

  const getElapsedTime = (createdAt: string): string => {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const minutes = Math.floor(diffMs / 60000);
    const hours = Math.floor(minutes / 60);
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    return `${minutes}m`;
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PLACED: "bg-yellow-100 text-yellow-800 border-yellow-200",
      PREPARING: "bg-blue-100 text-blue-800 border-blue-200",
      READY: "bg-green-100 text-green-800 border-green-200",
      DELIVERED: "bg-slate-100 text-slate-600 border-slate-200",
      CANCELLED: "bg-red-100 text-red-700 border-red-200",
    };
    return (
      <span className={`inline-block px-2 py-0.5 rounded-full border text-xs font-semibold ${styles[status] ?? "bg-slate-100 text-slate-600 border-slate-200"
        }`}>
        {status}
      </span>
    );
  };

  const handleConfirmOrder = async (orderId: number) => {
    setConfirmingOrderId(orderId);
    setError(null);
    try {
      const updated = await confirmTableOrder(orderId);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch {
      setError("Could not confirm order. Please try again.");
    } finally {
      setConfirmingOrderId(null);
    }
  };

  const handleFetchByTable = async () => {
    const tn = Number(tableNumber);
    if (!Number.isInteger(tn) || tn <= 0) {
      return;
    }

    // Reset previous result before fetching a new table.
    setOrders([]);
    setSelectedTable(null);
    setLoading(true);
    setError(null);

    try {
      const data = await fetchOrdersByTable(tn);
      setOrders(data);
      setSelectedTable(tn);
    } catch {
      setOrders([]);
      setSelectedTable(tn);
      // Fallback while endpoint is pending: show empty table state instead of error.
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAlert = (values: CreateAlertFormValues) => {
    const newAlert: Alert = {
      id: Date.now(),
      tableNumber: values.tableNumber,
      message: values.message,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    setAlerts(prev => [newAlert, ...prev]);
  };

  const handleResolveAlert = (id: number) => {
    setAlerts(prev =>
      prev.map(alert =>
        alert.id === id ? { ...alert, status: 'RESOLVED' } : alert
      )
    );
  };

  const getItemKey = (orderId: number, menuItemId: number) => `${orderId}-${menuItemId}`;

  const setItemPending = (itemKey: string, pending: boolean) => {
    setEditingItemMap((prev) => {
      if (!pending) {
        const next = { ...prev };
        delete next[itemKey];
        return next;
      }
      return { ...prev, [itemKey]: true };
    });
  };

  const applyDeltaLocally = (
    order: CustomerOrderDTO,
    menuItemId: number,
    quantityDelta: number,
  ): CustomerOrderDTO => {
    const target = order.items.find((i) => i.menuItemId === menuItemId);
    if (!target) {
      return order;
    }

    const updatedItems = order.items.flatMap((item: ItemDTOHelper) => {
      if (item.menuItemId !== menuItemId) {
        return [item];
      }

      const nextQty = item.menuItemQuantity + quantityDelta;
      if (nextQty <= 0) {
        return [];
      }

      return [{ ...item, menuItemQuantity: nextQty }];
    });

    // Keep total in sync for immediate visual feedback when price is available.
    const unitPrice = target.price;
    const nextTotal =
      typeof unitPrice === "number"
        ? Math.max(0, order.totalPrice + quantityDelta * unitPrice)
        : order.totalPrice;

    return {
      ...order,
      items: updatedItems,
      totalPrice: nextTotal,
    };
  };

  const handleUpdateItemQuantity = async (
    orderId: number,
    menuItemId: number,
    quantityDelta: number,
  ) => {
    const itemKey = getItemKey(orderId, menuItemId);
    if (quantityDelta === 0 || editingItemMap[itemKey]) {
      return;
    }

    let previousOrders: CustomerOrderDTO[] = [];
    setItemPending(itemKey, true);
    setError(null);

    setOrders((prev: CustomerOrderDTO[]) => {
      previousOrders = prev;
      return prev.map((order: CustomerOrderDTO) => {
        if (order.id !== orderId) {
          return order;
        }
        return applyDeltaLocally(order, menuItemId, quantityDelta);
      });
    });

    try {
      const updated = await updateTableOrderItem(orderId, menuItemId, quantityDelta);
      setOrders((prev: CustomerOrderDTO[]) => prev.map((order: CustomerOrderDTO) => (order.id === updated.id ? updated : order)));
    } catch (e) {
      setOrders(previousOrders);
      const message = e instanceof Error ? e.message : "";
      if (message.includes("HTTP 409")) {
        setError("This order is no longer editable because it is not in PLACED status.");
      } else if (message.includes("HTTP 404")) {
        setError("The order or item could not be found. Please refresh table orders.");
      } else {
        setError("Could not update item quantity. Please try again.");
      }
    } finally {
      setItemPending(itemKey, false);
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    setCancellingOrderId(orderId);
    setError(null);

    try {
      const updated = await cancelTableOrder(orderId);

      setOrders((prev: CustomerOrderDTO[]) =>
        prev.map((order: CustomerOrderDTO) => {
          if (order.id !== orderId) {
            return order;
          }

          if (!updated) {
            return { ...order, status: "CANCELLED" };
          }

          return { ...order, ...updated };
        })
      );
    } catch {
      setError("Could not cancel order. Please try again.");
    } finally {
      setCancellingOrderId(null);
    }
  };

  const scheduleDeliveredRemoval = (orderId: number) => {
    const existingTimer = deliveryTimersRef.current[orderId];
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    deliveryTimersRef.current[orderId] = setTimeout(() => {
      setOrders((prev: CustomerOrderDTO[]) => prev.filter((order: CustomerOrderDTO) => order.id !== orderId));
      delete deliveryTimersRef.current[orderId];
    }, DELIVERED_REMOVE_DELAY_MS);
  };

  const handleDeliverOrder = async (orderId: number) => {
    if (deliveringOrderId === orderId) {
      return;
    }

    setDeliveringOrderId(orderId);
    setError(null);

    try {
      const updated = await deliverTableOrder(orderId);
      setOrders((prev: CustomerOrderDTO[]) => prev.map((o: CustomerOrderDTO) => (o.id === updated.id ? updated : o)));
      scheduleDeliveredRemoval(orderId);
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      if (message.includes("HTTP 409")) {
        setError("This order can only be delivered when it is in READY status.");
      } else if (message.includes("HTTP 404")) {
        setError("The order could not be found. Please refresh table orders.");
      } else {
        setError("Could not mark order as delivered. Please try again.");
      }
    } finally {
      setDeliveringOrderId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <CustomerDashboardHeader />

      <main className="flex-grow pt-28 px-6">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="text-4xl font-bold text-slate-800">
              {activeTab === 'orders' ? 'Order Board' : 'Alerts Board'}
            </h1>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('orders')}
                className={`flex-1 sm:flex-none px-6 py-2 rounded-lg font-bold text-sm uppercase tracking-wider transition-all ${activeTab === 'orders'
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                Orders
              </button>
              <button
                onClick={() => setActiveTab('alerts')}
                className={`flex-1 sm:flex-none px-6 py-2 rounded-lg font-bold text-sm uppercase tracking-wider transition-all ${activeTab === 'alerts'
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                Alerts
                {alerts.filter((a: Alert) => a.status === 'ACTIVE').length > 0 && (
                  <span className="ml-2 px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded-full">
                    {alerts.filter((a: Alert) => a.status === 'ACTIVE').length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {activeTab === 'orders' ? (
            <>
              <TableNumberForm
                value={tableNumber}
                onChange={setTableNumber}
                onSubmit={handleFetchByTable}
                loading={loading}
                errorMessage={error}
                submitLabel="Show Table Orders"
              />

              {selectedTable !== null && !loading && orders.length === 0 && (
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-8 text-slate-600 font-medium">
                  No active orders found for table {selectedTable}.
                </div>
              )}

              {orders.length > 0 && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-slate-800">
                    Orders for Table {selectedTable}
                  </h2>

                  {orders.map((order: CustomerOrderDTO) => (
                    <div
                      key={order.id}
                      className="grid md:grid-cols-2 gap-8 items-start border rounded-2xl p-6 shadow-sm"
                    >
                      <div className="space-y-4">
                        {order.items.map((item: ItemDTOHelper, index: number) => (
                          <div
                            key={`${order.id}-${item.menuItemId}-${index}`}
                            className="flex justify-between items-start p-4 bg-gray-50 rounded-xl shadow-sm border border-slate-100"
                          >
                            <div>
                              <p className="font-semibold text-lg text-slate-800">
                                {item.menuItemName}
                              </p>
                              <p className="text-sm text-slate-500">
                                Quantity: {item.menuItemQuantity}
                              </p>
                            </div>
                            <div className="text-right text-slate-700 flex flex-col items-end gap-2">
                              <span>
                                {item.price
                                  ? `GBP ${(item.menuItemQuantity * item.price).toFixed(2)}`
                                  : "-"}
                              </span>
                              {order.status === "PLACED" && (
                                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1 gap-1 shadow-sm">
                                  <button
                                    onClick={() => handleUpdateItemQuantity(order.id, item.menuItemId, 1)}
                                    disabled={!!editingItemMap[getItemKey(order.id, item.menuItemId)]}
                                    className="px-2.5 py-1 text-xs font-semibold rounded-md bg-green-50 text-green-700 hover:bg-green-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                                  >
                                    +1
                                  </button>
                                  <button
                                    onClick={() => handleUpdateItemQuantity(order.id, item.menuItemId, -1)}
                                    disabled={!!editingItemMap[getItemKey(order.id, item.menuItemId)]}
                                    className="px-2.5 py-1 text-xs font-semibold rounded-md bg-amber-50 text-amber-700 hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                                  >
                                    -1
                                  </button>
                                  <button
                                    onClick={() => handleUpdateItemQuantity(order.id, item.menuItemId, -item.menuItemQuantity)}
                                    disabled={!!editingItemMap[getItemKey(order.id, item.menuItemId)]}
                                    className="px-2.5 py-1 text-xs font-semibold rounded-md bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                                  >
                                    Remove
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-4 pt-2">
                        <p className="text-slate-700">
                          <span className="font-semibold">Order ID:</span> {order.id}
                        </p>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-700">Status:</span>
                          {statusBadge(order.status)}
                        </div>
                        <p className="text-slate-700">
                          <span className="font-semibold">Time in Progress:</span>{" "}
                          {order.createdAt ? getElapsedTime(order.createdAt) : "N/A"}
                        </p>
                        <p className="text-slate-700">
                          <span className="font-semibold">Created:</span>{" "}
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleString()
                            : "N/A"}
                        </p>
                        <p className="text-slate-700">
                          <span className="font-semibold">Paid:</span>{" "}
                          {order.paid ? "Yes" : "No"}
                        </p>
                        <p className="text-xl font-bold text-primary">
                          Total: GBP {order.totalPrice.toFixed(2)}
                        </p>
                        {order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
                          <button
                            onClick={() => handleCancelOrder(order.id)}
                            disabled={cancellingOrderId === order.id}
                            className="w-full mt-2 px-4 py-2 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            {cancellingOrderId === order.id ? "Cancelling..." : "Cancel Order"}
                          </button>
                        )}

                        {order.status === "PLACED" && (
                          <button
                            onClick={() => handleConfirmOrder(order.id)}
                            disabled={confirmingOrderId === order.id}
                            className="w-full mt-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            {confirmingOrderId === order.id ? "Confirming..." : "Confirm Order"}
                          </button>
                        )}

                        {order.status === "READY" && (
                          <button
                            onClick={() => handleDeliverOrder(order.id)}
                            disabled={deliveringOrderId === order.id}
                            className="w-full mt-2 px-4 py-2 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            {deliveringOrderId === order.id ? "Delivering..." : "Mark Delivered"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="grid md:grid-cols-3 gap-8 items-start">
              <div className="md:col-span-1">
                <CreateAlertForm onSubmit={handleCreateAlert} />
              </div>
              <div className="md:col-span-2 space-y-4">
                <h2 className="text-2xl font-bold text-slate-800 mb-6">Active & Recent Alerts</h2>
                {alerts.length === 0 ? (
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 p-8 text-slate-600 font-medium">
                    No alerts have been created yet.
                  </div>
                ) : (
                  alerts.map((alert: Alert) => (
                    <AlertCard key={alert.id} alert={alert} onResolve={handleResolveAlert} />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default WaiterDashboard;
