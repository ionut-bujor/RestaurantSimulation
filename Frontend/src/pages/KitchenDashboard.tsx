import { useEffect, useMemo, useState } from "react";
import CustomerDashboardHeader from "../components/CustomerDashboardHeader";
import Footer from "../components/Footer";
import {
  fetchKitchenOrders,
  readyKitchenOrder,
} from "../services/orderservice";
import { CustomerOrderDTO, ItemDTOHelper } from "../types";

function getElapsedTime(createdAt: string): string {
  const diffMs = Date.now() - new Date(createdAt).getTime();
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const seconds = Math.floor((diffMs % 60000) / 1000);

  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${seconds}s`;
}

function getUrgency(createdAt: string) {
  const diffMs = Date.now() - new Date(createdAt).getTime();
  const minutes = diffMs / 60000;

  if (minutes >= 15) {
    return {
      label: "Overdue",
      card: "border-red-200 bg-red-50",
      badge: "bg-red-100 text-red-700 border-red-200",
      time: "text-red-700",
    };
  }

  if (minutes >= 10) {
    return {
      label: "Attention",
      card: "border-amber-200 bg-amber-50",
      badge: "bg-amber-100 text-amber-700 border-amber-200",
      time: "text-amber-700",
    };
  }

  return {
    label: "On Time",
    card: "border-slate-200 bg-slate-50",
    badge: "bg-green-100 text-green-700 border-green-200",
    time: "text-slate-700",
  };
}

function statusBadge(status: string) {
  const styles: Record<string, string> = {
    PLACED: "bg-yellow-100 text-yellow-800 border-yellow-200",
    PREPARING: "bg-blue-100 text-blue-800 border-blue-200",
    READY: "bg-green-100 text-green-800 border-green-200",
    DELIVERED: "bg-slate-100 text-slate-600 border-slate-200",
  };

  return (
    <span
      className={`inline-block px-2 py-0.5 rounded-full border text-xs font-semibold ${
        styles[status] ?? "bg-slate-100 text-slate-600 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
}

const KitchenDashboard: React.FC = () => {
  const [orders, setOrders] = useState<CustomerOrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionOrderId, setActionOrderId] = useState<number | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const loadOrders = async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);

    try {
      const data = await fetchKitchenOrders();
      setOrders(data);
    } catch {
      setError("Could not load kitchen orders. Please try again.");
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(true);

    const refreshOrders = setInterval(() => {
      loadOrders(false);
    }, 5000);

    const refreshTimer = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);

    return () => {
      clearInterval(refreshOrders);
      clearInterval(refreshTimer);
    };
  }, []);

  useEffect(() => {
    if (!successMessage) return;
    const timeout = setTimeout(() => setSuccessMessage(null), 2500);
    return () => clearTimeout(timeout);
  }, [successMessage]);

  const sortedOrders = useMemo(() => {
    return [...orders].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [orders]);

  const handleMarkReady = async (orderId: number) => {
    setActionOrderId(orderId);
    setError(null);

    try {
      await readyKitchenOrder(orderId);
      setSuccessMessage(`Order #${orderId} marked ready for waiter pickup.`);
      await loadOrders();
    } catch {
      setError("Could not mark order as ready. Please try again.");
    } finally {
      setActionOrderId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <CustomerDashboardHeader />

      <main className="flex-grow pt-28 px-6">
        <div className="max-w-6xl mx-auto space-y-8 pb-20">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-4xl font-bold text-slate-800">
                Kitchen Dashboard
              </h1>
              <p className="text-slate-500 mt-2">
                Track active orders, prepare meals, and notify waiters when food is ready.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm text-slate-600">
              Active Orders: <span className="font-bold text-slate-800">{orders.length}</span>
            </div>
          </div>

          {successMessage && (
            <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-green-700 font-medium">
              {successMessage}
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 font-medium">
              {error}
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-8 text-slate-600 font-medium">
              Loading kitchen orders...
            </div>
          ) : sortedOrders.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-8 text-slate-600 font-medium">
              No active kitchen orders right now.
            </div>
          ) : (
            <div className="space-y-6">
              {sortedOrders.map((order) => {
                const urgency = getUrgency(order.createdAt);

                return (
                  <div
                    key={order.id}
                    className={`grid md:grid-cols-2 gap-8 items-start border rounded-2xl p-6 shadow-sm ${urgency.card}`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <h2 className="text-2xl font-bold text-slate-800">
                          Order #{order.id}
                        </h2>

                        <span
                          className={`inline-block px-3 py-1 rounded-full border text-xs font-semibold ${urgency.badge}`}
                        >
                          {urgency.label}
                        </span>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3 text-slate-700">
                        <p>
                          <span className="font-semibold">Table:</span>{" "}
                          {order.tableNumber}
                        </p>

                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-700">
                            Status:
                          </span>
                          {statusBadge(order.status)}
                        </div>

                        <p className={urgency.time}>
                          <span className="font-semibold">Time Open:</span>{" "}
                          {getElapsedTime(order.createdAt)}
                        </p>

                        <p>
                          <span className="font-semibold">Created:</span>{" "}
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleString()
                            : "N/A"}
                        </p>
                      </div>

                      <div>
                        <h3 className="text-lg font-semibold text-slate-800 mb-3">
                          Items
                        </h3>

                        <div className="space-y-3">
                          {order.items.map((item: ItemDTOHelper, index: number) => (
                            <div
                              key={`${order.id}-${index}`}
                              className="flex justify-between items-center p-4 bg-white rounded-xl border border-slate-100 shadow-sm"
                            >
                              <div>
                                <p className="font-semibold text-slate-800">
                                  {item.menuItemName}
                                </p>
                                <p className="text-sm text-slate-500">
                                  Quantity: {item.menuItemQuantity}
                                </p>
                              </div>

                              <div className="text-right text-slate-700 font-medium">
                                {item.price
                                  ? `£${(
                                      item.menuItemQuantity * item.price
                                    ).toFixed(2)}`
                                  : "-"}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
                        <h3 className="text-lg font-semibold text-slate-800 mb-4">
                          Kitchen Actions
                        </h3>

                        <div className="space-y-3">
                          <button
                            onClick={() => handleMarkReady(order.id)}
                            disabled={actionOrderId === order.id}
                            className="w-full px-4 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            {actionOrderId === order.id
                              ? "Updating..."
                              : "Mark Ready for Waiter"}
                          </button>

                          <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3 text-sm text-slate-600">
                            When an order is marked ready, the waiter can see that it is ready to deliver.
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
                        <h3 className="text-lg font-semibold text-slate-800 mb-2">
                          Time Tracking
                        </h3>
                        <p className="text-slate-600 text-sm">
                          Orders older than 10 minutes are flagged for attention.
                          Orders older than 15 minutes are marked overdue.
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default KitchenDashboard;