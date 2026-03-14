import React, { useState } from "react";
import ButtonlessHeader from "../components/ButtonlessHeader";

const management: React.FC = () => {

	(async () => {
		try {
			const request: Request = new Request("http://localhost:8080/api/v1/users/getAllUsers", {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
				},
				credentials: "include",
				body: new URLSearchParams()
			})

			const response = await fetch(request);
			console.log(response)
		} catch (err) {

		}
	})()

	return (
		<main>
			<ButtonlessHeader />
			<div className="flex items-center justify-center min-h-screen gap-x-5">
				<div id="addPanel" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl">
					<input type="text" placeholder="Email" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl"

					/>
					<input type="text" placeholder="First name" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl"

					/>
					<input type="text" placeholder="Surname" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl"

					/>
					<input type="password" placeholder="Password" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl"

					/>

					<select className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl">
						<option value="CUSTOMER">Customer</option>
						<option value="WAITER">Waiter</option>
						<option value="KITCHEN">Kitchen</option>
					</select>

					<button className="w-full bg-primary text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-darkGreen transition-all shadow-xl shadow-primary/20 active:scale-95">
						Add User
					</button>
				</div>

				<div id="infoPanel" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl min-h-[440px] min-w-[275px]">
					<p className="font-bold text-primary">Name:</p>
					<p className="font-bold text-darkGreen">N/A</p>
					<p className="font-bold text-primary">Email:</p>
					<p className="font-bold text-darkGreen">N/A</p>
					<p className="font-bold text-primary">Role:</p>
					<p className="font-bold text-darkGreen">N/A</p>

					<button className="w-full bg-accent text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-darkGreen transition-all shadow-xl shadow-primary/20 active:scale-95 invisible">
						A
					</button>

					<button className="w-full bg-accent text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-[#8A0821] transition-all shadow-xl shadow-primary/20 active:scale-95">
						Delete User
					</button>

				</div>

				<div id="memberPanel" className="group flex flex-col gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl min-h-[440px] max-h-[440px] min-w-[275px] overflow-y-auto">
					<button className="w-full bg-white text-primary border-primary outline px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-primary hover:text-white hover:outline-primary transition-all shadow-xl shadow-primary/20 active:scale-95">
						Jane Smith
					</button>
				</div>
			</div>
		</main>	
	);
}

export default management;