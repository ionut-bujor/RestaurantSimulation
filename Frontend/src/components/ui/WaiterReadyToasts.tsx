import React from "react";

export type ReadyNotification = {
  id: string;
  orderId: number;
  tableNumber: number;
  createdAt: number;
};

type WaiterReadyToastsProps = {
  notifications: ReadyNotification[];
  onDismiss: (notificationId: string) => void;
};

const WaiterReadyToasts: React.FC<WaiterReadyToastsProps> = ({
  notifications,
  onDismiss,
}) => {
  if (notifications.length === 0) {
    return null;
  }

  return (
    <div
      className="fixed top-24 right-6 z-50 space-y-3 w-[min(24rem,calc(100vw-2rem))]"
      aria-live="polite"
      aria-label="Waiter ready notifications"
    >
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className="rounded-2xl border border-emerald-200 bg-white/95 backdrop-blur px-4 py-3 shadow-lg"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-emerald-700">Order Ready</p>
              <p className="text-sm text-slate-700">
                Order #{notification.orderId} for table {notification.tableNumber} is ready.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(notification.id)}
              className="shrink-0 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default WaiterReadyToasts;
