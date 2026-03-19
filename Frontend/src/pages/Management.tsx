import React, { useEffect, useState } from "react";
import ManagementHeader from "../components/ManagementHeader";
import RoleBadge from "../components/RoleBadge";

interface User {
	id: number;
	email: string;
	role: string;
	firstName: string;
	lastName: string;
}

const Management: React.FC = () => {
	const [users, setUsers] = useState<User[]>([]);
	const [selectedUser, setSelectedUser] = useState<User | undefined>(undefined);

	const [email, setEmail] = useState("");
	const [firstName, setFirstName] = useState("");
	const [lastName, setLastName] = useState("");
	const [password, setPassword] = useState("");
	const [role, setRole] = useState("CUSTOMER");

	const [addError, setAddError] = useState("");
	const [removeError, setRemoveError] = useState("");

	// Issue #101 states
	const [costPrice, setCostPrice] = useState("");
	const [sellingPrice, setSellingPrice] = useState("");

	useEffect(() => {
		const fetchUsers = async () => {
			try {
				const request: Request = new Request("http://localhost:8080/api/v1/users/getAllUsers", {
					method: "GET",
					headers: { "Content-Type": "application/json" },
					credentials: "include",
				});

				const response = await fetch(request);
				if (response.ok) {
					const data = await response.json();
					setUsers(data);
				}
			} catch (err) {
				console.log(err);
			}
		};

		fetchUsers();
	}, []);

	// Issue #101 calculations
	const parsedCostPrice = Number(costPrice);
	const parsedSellingPrice = Number(sellingPrice);

	const hasValidPrices =
		costPrice !== "" &&
		sellingPrice !== "" &&
		!Number.isNaN(parsedCostPrice) &&
		!Number.isNaN(parsedSellingPrice) &&
		parsedCostPrice > 0;

	const minimumSellingPrice = hasValidPrices ? parsedCostPrice * 1.6 : 0;
	const actualMarginPercentage = hasValidPrices
		? ((parsedSellingPrice - parsedCostPrice) / parsedCostPrice) * 100
		: 0;

	const meetsSixtyPercentMargin =
		hasValidPrices && parsedSellingPrice >= minimumSellingPrice;

	const listUsers = () => {
		return users.map((user) => (
			<button
				key={user.id}
				className="w-full bg-white text-primary border-primary outline px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-primary hover:text-white hover:outline-primary transition-all shadow-xl shadow-primary/20 active:scale-95"
				onClick={() => {
					setRemoveError("");
					setSelectedUser(user);
				}}
			>
				<div className="flex flex-col items-center gap-y-2">
					<span>{user.firstName + " " + user.lastName}</span>
					<RoleBadge role={user.role} />
				</div>
			</button>
		));
	};

	return (
		<main>
			<ManagementHeader />
			<div className="flex items-stretch justify-center gap-x-5 p-10 pt-28 flex-wrap">
				<div
					id="addPanel"
					className="flex flex-col justify-between gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px]"
				>
					<div className="flex flex-col gap-y-5">
						<h2 className="text-primary font-bold text-lg tracking-wide text-center">
							Add New User
						</h2>

						<div className="flex flex-col gap-y-1">
							<label className="text-xs font-semibold text-primary tracking-wide">
								Email
							</label>
							<input
								type="text"
								placeholder="Email"
								className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
							/>
						</div>

						<div className="flex flex-col gap-y-1">
							<label className="text-xs font-semibold text-primary tracking-wide">
								First Name
							</label>
							<input
								type="text"
								placeholder="First Name"
								className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
								value={firstName}
								onChange={(e) => setFirstName(e.target.value)}
							/>
						</div>

						<div className="flex flex-col gap-y-1">
							<label className="text-xs font-semibold text-primary tracking-wide">
								Surname
							</label>
							<input
								type="text"
								placeholder="Surname"
								className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
								value={lastName}
								onChange={(e) => setLastName(e.target.value)}
							/>
						</div>

						<div className="flex flex-col gap-y-1">
							<label className="text-xs font-semibold text-primary tracking-wide">
								Password
							</label>
							<input
								type="password"
								placeholder="Password"
								className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
						</div>

						<div className="flex flex-col gap-y-1">
							<label className="text-xs font-semibold text-primary tracking-wide">Role</label>
							<select
								className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
								value={role}
								onChange={(e) => setRole(e.target.value)}
							>
								<option value="CUSTOMER">Customer</option>
								<option value="WAITER">Waiter</option>
								<option value="KITCHEN">Kitchen</option>
							</select>
						</div>

						{addError && <p className="text-red-500">{addError}</p>}
					</div>

					<button
						className="w-full flex items-center justify-center gap-2 bg-primary text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-darkGreen transition-all shadow-xl shadow-primary/20 active:scale-95"
						onClick={async () => {
							setAddError("");

							if (!firstName || !lastName || !email || !password || !role) {
								setAddError("Missing Information");
								return;
							}

							try {
								const request: Request = new Request(
									"http://localhost:8080/api/v1/users/adminAddUser",
									{
										method: "POST",
										headers: { "Content-Type": "application/x-www-form-urlencoded" },
										credentials: "include",
										body: new URLSearchParams({ firstName, lastName, email, password, role }),
									}
								);

								const response = await fetch(request);
								if (!response.ok) setAddError("Failed to add user");
							} catch {
								setAddError("Server Error");
							}
						}}
					>
						Add User
						<span className="material-symbols-outlined text-xl leading-none">
							person_add
						</span>
					</button>
				</div>

				<div
					id="infoPanel"
					className="flex flex-col justify-between gap-y-8 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px]"
				>
					<div className="flex flex-col gap-y-8">
						<h2 className="text-primary font-bold text-lg tracking-wide text-center">
							Selected User
						</h2>

						<p className="font-bold text-primary underline">Name:</p>
						<p className="font-bold text-darkGreen">
							{selectedUser ? `${selectedUser.firstName} ${selectedUser.lastName}` : "N/A"}
						</p>

						<p className="font-bold text-primary underline">Email:</p>
						<p className="font-bold text-darkGreen">{selectedUser ? selectedUser.email : "N/A"}</p>

						<p className="font-bold text-primary underline">Role:</p>
						<p className="font-bold text-darkGreen">{selectedUser ? selectedUser.role : "N/A"}</p>

						{removeError && <p className="text-red-500">{removeError}</p>}
					</div>

					<button
						className="w-full flex items-center justify-center gap-2 bg-accent text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-[#8A0821] transition-all shadow-xl shadow-primary/20 active:scale-95"
						onClick={async () => {
							setRemoveError("");
							const selectedEmail = selectedUser?.email;
							if (!selectedEmail) {
								setRemoveError("No User Selected");
								return;
							}

							try {
								const request: Request = new Request(
									"http://localhost:8080/api/v1/users/adminRemoveUser",
									{
										method: "POST",
										headers: { "Content-Type": "application/x-www-form-urlencoded" },
										credentials: "include",
										body: new URLSearchParams({ email: selectedEmail }),
									}
								);

								const response = await fetch(request);
								if (!response.ok) setRemoveError("Failed to delete user");
							} catch {
								setRemoveError("Server Error");
							}
						}}
					>
						Delete User
						<span className="material-symbols-outlined text-xl leading-none">
							person_remove
						</span>
					</button>
				</div>

				{/* 60% Margin Calculator */}
				<div
					id="marginPanel"
					className="flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px]"
				>
					<h2 className="text-primary font-bold text-lg tracking-wide text-center">
						60% Margin Checker
					</h2>

					<div className="flex flex-col gap-y-1">
						<label className="text-xs font-semibold text-primary tracking-wide">Cost Price (£)</label>
						<input
							type="number"
							min="0"
							step="0.01"
							placeholder="e.g. 10.00"
							className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
							value={costPrice}
							onChange={(e) => setCostPrice(e.target.value)}
						/>
					</div>

					<div className="flex flex-col gap-y-1">
						<label className="text-xs font-semibold text-primary tracking-wide">Selling Price (£)</label>
						<input
							type="number"
							min="0"
							step="0.01"
							placeholder="e.g. 16.00"
							className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
							value={sellingPrice}
							onChange={(e) => setSellingPrice(e.target.value)}
						/>
					</div>

					<div className="bg-slate-50 rounded-xl p-4 flex flex-col gap-y-3 border border-slate-100">
						<p className="text-sm font-semibold text-primary">Minimum Price for 60% Margin:</p>
						<p className="text-lg font-bold text-darkGreen">
							{hasValidPrices ? `£${minimumSellingPrice.toFixed(2)}` : "Enter valid prices"}
						</p>

						<p className="text-sm font-semibold text-primary">Current Margin:</p>
						<p className="text-lg font-bold text-darkGreen">
							{hasValidPrices ? `${actualMarginPercentage.toFixed(2)}%` : "Enter valid prices"}
						</p>

						<p className="text-sm font-semibold text-primary">Status:</p>
						<p
							className={`text-lg font-bold ${
								hasValidPrices
									? meetsSixtyPercentMargin
										? "text-green-600"
										: "text-red-500"
									: "text-slate-500"
							}`}
						>
							{hasValidPrices
								? meetsSixtyPercentMargin
									? "Meets 60% margin"
									: "Below 60% margin"
								: "Waiting for input"}
						</p>
					</div>
				</div>

				<div
					id="memberPanel"
					className="flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px] max-h-[calc(100vh-10rem)] overflow-y-auto"
				>
					<h2 className="text-primary font-bold text-lg tracking-wide text-center top-0 bg-white pb-2">
						All Users
					</h2>
					{listUsers()}
				</div>
			</div>
		</main>
	);
};

export default Management;