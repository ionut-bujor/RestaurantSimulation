import React, { useState, useEffect } from "react";
import ManagementHeader from "../components/ManagementHeader";
import RoleBadge from "../components/RoleBadge";

interface user {
    id: number,
    email: string,
    role: string,
    firstName: string,
    lastName: string
}

const ROLE_FILTERS = [
    { label: "CUSTOMER", icon: "person" },
    { label: "WAITER", icon: "room_service" },
    { label: "KITCHEN", icon: "soup_kitchen" },
    { label: "MANAGER", icon: "manage_accounts" },
];

const UserManagement: React.FC = () => {
    const [users, setUsers] = useState<user[]>([]);
    const [selectedUser, setSelectedUser] = useState<user>();

    const [email, setEmail] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("CUSTOMER");

    const [addError, setAddError] = useState("");
    const [removeError, setRemoveError] = useState("");

    const [isEditing, setIsEditing] = useState(false);
    const [editFirstName, setEditFirstName] = useState("");
    const [editLastName, setEditLastName] = useState("");
    const [editEmail, setEditEmail] = useState("");
    const [editRole, setEditRole] = useState("");

    const [searchQuery, setSearchQuery] = useState("");
    const [activeRoleFilters, setActiveRoleFilters] = useState<string[]>([]);

    useEffect(() => {
        (async () => {
            try {
                const request: Request = new Request("http://localhost:8080/api/v1/users/getAllUsers", {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    credentials: "include",
                });

                const response = await fetch(request);
                if (response.ok) {
                    setUsers(await response.json());
                }
            } catch (err) {
                console.log(err);
            }
        })();
    }, []);

    const toggleRoleFilter = (roleLabel: string) => {
        setActiveRoleFilters(prev =>
            prev.includes(roleLabel)
                ? prev.filter(r => r !== roleLabel)
                : [...prev, roleLabel]
        );
    };

    const filteredUsers = users.filter((user: user) => {
        const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
        const matchesSearch =
            searchQuery.trim() === "" ||
            fullName.includes(searchQuery.toLowerCase()) ||
            user.email.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesRole =
            activeRoleFilters.length === 0 ||
            activeRoleFilters.includes(user.role);

        return matchesSearch && matchesRole;
    });

    const listUsers = () => {
        if (filteredUsers.length === 0) {
            return (
                <div className="py-8 text-center">
                    <span className="material-symbols-outlined text-4xl text-slate-200">manage_search</span>
                    <p className="mt-2 text-slate-400 text-sm font-medium">No users found.</p>
                </div>
            );
        }

        return filteredUsers.map((user: user) => (
            <button
                key={user.id}
                className="w-full bg-white text-primary border-primary outline px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-primary hover:text-white hover:outline-primary transition-all shadow-xl shadow-primary/20 active:scale-95"
                onClick={() => {
                    setRemoveError("");
                    setIsEditing(false);
                    setSelectedUser(user);

                    setEditFirstName(user.firstName);
                    setEditLastName(user.lastName);
                    setEditEmail(user.email);
                    setEditRole(user.role);

                    let selectedName = document.getElementById("selectedName");
                    let selectedEmail = document.getElementById("selectedEmail");
                    let selectedRole = document.getElementById("selectedRole");

                    if (!selectedName || !selectedRole || !selectedEmail) return;

                    selectedName.innerHTML = user.firstName + " " + user.lastName;
                    selectedEmail.innerHTML = user.email;
                    selectedRole.innerHTML = user.role;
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
            <div className="flex items-stretch justify-center gap-x-5 p-10 pt-28">

                {/* Add User Panel */}
                <div id="addPanel" className="flex flex-col justify-between gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px]">
                    <div className="flex flex-col gap-y-5">
                        <h2 className="text-primary font-bold text-lg tracking-wide text-center">Add New User</h2>

                        <div className="flex flex-col gap-y-1">
                            <label className="text-xs font-semibold text-primary tracking-wide">Email</label>
                            <input
                                type="text"
                                placeholder="Email"
                                className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
                                value={email}
                                onChange={(element) => setEmail(element.target.value)}
                            />
                        </div>

                        <div className="flex flex-col gap-y-1">
                            <label className="text-xs font-semibold text-primary tracking-wide">First Name</label>
                            <input
                                type="text"
                                placeholder="First Name"
                                className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
                                value={firstName}
                                onChange={(element) => setFirstName(element.target.value)}
                            />
                        </div>

                        <div className="flex flex-col gap-y-1">
                            <label className="text-xs font-semibold text-primary tracking-wide">Surname</label>
                            <input
                                type="text"
                                placeholder="Surname"
                                className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
                                value={lastName}
                                onChange={(element) => setLastName(element.target.value)}
                            />
                        </div>

                        <div className="flex flex-col gap-y-1">
                            <label className="text-xs font-semibold text-primary tracking-wide">Password</label>
                            <input
                                type="password"
                                placeholder="Password"
                                className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
                                value={password}
                                onChange={(element) => setPassword(element.target.value)}
                            />
                        </div>

                        <div className="flex flex-col gap-y-1">
                            <label className="text-xs font-semibold text-primary tracking-wide">Role</label>
                            <select
                                className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
                                value={role}
                                onChange={(element) => setRole(element.target.options[element.target.selectedIndex].value)}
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
                                const request: Request = new Request("http://localhost:8080/api/v1/users/adminAddUser", {
                                    method: "POST",
                                    headers: {
                                        "Content-Type": "application/x-www-form-urlencoded",
                                    },
                                    credentials: "include",
                                    body: new URLSearchParams({ firstName, lastName, email, password, role })
                                });

                                const response = await fetch(request);
                                if (response.ok) {
                                    console.log("success");
                                }
                            } catch (err) {
                                setAddError("Server Error");
                            }
                        }}
                    >
                        Add User
                        <span className="material-symbols-outlined text-xl leading-none">person_add</span>
                    </button>
                </div>

                {/* Selected User Panel */}
                <div id="infoPanel" className="flex flex-col justify-between gap-y-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px]">
                    <div className="flex flex-col gap-y-5">
                        <h2 className="text-primary font-bold text-lg tracking-wide text-center">Selected User</h2>

                        {isEditing ? (
                            <>
                                <div className="flex flex-col gap-y-1">
                                    <label className="text-xs font-semibold text-primary tracking-wide">First Name</label>
                                    <input
                                        type="text"
                                        className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
                                        value={editFirstName}
                                        onChange={(e) => setEditFirstName(e.target.value)}
                                    />
                                </div>

                                <div className="flex flex-col gap-y-1">
                                    <label className="text-xs font-semibold text-primary tracking-wide">Last Name</label>
                                    <input
                                        type="text"
                                        className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
                                        value={editLastName}
                                        onChange={(e) => setEditLastName(e.target.value)}
                                    />
                                </div>

                                <div className="flex flex-col gap-y-1">
                                    <label className="text-xs font-semibold text-primary tracking-wide">Email</label>
                                    <input
                                        type="text"
                                        className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
                                        value={editEmail}
                                        onChange={(e) => setEditEmail(e.target.value)}
                                    />
                                </div>

                                <div className="flex flex-col gap-y-1">
                                    <label className="text-xs font-semibold text-primary tracking-wide">Role</label>
                                    <select
                                        className="bg-white p-3 rounded-xl border border-slate-100 shadow-md"
                                        value={editRole}
                                        onChange={(e) => setEditRole(e.target.value)}
                                    >
                                        <option value="CUSTOMER">Customer</option>
                                        <option value="WAITER">Waiter</option>
                                        <option value="KITCHEN">Kitchen</option>
                                        <option value="MANAGER">Manager</option>
                                    </select>
                                </div>
                            </>
                        ) : (
                            <>
                                <p className="font-bold text-primary underline">Name:</p>
                                <p id="selectedName" className="font-bold text-darkGreen">
                                    {selectedUser ? `${selectedUser.firstName} ${selectedUser.lastName}` : "N/A"}
                                </p>
                                <p className="font-bold text-primary underline">Email:</p>
                                <p id="selectedEmail" className="font-bold text-darkGreen">
                                    {selectedUser?.email ?? "N/A"}
                                </p>
                                <p className="font-bold text-primary underline">Role:</p>
                                <p id="selectedRole" className="font-bold text-darkGreen">
                                    {selectedUser?.role ?? "N/A"}
                                </p>
                            </>
                        )}

                        {removeError && <p className="text-red-500">{removeError}</p>}
                    </div>

                    <div className="flex flex-col gap-y-3">
                        {/* Update / Save / Cancel buttons */}
                        {!isEditing ? (
                            <button
                                className="w-full flex items-center justify-center gap-2 bg-primary text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-darkGreen transition-all shadow-xl shadow-primary/20 active:scale-95"
                                onClick={() => {
                                    setRemoveError("");
                                    if (!selectedUser) {
                                        setRemoveError("No User Selected");
                                        return;
                                    }
                                    setIsEditing(true);
                                }}
                            >
                                Update User
                                <span className="material-symbols-outlined text-xl leading-none">edit</span>
                            </button>
                        ) : (
                            <div className="flex gap-3">
                                <button
                                    className="flex-1 flex items-center justify-center gap-2 bg-primary text-white px-4 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-darkGreen transition-all shadow-xl shadow-primary/20 active:scale-95 text-sm"
                                    onClick={async () => {
                                        setRemoveError("");
                                        if (!editFirstName || !editLastName || !editEmail || !editRole) {
                                            setRemoveError("Missing Information");
                                            return;
                                        }
                                        try {
                                            const request: Request = new Request(`http://localhost:8080/api/v1/users/${selectedUser?.id}`, {
                                                method: "PATCH",
                                                headers: { "Content-Type": "application/json" },
                                                credentials: "include",
                                                body: JSON.stringify({
                                                    firstName: editFirstName,
                                                    lastName: editLastName,
                                                    email: editEmail,
                                                    role: editRole,
                                                })
                                            });
                                            const response = await fetch(request);
                                            if (response.ok) {
                                                const updatedUser = {
                                                    ...selectedUser!,
                                                    firstName: editFirstName,
                                                    lastName: editLastName,
                                                    email: editEmail,
                                                    role: editRole,
                                                };
                                                setSelectedUser(updatedUser);
                                                setUsers(users.map(u =>
                                                    u.id === selectedUser?.id ? updatedUser : u
                                                ));
                                                setIsEditing(false);
                                            } else {
                                                setRemoveError("Update Failed");
                                            }
                                        } catch (err) {
                                            setRemoveError("Server Error");
                                        }
                                    }}
                                >
                                    Save
                                    <span className="material-symbols-outlined text-xl leading-none">check</span>
                                </button>
                                <button
                                    className="flex-1 flex items-center justify-center gap-2 bg-slate-100 text-slate-600 px-4 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95 text-sm"
                                    onClick={() => {
                                        setRemoveError("");
                                        setIsEditing(false);
                                    }}
                                >
                                    Cancel
                                    <span className="material-symbols-outlined text-xl leading-none">close</span>
                                </button>
                            </div>
                        )}

                        {/* Delete button — always visible */}
                        <button
                            className="w-full flex items-center justify-center gap-2 bg-accent text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-[#8A0821] transition-all shadow-xl shadow-primary/20 active:scale-95"
                            onClick={async () => {
                                setRemoveError("");
                                const emailToRemove = selectedUser?.email;
                                if (!emailToRemove) {
                                    setRemoveError("No User Selected");
                                    return;
                                }
                                try {
                                    const request: Request = new Request("http://localhost:8080/api/v1/users/adminRemoveUser", {
                                        method: "POST",
                                        headers: { "Content-Type": "application/x-www-form-urlencoded" },
                                        credentials: "include",
                                        body: new URLSearchParams({ email: emailToRemove })
                                    });
                                    const response = await fetch(request);
                                    if (response.ok) {
                                        setUsers(users.filter(u => u.email !== emailToRemove));
                                        setSelectedUser(undefined);
                                    }
                                } catch (err) {
                                    setRemoveError("Server Error");
                                }
                            }}
                        >
                            Delete User
                            <span className="material-symbols-outlined text-xl leading-none">person_remove</span>
                        </button>
                    </div>
                </div>

                {/* All Users Panel */}
                <div id="memberPanel" className="flex flex-col gap-y-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-2xl w-[300px] max-h-[calc(100vh-10rem)] overflow-y-auto">

                    {/* Title */}
                    <h2 className="text-primary font-bold text-lg tracking-wide text-center top-0 bg-white pb-2 z-10">All Users</h2>

                    {/* Search Bar */}
                    <div className="relative">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg pointer-events-none">search</span>
                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            className="w-full bg-white pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 shadow-sm text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    {/* Role Filter Buttons */}
                    <div className="flex justify-center gap-2">
                        {ROLE_FILTERS.map((filter) => (
                            <button
                                key={filter.label}
                                onClick={() => toggleRoleFilter(filter.label)}
                                title={filter.label.charAt(0) + filter.label.slice(1).toLowerCase()}
                                className={`flex items-center justify-center w-10 h-10 rounded-xl border transition-all ${
                                    activeRoleFilters.includes(filter.label)
                                        ? "bg-primary text-white border-primary shadow-md shadow-primary/20"
                                        : "bg-primary/10 text-primary border-primary/20 hover:bg-primary/20"
                                }`}
                            >
                                <span className="material-symbols-outlined text-lg leading-none">{filter.icon}</span>
                            </button>
                        ))}
                    </div>

                    {/* Divider */}
                    <div className="h-px bg-slate-100" />

                    {/* User List */}
                    <div className="flex flex-col gap-y-3">
                        {listUsers()}
                    </div>

                </div>

            </div>
        </main>
    );
};

export default UserManagement;
