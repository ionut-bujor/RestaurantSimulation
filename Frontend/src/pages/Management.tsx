import React, { useState } from "react";
import ButtonlessHeader from "../components/ButtonlessHeader";

interface user {
	id: number,
	email: string,
	role: string,
	firstName: string,
	lastName: string
}

const management: React.FC = () => {
	const [users, setUsers] = useState([]);
	const [selectedUser, setSelectedUser] = useState<user>();
	
	const [email, setEmail] = useState("");
	const [firstName, setFirstName] = useState("");
	const [lastName, setLastName] = useState("");
	const [password, setPassword] = useState("");
	const [role, setRole] = useState("CUSTOMER");

	const [addError, setAddError] = useState("");
	const [removeError, setRemoveError] = useState("");

	(async () => {
		try {
			const request: Request = new Request("http://localhost:8080/api/v1/users/getAllUsers", {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
			})

			const response = await fetch(request);
			if (response.ok) {
				setUsers(await response.json());
			}
		} catch (err) {
			console.log(err);
		}
	})()

	const listUsers = () => {
		return users.map((user: user) => (
			<button key={user.id} className="w-full bg-white text-primary border-primary outline px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-primary hover:text-white hover:outline-primary transition-all shadow-xl shadow-primary/20 active:scale-95"
				onClick={() => {
					setRemoveError("");
					setSelectedUser(user);

					let selectedName = document.getElementById("selectedName");
					let selectedEmail = document.getElementById("selectedEmail");
					let selectedRole = document.getElementById("selectedRole");

					if (!selectedName || !selectedRole || !selectedEmail) {
						return;
					}

					selectedName.innerHTML = user.firstName + " " + user.lastName;
					selectedEmail.innerHTML = user.email;
					selectedRole.innerHTML = user.role;
				}}>
				{user.firstName + " " + user.lastName}
			</button>
		))
	}


	return (
		<main>
			<ButtonlessHeader />
			<div className="flex items-center justify-center min-h-screen gap-x-5">
				<div id="addPanel" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl">
					<h2 className="text-primary font-bold text-lg tracking-wide text-center">Create New User</h2>
					<input type="text" placeholder="Email" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl"
						value={email}
						onChange={(element) => setEmail(element.target.value)}
					/>
					<input type="text" placeholder="First name" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl"
						value={firstName}
						onChange={(element) => setFirstName(element.target.value)}
					/>
					<input type="text" placeholder="Surname" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl"
						value={lastName}
						onChange={(element) => setLastName(element.target.value)}
					/>
					<input type="password" placeholder="Password" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl"
						value={password}
						onChange={(element) => setPassword(element.target.value)}
					/>

					<select className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl"
						value={role}
						onChange={(element) => setRole(element.target.options[element.target.selectedIndex].value)}
					>
						<option value="CUSTOMER">Customer</option>
						<option value="WAITER">Waiter</option>
						<option value="KITCHEN">Kitchen</option>
					</select>

					{addError && <p className="text-red-500">{addError}</p>}

					<button className="w-full flex items-center justify-center gap-2 bg-primary text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-darkGreen transition-all shadow-xl shadow-primary/20 active:scale-95"
						onClick={async () => {
							setAddError("");

							if (!firstName || !lastName || !email || !password || !role) {
								setAddError("Missing Information");
								return;
							}

							try {
								const request: Request = new Request("http://localhost:8080/api/v1/users/adminAddUser", {
									method: "POST",
									headers: {
										"Content-Type": "application/x-www-form-urlencoded",
									},
									credentials: "include",
									body: new URLSearchParams({
										firstName,
										lastName,
										email,
										password,
										role
									})
								})

								const response = await fetch(request);
								if (response.ok) {
									console.log("success");
								}
							} catch (err) {
								setAddError("Server Error");
							}}
						}>
						Add User
						<span className="material-symbols-outlined text-xl leading-none">group_add</span>
					</button>
				</div>

				<div id="infoPanel" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl min-h-[300px] min-w-[275px]">
					<h2 className="text-primary font-bold text-lg tracking-wide text-center">Selected User</h2>					
					<p className="font-bold text-primary">Name:</p>
					<p id="selectedName" className="font-bold text-darkGreen">N/A</p>
					<p className="font-bold text-primary">Email:</p>
					<p id="selectedEmail" className="font-bold text-darkGreen">N/A</p>
					<p className="font-bold text-primary">Role:</p>
					<p id="selectedRole" className="font-bold text-darkGreen">N/A</p>
					
					{removeError && <p className="text-red-500">{removeError}</p>}

					<button className="w-full flex items-center justify-center gap-2 bg-accent text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-[#8A0821] transition-all shadow-xl shadow-primary/20 active:scale-95"
						onClick={async () => {
							setRemoveError("");

							let email = selectedUser?.email;
							if (!email) {
								setRemoveError("No User Selected");
								return;
							}

							try {
								const request: Request = new Request("http://localhost:8080/api/v1/users/adminRemoveUser", {
									method: "POST",
									headers: {
										"Content-Type": "application/x-www-form-urlencoded",
									},
									credentials: "include",
									body: new URLSearchParams({
										email
									})
								})

								const response = await fetch(request);
								if (response.ok) {
									console.log("success");
								}
							} catch (err) {
								setRemoveError("ServerError");
							}}
						}>
						Delete User
						<span className="material-symbols-outlined text-xl leading-none">group_remove</span>
					</button>

				</div>

				<div id="memberPanel" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl min-h-[530px] max-h-[530px] min-w-[275px] overflow-y-auto">
					<h2 className="text-primary font-bold text-lg tracking-wide sticky top-0 bg-white pb-2 text-center">All Users</h2>
					{listUsers()}
				</div>
			</div>
		</main>	
	);
}

export default management;