import React, { useEffect, useState } from "react";
import Footer from "../components/Footer";
import { CustomerOrderDTO, ItemDTOHelper, MenuItem, Alert } from '../types';
import CustomerDashboardHeader from "../components/CustomerDashboardHeader";
import { Tab } from '../types';
import { menuService } from "../services/menuService";

const CustomerDashboard: React.FC = () => {
  const [orders, setOrders] = useState<CustomerOrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payingTable, setPayingTable] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("current");
  const [editingTableNumber, setEditingTableNumber] = useState<string | null>(null);

  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [targetOrderId, setTargetOrderId] = useState<number | null>(null);

  // Alert system for calling waiter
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

  // Sync alerts between tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'waiterAlerts') {
        try {
          setAlerts(e.newValue ? JSON.parse(e.newValue) : []);
        } catch (err) {
          console.error("Sync error in Customer Dashboard", err);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const fetchDashboard = () => {
    setLoading(true);
    setError(null);

    fetch("http://localhost:8080/dashboard", {
      credentials: "include",
    })
      .then(res => {
        if (!res.ok) throw new Error(`Failed to fetch dashboard: ${res.status}`);
        return res.json();
      })
      .then((data: CustomerOrderDTO[]) => {
        setOrders(data);
      })
      .catch(err => {
        console.error("Fetch error:", err);
        setError("Could not load dashboard. Please try again later.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleAddItem = async (orderId: number, menuItemId: number) => {
    try {
      const res = await fetch(`http://localhost:8080/api/v1/orders/${orderId}/items`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: menuItemId, quantity: 1 }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Failed to add item: ${res.status}`);
      }

      const updatedOrder: CustomerOrderDTO = await res.json();
      setOrders(prev =>
        prev.map(order => (order.id === updatedOrder.id ? updatedOrder : order)),
      );
    } catch (err) {
      console.error("Add item error:", err);
      setError("Could not add item. The kitchen may already be preparing your order.");
    }
  };

  const handleDecreaseItem = async (orderId: number, menuItemId: number) => {
    try {
      const res = await fetch(`http://localhost:8080/api/v1/orders/${orderId}/items`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: menuItemId, quantity: -1 }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Failed to decrease item: ${res.status}`);
      }

      const updatedOrder: CustomerOrderDTO = await res.json();
      setOrders(prev =>
        prev.map(order => (order.id === updatedOrder.id ? updatedOrder : order)),
      );
    } catch (err) {
      console.error("Decrease item error:", err);
      setError("Could not change item. The kitchen may already be preparing your order.");
    }
  };

  const handleRemoveItem = async (orderId: number, menuItemId: number, orderItemCount: number) => {
    // If this is the last item, cancel the whole order instead
    if (orderItemCount === 1) {
      await handleCancelOrder(orderId);
      return;
    }

    try {
      const res = await fetch(
        `http://localhost:8080/api/v1/orders/${orderId}/items/${menuItemId}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Failed to remove item: ${res.status}`);
      }

      const updatedOrder: CustomerOrderDTO = await res.json();
      setOrders(prev =>
        prev.map(order => (order.id === updatedOrder.id ? updatedOrder : order)),
      );
    } catch (err) {
      console.error("Remove item error:", err);
      setError("Could not remove item. The kitchen may already be preparing your order.");
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    try {
      const res = await fetch(`http://localhost:8080/api/v1/orders/${orderId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Failed to cancel order: ${res.status}`);
      }

      setOrders(prev => prev.filter(order => order.id !== orderId));
      setEditingTableNumber(null);
    } catch (err) {
      console.error("Cancel order error:", err);
      setError("Could not cancel order. The kitchen may already be preparing it.");
    }
  };

  const openAddItemDialog = async (orderId: number) => {
    try {
      setError(null);
      const items = await menuService.fetchMenuItems();
      setMenuItems(items);
      setTargetOrderId(orderId);
      setIsAddItemOpen(true);
    } catch (err) {
      console.error("Failed to load menu items", err);
      setError("Could not load menu to add items.");
    }
  };

  const handleAddNewMenuItemToOrder = async (menuItemId: number) => {
    if (targetOrderId == null) return;
    await handleAddItem(targetOrderId, menuItemId);
    setIsAddItemOpen(false);
    setTargetOrderId(null);
  };

  const handlePayOrder = async (tableOrders: CustomerOrderDTO[], tableNumber: string) => {
    setPayingTable(Number(tableNumber));
    try {
      const unpaidOrder = tableOrders.find(order => !order.paid);
      if (!unpaidOrder) return;

      const res = await fetch("http://localhost:8080/api/stripe/create-checkout-session", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: unpaidOrder.id }),
      });

      if (!res.ok) throw new Error("Failed to create checkout session");

      const { url } = await res.json();
      window.location.href = url;
    } catch (err) {
      console.error("Payment error:", err);
      setError("Payment failed. Please try again.");
    } finally {
      setPayingTable(null);
    }
  };

  const handleCallWaiter = (tableNumber: number) => {
    // Read existing alerts
    const saved = localStorage.getItem('waiterAlerts');
    let currentAlerts: Alert[] = [];
    if (saved) {
      try {
        currentAlerts = JSON.parse(saved);
      } catch (e) {
        console.error("Failed to read alerts", e);
      }
    }

    // Prevent spamming: only add if no ACTIVE alert exists for this table
    const hasActive = currentAlerts.some(a => a.tableNumber === tableNumber && a.status === 'ACTIVE');
    if (hasActive) return;

    // Create fresh new alert
    const newAlert: Alert = {
      id: Date.now(),
      tableNumber: tableNumber,
      message: `Need assistance at Table ${tableNumber}.`,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    // Update localStorage
    const updatedAlerts = [newAlert, ...currentAlerts];
    localStorage.setItem('waiterAlerts', JSON.stringify(updatedAlerts));

    // Update local state
    setAlerts(updatedAlerts);
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const currentOrders = orders.filter(order => !(order.paid && order.status === "DELIVERED"));
  const pastOrders = orders.filter(order => order.paid && order.status === "DELIVERED");

  const groupOrders = (orderList: CustomerOrderDTO[]) =>
    orderList.reduce((groups, order) => {
      const table = order.tableNumber;
      if (!groups[table]) groups[table] = [];
      groups[table].push(order);
      return groups;
    }, {} as Record<number, CustomerOrderDTO[]>);

  const groupedCurrent = groupOrders(currentOrders);
  const groupedPast = groupOrders(pastOrders);

  const renderPaymentBadge = (tableOrders: CustomerOrderDTO[]) => {
    const allPaid = tableOrders.every(o => o.paid);
    const somePaid = tableOrders.some(o => o.paid);

    const label = allPaid ? "Paid" : somePaid ? "Partially Paid" : "Requires Payment";
    const color = allPaid
      ? "text-green-600 bg-green-50 border-green-200"
      : somePaid
        ? "text-yellow-600 bg-yellow-50 border-yellow-200"
        : "text-red-600 bg-red-50 border-red-200";

    return (
      <div className={`inline-block px-4 py-1.5 rounded-full border text-sm font-semibold ${color}`}>
        Payment: {label}
      </div>
    );
  };

  const renderOrderGroup = (tableNumber: string, tableOrders: CustomerOrderDTO[], isPast: boolean) => {
    const allItems = tableOrders.flatMap(order =>
      order.items.map(item => ({
        item,
        orderId: order.id,
        orderItemCount: order.items.length,
        orderIsPaid: order.paid,
      })),
    );
    const totalPrice = tableOrders.reduce((sum, order) => sum + order.totalPrice, 0);
    const latestStatus = tableOrders[tableOrders.length - 1].status;
    const latestCreatedAt = tableOrders[tableOrders.length - 1].createdAt;
    const allPaid = tableOrders.every(order => order.paid);
    const isPayingNow = payingTable === Number(tableNumber);
    const placedOrder = tableOrders.find(o => o.status === "PLACED" && !o.paid);
    const isEditing = editingTableNumber === tableNumber;
    const canEdit = !isPast && !!placedOrder;

    return (
      <div key={tableNumber} className="grid md:grid-cols-2 gap-12 items-start border rounded-2xl p-6 shadow-sm">

        {/* Items list */}
        <div className="space-y-4">
          {canEdit && (
            <div className="flex justify-end">
              <button
                onClick={() => setEditingTableNumber(isEditing ? null : tableNumber)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition ${isEditing
                    ? "bg-slate-800 text-white border-slate-800"
                    : "bg-white text-slate-600 border-slate-300 hover:border-slate-500 hover:text-slate-800"
                  }`}
              >
                {isEditing ? "Done" : "Edit Order"}
              </button>
            </div>
          )}

          {allItems.map(({ item, orderId, orderItemCount, orderIsPaid }: {
            item: ItemDTOHelper;
            orderId: number;
            orderItemCount: number;
            orderIsPaid: boolean;
          }, index: number) => (
            <div
              key={`${orderId}-${item.menuItemId}-${index}`}
              className="flex justify-between items-center p-6 bg-gray-50 rounded-2xl shadow-sm border border-slate-100 transition-all duration-300 ease-out hover:shadow-md hover:-translate-y-0.5"
            >
              <div>
                <p className="font-semibold text-lg text-slate-800">{item.menuItemName}</p>
                <p className="text-sm text-slate-500">Quantity: {item.menuItemQuantity}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="transition-opacity duration-300">
                  {item.price ? `£${(item.menuItemQuantity * item.price).toFixed(2)}` : "-"}
                </div>
                {/* Only show edit buttons for unpaid orders */}
                {isEditing && !orderIsPaid && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAddItem(orderId, item.menuItemId)}
                      className="px-3 py-1 text-sm rounded-full bg-green-100 text-green-700 hover:bg-green-200 transition transform active:scale-95"
                    >
                      +1
                    </button>
                    <button
                      onClick={() => handleDecreaseItem(orderId, item.menuItemId)}
                      className="px-3 py-1 text-sm rounded-full bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition transform active:scale-95"
                    >
                      -1
                    </button>
                    <button
                      onClick={() => handleRemoveItem(orderId, item.menuItemId, orderItemCount)}
                      className="px-3 py-1 text-sm rounded-full bg-red-100 text-red-700 hover:bg-red-200 transition transform active:scale-95"
                    >
                      Remove
                    </button>
                  </div>
                )}
                {/* Show a paid badge on items from a paid order when editing */}
                {isEditing && orderIsPaid && (
                  <span className="text-xs text-green-600 font-semibold bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                    Paid
                  </span>
                )}
              </div>
            </div>
          ))}

          <div className="flex justify-between pt-4 border-t">
            <span className="text-xl font-bold">Total</span>
            <span className="text-xl font-bold text-primary">
              £{totalPrice.toFixed(2)}
            </span>
          </div>

          {isEditing && (
            <div className="flex flex-col gap-3 pt-2">
              <button
                onClick={() => openAddItemDialog(placedOrder!.id)}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-2xl text-md font-semibold tracking-wide transition shadow-md active:scale-95"
              >
                + Add Item
              </button>
              <button
                onClick={() => handleCancelOrder(placedOrder!.id)}
                className="w-full bg-white hover:bg-red-50 text-red-600 border border-red-300 py-3 rounded-2xl text-md font-semibold tracking-wide transition shadow-sm active:scale-95"
              >
                Cancel Order
              </button>
            </div>
          )}
        </div>

        {/* Table and status info */}
        <div className="space-y-6 pt-2">
          <div className="text-center space-y-4 border-b-4 border-primary pb-8">
            <h3 className="text-2xl font-bold uppercase tracking-widest text-primary">
              Table Number {tableNumber}
            </h3>
            <p className="text-slate-600">Status: <span className="font-semibold">{latestStatus}</span></p>
            <p className="text-slate-600">
              {isPast ? "Completed at: " : "Created at: "}
              {latestCreatedAt ? new Date(latestCreatedAt).toLocaleString() : "N/A"}
            </p>
            {renderPaymentBadge(tableOrders)}
          </div>

          {!isPast && (
            <>
              {alerts.some(a => a.tableNumber === Number(tableNumber) && a.status === 'ACTIVE') ? (
                <button
                  disabled
                  className="w-full bg-slate-100 text-slate-500 py-4 rounded-2xl text-lg font-semibold tracking-wide transition shadow-sm cursor-not-allowed flex items-center justify-center gap-3"
                >
                  <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                  Waiter Notified
                </button>
              ) : (
                <button
                  onClick={() => handleCallWaiter(Number(tableNumber))}
                  className="w-full bg-primary hover:bg-darkGreen text-white py-4 rounded-2xl text-lg font-semibold tracking-wide transition shadow-xl active:scale-95"
                >
                  Call A Waiter
                </button>
              )}

              {!allPaid && (
                <button
                  onClick={() => handlePayOrder(tableOrders, tableNumber)}
                  disabled={isPayingNow}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white py-4 rounded-2xl text-lg font-semibold tracking-wide transition shadow-xl active:scale-95"
                >
                  {isPayingNow ? "Processing..." : `Pay £${totalPrice.toFixed(2)}`}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <CustomerDashboardHeader />

      <main className="flex-grow pt-28 px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <h2 className="text-4xl font-bold text-slate-800">My Orders</h2>

          {/* Tab navigation */}
          <div className="flex gap-2 border-b border-slate-200">
            <button
              onClick={() => setActiveTab("current")}
              className={`px-6 py-3 text-sm font-bold uppercase tracking-widest transition rounded-t-lg ${activeTab === "current"
                  ? "bg-primary text-white"
                  : "text-slate-500 hover:text-slate-800"
                }`}
            >
              Current Orders
              {currentOrders.length > 0 && (
                <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${activeTab === "current" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}>
                  {Object.keys(groupedCurrent).length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("past")}
              className={`px-6 py-3 text-sm font-bold uppercase tracking-widest transition rounded-t-lg ${activeTab === "past"
                  ? "bg-primary text-white"
                  : "text-slate-500 hover:text-slate-800"
                }`}
            >
              Past Orders
              {pastOrders.length > 0 && (
                <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${activeTab === "past" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}>
                  {Object.keys(groupedPast).length}
                </span>
              )}
            </button>
          </div>

          {/* Current orders tab */}
          {activeTab === "current" && (
            <div className="space-y-12 pb-12">
              {Object.keys(groupedCurrent).length === 0 ? (
                <p className="text-slate-500">You have no active orders.</p>
              ) : (
                Object.entries(groupedCurrent).map(([tableNumber, tableOrders]) =>
                  renderOrderGroup(tableNumber, tableOrders, false)
                )
              )}
            </div>
          )}

          {/* Past orders tab */}
          {activeTab === "past" && (
            <div className="space-y-12 pb-12">
              {Object.keys(groupedPast).length === 0 ? (
                <p className="text-slate-500">You have no past orders.</p>
              ) : (
                Object.entries(groupedPast).map(([tableNumber, tableOrders]) =>
                  renderOrderGroup(tableNumber, tableOrders, true)
                )
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />

      {/* Add item modal */}
      {isAddItemOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-xl font-semibold text-slate-800">Add Item to Order</h3>
              <button
                onClick={() => {
                  setIsAddItemOpen(false);
                  setTargetOrderId(null);
                }}
                className="text-slate-500 hover:text-slate-800 text-2xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3">
              {menuItems.map((menuItem) => (
                <button
                  key={menuItem.id}
                  onClick={() => handleAddNewMenuItemToOrder(Number(menuItem.id))}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 hover:border-primary hover:bg-primary/5 transition text-left"
                >
                  <div>
                    <p className="font-semibold text-slate-800">{menuItem.name}</p>
                    <p className="text-sm text-slate-500">{menuItem.description}</p>
                  </div>
                  <div className="font-semibold text-primary">
                    £{menuItem.price.toFixed(2)}
                  </div>
                </button>
              ))}

              {menuItems.length === 0 && (
                <p className="text-slate-500 text-sm">No menu items available.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;
