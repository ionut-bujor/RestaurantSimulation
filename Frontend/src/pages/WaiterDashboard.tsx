import React, { useCallback, useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import CustomerDashboardHeader from "../components/CustomerDashboardHeader";
import Footer from "../components/Footer";
import WaiterReadyToasts, {
  ReadyNotification,
} from "../components/ui/WaiterReadyToasts.tsx";
import AlertCard from "../components/AlertCard";
import CreateAlertForm, { CreateAlertFormValues } from "../components/CreateAlertForm";
import { useAuth } from "../context/AuthContext";
import {
  cancelTableOrder,
  confirmTableOrder,
  deliverTableOrder,
  updateTableOrderItem,
} from "../services/orderservice";
import { CustomerOrderDTO, ItemDTOHelper, Alert } from "../types";
import { findNewlyReadyOrderIds } from "../lib/orderReadyTransitions";

const DELIVERED_REMOVE_DELAY_MS = 4000;
const POLL_INTERVAL_MS = 5000;
const READY_TOAST_TIMEOUT_MS = 7000;
const MAX_READY_TOASTS = 5;

const BASE = "http://localhost:8080/api/v1/waiterDashboard";

// GET /api/v1/waiterDashboard/tables — all unassigned orders
async function fetchUnassignedOrders(): Promise<CustomerOrderDTO[]> {
  const res = await fetch(`${BASE}/tables`, { method: "GET", credentials: "include" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// GET /api/v1/waiterDashboard/myTables — orders assigned to the logged-in waiter
async function fetchMyOrders(): Promise<CustomerOrderDTO[]> {
  const res = await fetch(`${BASE}/myTables`, { method: "GET", credentials: "include" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// POST /api/v1/waiterDashboard/assign/{orderId}
async function assignOrder(orderId: number): Promise<void> {
  const res = await fetch(`${BASE}/assign/${orderId}`, { method: "POST", credentials: "include" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

const WaiterDashboard: React.FC = () => {
  const { isWaiter } = useAuth();

  const [unassignedOrders, setUnassignedOrders] = useState<CustomerOrderDTO[]>([]);
  const [myOrders, setMyOrders] = useState<CustomerOrderDTO[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<number | null>(null);
  const [confirmingOrderId, setConfirmingOrderId] = useState<number | null>(null);
  const [deliveringOrderId, setDeliveringOrderId] = useState<number | null>(null);
  const [assigningOrderId, setAssigningOrderId] = useState<number | null>(null);
  const [editingItemMap, setEditingItemMap] = useState<Record<string, boolean>>({});
  const [readyNotifications, setReadyNotifications] = useState<ReadyNotification[]>([]);

  // Alert State
  const [activeTab, setActiveTab] = useState<'orders' | 'alerts'>('orders');
  const [alerts, setAlerts] = useState<Alert[]>(() => {
    const saved = localStorage.getItem('waiterAlerts');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to read alerts from storage", e);
      }
    }
    return [];
  });

  // Save to localStorage whenever alerts change
  useEffect(() => {
    localStorage.setItem('waiterAlerts', JSON.stringify(alerts));
  }, [alerts]);

  // Sync alerts between tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'waiterAlerts') {
        try {
          setAlerts(e.newValue ? JSON.parse(e.newValue) : []);
        } catch (err) {
          console.error("Sync error in Waiter Dashboard", err);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const deliveryTimersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollingRequestInFlightRef = useRef(false);
  const toastTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const previousOrderStatusRef = useRef<Record<number, string>>({});

  // All orders for display — my assigned orders + unassigned ones not already in myOrders
  const allOrders = [
    ...myOrders,
    ...unassignedOrders.filter((u) => !myOrders.some((m) => m.id === u.id)),
  ];

  const clearToastTimer = useCallback((notificationId: string) => {
    const timer = toastTimersRef.current[notificationId];
    if (!timer) return;
    clearTimeout(timer);
    delete toastTimersRef.current[notificationId];
  }, []);

  const dismissReadyNotification = useCallback(
    (notificationId: string) => {
      clearToastTimer(notificationId);
      setReadyNotifications((prev) => prev.filter((n) => n.id !== notificationId));
    },
    [clearToastTimer]
  );

  const queueReadyNotification = useCallback(
    (orderId: number, table: number) => {
      const notification: ReadyNotification = {
        id: `${orderId}-${Date.now()}`,
        orderId,
        tableNumber: table,
        createdAt: Date.now(),
      };

      let wasAdded = false;

      setReadyNotifications((prev) => {
        const alreadyVisible = prev.some((item) => item.orderId === orderId);
        if (alreadyVisible) return prev;

        wasAdded = true;
        const next = [...prev, notification];
        if (next.length <= MAX_READY_TOASTS) return next;

        const overflow = next.length - MAX_READY_TOASTS;
        const removed = next.slice(0, overflow);
        removed.forEach((item) => clearToastTimer(item.id));
        return next.slice(overflow);
      });

      if (!wasAdded) return;

      toastTimersRef.current[notification.id] = setTimeout(() => {
        dismissReadyNotification(notification.id);
      }, READY_TOAST_TIMEOUT_MS);
    },
    [clearToastTimer, dismissReadyNotification]
  );

  const syncOrderStatusSnapshot = useCallback(
    (nextOrders: CustomerOrderDTO[], notifyOnReadyTransition: boolean) => {
      const { nextStatuses, newlyReadyOrderIds } = findNewlyReadyOrderIds(
        previousOrderStatusRef.current,
        nextOrders
      );

      if (notifyOnReadyTransition) {
        newlyReadyOrderIds.forEach((orderId) => {
          const order = nextOrders.find((o) => o.id === orderId);
          if (order) queueReadyNotification(orderId, order.tableNumber);
        });
      }

      previousOrderStatusRef.current = nextStatuses;
    },
    [queueReadyNotification]
  );

  // Fetch both endpoints and merge
  const refreshAllOrders = useCallback(
    async (notifyOnReadyTransition: boolean) => {
      const [unassigned, mine] = await Promise.all([
        fetchUnassignedOrders(),
        fetchMyOrders(),
      ]);
      setUnassignedOrders(unassigned);
      setMyOrders(mine);
      // Notify based on my assigned orders only (the waiter cares about their own)
      syncOrderStatusSnapshot(mine, notifyOnReadyTransition);
    },
    [syncOrderStatusSnapshot]
  );

  // Initial load
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        await refreshAllOrders(false);
      } catch {
        setError("Could not load orders. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshAllOrders]);

  // Polling
  useEffect(() => {
    pollIntervalRef.current = setInterval(() => {
      if (pollingRequestInFlightRef.current) return;
      pollingRequestInFlightRef.current = true;
      refreshAllOrders(true)
        .catch(() => { })
        .finally(() => {
          pollingRequestInFlightRef.current = false;
        });
    }, POLL_INTERVAL_MS);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [refreshAllOrders]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      Object.values(deliveryTimersRef.current).forEach(clearTimeout);
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      Object.keys(toastTimersRef.current).forEach(clearToastTimer);
    };
  }, [clearToastTimer]);

  if (!isWaiter()) {
    return <Navigate to="/" replace />;
  }

  const isMyOrder = (orderId: number) => myOrders.some((o) => o.id === orderId);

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

  const handleAssignOrder = async (order: CustomerOrderDTO) => {
    setAssigningOrderId(order.id);
    setError(null);
    try {
      await assignOrder(order.id);
      // Re-fetch both lists so server state is the source of truth
      const [unassigned, mine] = await Promise.all([
        fetchUnassignedOrders(),
        fetchMyOrders(),
      ]);
      setUnassignedOrders(unassigned);
      setMyOrders(mine);
    } catch {
      setError("Could not assign order. Please try again.");
    } finally {
      setAssigningOrderId(null);
    }
  };

  const handleConfirmOrder = async (orderId: number) => {
    setConfirmingOrderId(orderId);
    setError(null);
    try {
      const updated = await confirmTableOrder(orderId);
      setMyOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch {
      setError("Could not confirm order. Please try again.");
    } finally {
      setConfirmingOrderId(null);
    }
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
    orders: CustomerOrderDTO[],
    orderId: number,
    menuItemId: number,
    quantityDelta: number,
  ): CustomerOrderDTO[] => {
    return orders.map((order) => {
      if (order.id !== orderId) return order;

      const target = order.items.find((i) => i.menuItemId === menuItemId);
      if (!target) return order;

      const updatedItems = order.items.flatMap((item) => {
        if (item.menuItemId !== menuItemId) return [item];
        const nextQty = item.menuItemQuantity + quantityDelta;
        if (nextQty <= 0) return [];
        return [{ ...item, menuItemQuantity: nextQty }];
      });

      const unitPrice = target.price;
      const nextTotal =
        typeof unitPrice === "number"
          ? Math.max(0, order.totalPrice + quantityDelta * unitPrice)
          : order.totalPrice;

      return { ...order, items: updatedItems, totalPrice: nextTotal };
    });
  };

  const handleUpdateItemQuantity = async (
    orderId: number,
    menuItemId: number,
    quantityDelta: number,
  ) => {
    const itemKey = getItemKey(orderId, menuItemId);
    if (quantityDelta === 0 || editingItemMap[itemKey]) return;

    let previousMyOrders: CustomerOrderDTO[] = [];
    setItemPending(itemKey, true);
    setError(null);

    setMyOrders((prev) => {
      previousMyOrders = prev;
      return applyDeltaLocally(prev, orderId, menuItemId, quantityDelta);
    });

    try {
      const updated = await updateTableOrderItem(orderId, menuItemId, quantityDelta);
      setMyOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (e) {
      setMyOrders(previousMyOrders);
      const message = e instanceof Error ? e.message : "";
      if (message.includes("HTTP 409")) {
        setError("This order is no longer editable because it is not in PLACED status.");
      } else if (message.includes("HTTP 404")) {
        setError("The order or item could not be found. Please refresh.");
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
      setMyOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          if (!updated) return { ...order, status: "CANCELLED" };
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
    if (existingTimer) clearTimeout(existingTimer);

    deliveryTimersRef.current[orderId] = setTimeout(() => {
      setMyOrders((prev) => prev.filter((o) => o.id !== orderId));
      delete deliveryTimersRef.current[orderId];
    }, DELIVERED_REMOVE_DELAY_MS);
  };

  const handleDeliverOrder = async (orderId: number) => {
    if (deliveringOrderId === orderId) return;
    setDeliveringOrderId(orderId);
    setError(null);
    try {
      const updated = await deliverTableOrder(orderId);
      setMyOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      scheduleDeliveredRemoval(orderId);
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      if (message.includes("HTTP 409")) {
        setError("This order can only be delivered when it is in READY status.");
      } else if (message.includes("HTTP 404")) {
        setError("The order could not be found. Please refresh.");
      } else {
        setError("Could not mark order as delivered. Please try again.");
      }
    } finally {
      setDeliveringOrderId(null);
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

  const readyOrdersCount = myOrders.filter((o) => o.status === "READY").length;

  // Group all orders by table for display — all unassigned orders + assigned orders
  const ordersByTable = allOrders.reduce<Record<number, CustomerOrderDTO[]>>((acc, order) => {
    const t = order.tableNumber;
    if (!acc[t]) acc[t] = [];
    acc[t].push(order);
    return acc;
  }, {});

  const sortedTableNumbers = Object.keys(ordersByTable)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <CustomerDashboardHeader />

      <WaiterReadyToasts
        notifications={readyNotifications}
        onDismiss={dismissReadyNotification}
      />

      <main className="flex-grow pt-28 px-6">
        <div className="max-w-6xl mx-auto space-y-10">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <h1 className="text-4xl font-bold text-slate-800">
                {activeTab === 'orders' ? 'Order Board' : 'Alerts Board'}
              </h1>
              {activeTab === 'orders' && readyOrdersCount > 0 && (
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  Ready: {readyOrdersCount}
                </div>
              )}
            </div>

            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('orders')}
                className={`flex-1 sm:flex-none px-6 py-2 rounded-lg font-bold text-sm uppercase tracking-wider transition-all ${activeTab === 'orders'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                Orders
              </button>
              <button
                onClick={() => setActiveTab('alerts')}
                className={`flex-1 sm:flex-none px-6 py-2 rounded-lg font-bold text-sm uppercase tracking-wider transition-all ${activeTab === 'alerts'
                  ? 'bg-white text-blue-600 shadow-sm'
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

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium">
              {error}
            </div>
          )}

          {activeTab === 'orders' ? (
            <>
              {loading && (
                <div className="text-slate-500 font-medium">Loading orders...</div>
              )}

              {!loading && allOrders.length === 0 && (
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-8 text-slate-600 font-medium">
                  No active orders at the moment.
                </div>
              )}

              {sortedTableNumbers.map((tableNumber) => (
                <div key={tableNumber} className="space-y-4">
                  <h2 className="text-2xl font-bold text-slate-800">Table {tableNumber}</h2>

                  {ordersByTable[tableNumber].map((order) => {
                    const mine = isMyOrder(order.id);

                    return (
                      <div
                        key={order.id}
                        className={`grid md:grid-cols-2 gap-8 items-start border rounded-2xl p-6 shadow-sm ${mine
                          ? "border-slate-200 bg-white"
                          : "border-dashed border-slate-300 bg-slate-50/50"
                          }`}
                      >
                        <div className="space-y-4">
                          {!mine && (
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-700">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                              Unassigned
                            </div>
                          )}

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
                                {mine && order.status === "PLACED" && (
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
                          <p className="text-xl font-bold text-blue-600">
                            Total: GBP {order.totalPrice.toFixed(2)}
                          </p>

                          {!mine && (
                            <button
                              onClick={() => handleAssignOrder(order)}
                              disabled={assigningOrderId === order.id}
                              className="w-full mt-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              {assigningOrderId === order.id ? "Assigning..." : "Assign to Me"}
                            </button>
                          )}

                          {mine && (
                            <>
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

                              {order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
                                <button
                                  onClick={() => handleCancelOrder(order.id)}
                                  disabled={cancellingOrderId === order.id}
                                  className="w-full mt-2 px-4 py-2 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                  {cancellingOrderId === order.id ? "Cancelling..." : "Cancel Order"}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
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
