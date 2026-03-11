import { useEffect, useState } from "react";
import { fetchPreparingOrders, readyKitchenOrder } from "../services/orderservice";
import { CustomerOrderDTO } from "../types";

function formatElapsedTime(createdAt: string) {
  const created = new Date(createdAt).getTime();
  const now = new Date().getTime();
  const diffMs = now - created;

  const minutes = Math.floor(diffMs / 60000);
  const seconds = Math.floor((diffMs % 60000) / 1000);

  return `${minutes}m ${seconds}s`;
}

export default function KitchenDashboard() {
  const [orders, setOrders] = useState<CustomerOrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOrders() {
    try {
      setLoading(true);
      setError("");
      const data = await fetchPreparingOrders();
      setOrders(data);
    } catch (err: any) {
      setError(err.message || "Failed to load kitchen orders.");
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkReady(orderId: number) {
    try {
      await readyKitchenOrder(orderId);
      await loadOrders();
    } catch (err: any) {
      setError(err.message || "Failed to mark order as ready.");
    }
  }

  useEffect(() => {
    loadOrders();
    const interval = setInterval(() => {
      loadOrders();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div style={{ padding: "20px" }}>Loading kitchen orders...</div>;
  }

  return (
    <div style={{ padding: "20px" }}>
      <h1>Kitchen Dashboard</h1>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {orders.length === 0 ? (
        <p>No preparing orders right now.</p>
      ) : (
        <div style={{ display: "grid", gap: "16px" }}>
          {orders.map((order) => (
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
              <p>Time Open: {formatElapsedTime(order.createdAt)}</p>

              <h3>Items</h3>
              <ul>
                {order.items.map((item: any, index: number) => (
                  <li key={item.id ?? index}>
                    {item.name} x{item.quantity}
                  </li>
                ))}
              </ul>

              <button onClick={() => handleMarkReady(order.id)}>
                Mark Ready
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}