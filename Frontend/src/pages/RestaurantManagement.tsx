import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ManagementHeader from '../components/ManagementHeader';

interface item {
	menuItemName: string,
	menuItemQuantity: number,
	menuItemId: number
}

interface waiter {
	id: number,
	email: string,
	passwordHash: string, //this probably shouldn't be here
	role: string,
	firstName: string,
	lastName: string
}

interface order {
	id: number,
	tableNumber: number,
	status: string,
	createdAt: string,
	item: item[]
	totalPrice: number,
	paid: boolean,
	waiter: waiter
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

function getWaiterName(waiter: waiter) {
	if (!waiter) {
		return "Unassigned";
	}

	return waiter.firstName + " " + waiter.lastName;
}
const RestaurantManagement: React.FC = () => {
	const navigate = useNavigate();
	const { user } = useAuth();
	const [orders, setOrders] = useState<order[]>([])
	useEffect(() => {
		(async () => {
			try {
				const request: Request = new Request("http://localhost:8080/api/v1/orders/allOrders", {
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
					credentials: "include",
				});

				const response = await fetch(request);
				if (response.ok) {
					setOrders(await response.json());
				}
			} catch (err) {
				console.log(err);
			}
		})();
	}, []);

	const listOrders = () => {
        if (orders.length === 0) {
            return (
			<div className="w-full bg-white text-primary border-primary outline px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:outline-primary transition-all shadow-xl shadow-primary/20 active:scale-95">
				<p className="text-sm font-medium text-center">No orders found.</p>
			</div>
            );
        }

		return orders.map((order: order) => (
			<div className="w-full bg-white text-primary border-primary outline px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:outline-primary transition-all shadow-xl shadow-primary/20 active:scale-95">
				<h2 className="text-center">Order #{order.id}</h2>
				<h2 className="text-center text-xs italic">Table {order.tableNumber}</h2>
				<h2 className="text-center text-xs italic">{getWaiterName(order.waiter)}</h2>
				<h2 className="text-xs invisible">A</h2>
				<div className="flex items-center justify-center">{statusBadge(order.status)}</div>
			</div>
		))
	}

	return (
		<main>
			<ManagementHeader />
			<div className="flex items-stretch justify-center gap-x-5 p-10 pt-28">
				<div id="salesPanel" className="flex flex-col justify-between gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px]">
					 <div className="flex flex-col gap-y-5">
						<h2 className="text-primary font-bold text-lg tracking-wide text-center">Sales</h2>
					 </div>

					 <p className="font-bold text-primary underline">Revenue:</p>
                     <p id="revenue" className="font-bold text-darkGreen">£152.25</p>
				</div>

				<div id="stockPanel" className="flex flex-col justify-between gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px]">
					 <div className="flex flex-col gap-y-5">
						<h2 className="text-primary font-bold text-lg tracking-wide text-center">Stock</h2>
					 </div>

					 <p className="font-bold text-primary underline">Tomatoes:</p>
                     <p id="revenue" className="font-bold text-darkGreen">75</p>
				</div>

				<div id="ordersPanel" className="flex flex-col justify-between gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px]">
					 <div className="flex flex-col gap-y-5">
						<h2 className="text-primary font-bold text-lg tracking-wide text-center">Orders</h2>
					 </div>

					<div className="flex flex-col gap-y-3">
						{listOrders()}
					</div>
				</div>
			</div>
		</main>
	);
};

export default RestaurantManagement;