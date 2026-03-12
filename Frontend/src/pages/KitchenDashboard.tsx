import { useEffect, useMemo, useState } from "react";
import {
  fetchKitchenOrders,
  readyKitchenOrder,
  startPreparingKitchenOrder,
} from "../services/orderservice";
import { CustomerOrderDTO } from "../types";

function formatElapsedTime(createdAt: string) {
  const created = new Date(createdAt).getTime();
  const now = new Date().getTime();
  const diffMs = now - created;

  const minutes = Math.floor(diffMs / 60000);
  const seconds = Math.floor((diffMs % 60000) / 1000);

  return `${minutes}m ${seconds}s`;
}

function isUrgent(createdAt: string) {
  const created = new Date(createdAt).getTime();
  const now = new Date().getTime();
  return now - created >= 15 * 60 * 1000;
}

export default function KitchenDashboard() {
  const [orders, setOrders] = useState<CustomerOrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [, setTick] = useState(0);

  async function loadOrders(showSpinner = false) {
    try {
      if (showSpinner) setLoading(true);
      setError("");
      const data = await fetchKitchenOrders();
      setOrders(data);
    } catch (err: any) {
      setError(err.message || "Failed to load kitchen orders.");
    } finally {
      if (showSpinner) setLoading(false);
    }
  }

  async function handleStartPreparing(orderId: number) {
    try {
      setError("");
      await startPreparingKitchenOrder(orderId);
      await loadOrders();
    } catch (err: any) {
      setError(err.message || "Failed to confirm order.");
    }
  }

  async function handleMarkReady(orderId: number) {
    try {
      setError("");
      await readyKitchenOrder(orderId);
      await loadOrders();
    } catch (err: any) {
      setError(err.message || "Failed to mark order as ready.");
    }
  }

  useEffect(() => {
    loadOrders(true);

    const refreshOrders = setInterval(() => {
      loadOrders();
    }, 5000);

    const refreshTimers = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);

    return () => {
      clearInterval(refreshOrders);
      clearInterval(refreshTimers);
    };
  }, []);

  const sortedOrders = useMemo(() => {
    return [...orders].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [orders]);

  if (loading) {
    return <div style={{ padding: "20px" }}>Loading kitchen orders...</div>;
  }

  return (
    <div style={{ padding: "20px" }}>
      <h1>Kitchen Dashboard</h1>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {sortedOrders.length === 0 ? (
        <p>No active kitchen orders right now.</p>
      ) : (
        <div style={{ display: "grid", gap: "16px" }}>
          {sortedOrders.map((order) => {
            const urgent = isUrgent(order.createdAt);

            return (
              <div
                key={order.id}
                style={{
                  border: "1px solid #ccc",
                  borderRadius: "8px",
                  padding: "16px",
                  backgroundColor: "#fff",
                }}
              >
                <h2>Order #{order.id}</h2>
                <p>Table: {order.tableNumber}</p>
                <p>Status: {order.status}</p>
                <p style={{ color: urgent ? "red" : "inherit", fontWeight: urgent ? 700 : 400 }}>
                  Time Open: {formatElapsedTime(order.createdAt)}
                </p>

                <h3>Items</h3>
                <ul>
                  {order.items?.map((item: any, index: number) => (
                    <li key={item.id ?? index}>
                      {item.name} x{item.quantity}
                    </li>
                  ))}
                </ul>

                <div style={{ display: "flex", gap: "12px", marginTop: "12px" }}>
                  {order.status === "PLACED" && (
                    <button onClick={() => handleStartPreparing(order.id)}>
                      Confirm / Start Preparing
                    </button>
                  )}

                  {order.status === "PREPARING" && (
                    <button onClick={() => handleMarkReady(order.id)}>
                      Mark Ready
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}