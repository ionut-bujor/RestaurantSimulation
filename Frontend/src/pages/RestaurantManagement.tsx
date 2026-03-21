import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ManagementHeader from '../components/ManagementHeader';

interface item {
	menuItemName: string,
	menuItemQuantity: number,
	menuItemId: number
}

interface order {
	id: number,
	tableNumber: number,
	status: string,
	createdAt: string,
	item: item[]
	totalPrice: number,
	paid: boolean,
	waiter: number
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

	}

	return (
		<main>
			<ManagementHeader />
			<div className="flex items-stretch justify-center gap-x-5 p-10 pt-28">
				<div id="salesPanel" className="flex flex-col justify-between gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px]">
					 <div className="flex flex-col gap-y-5">
						<h2 className="text-primary font-bold text-lg tracking-wide text-center">Sales</h2>
					 </div>
				</div>

				<div id="stockPanel" className="flex flex-col justify-between gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px]">
					 <div className="flex flex-col gap-y-5">
						<h2 className="text-primary font-bold text-lg tracking-wide text-center">Stock</h2>
					 </div>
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