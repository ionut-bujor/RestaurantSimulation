import React from "react";
import { useAuth } from "../context/AuthContext";

interface RoleBadgeProps {
  role?: string;
}

const RoleBadge: React.FC<RoleBadgeProps> = ({ role: providedRole }) => {
  const { isCustomer, isWaiter, isKitchen, isManager } = useAuth();

  const role =
    providedRole ??
    (isManager() ? "Manager"
      : isKitchen() ? "Kitchen"
      : isWaiter() ? "Waiter"
      : isCustomer() ? "Customer"
      : null);

  if (!role) return null;

  return (
    <span className="px-3 py-1 bg-primary text-white rounded-full text-[10px] font-black uppercase tracking-widest">
      {role}
    </span>
  );
};

export default RoleBadge;