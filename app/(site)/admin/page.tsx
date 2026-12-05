"use client";
import { Badge } from "@/components/ui/Badge";
import { buttonClassName } from "@/components/ui/Button";
import { controlClass } from "@/components/ui/Field";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    AreaChart,
    Area,
    CartesianGrid
} from "recharts";
import React, {useEffect, useRef, useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {useAuth} from "@/context/AuthContext";
import {fetchJson} from "@/lib/api";
import {
    beginAdminSubscriptionSave,
    createAdminSubscriptionSaveState,
    finishAdminSubscriptionSave,
} from "@/lib/adminSubscriptionMutation";
import type {AdminSubscriptionSaveState} from "@/lib/adminSubscriptionMutation";
import {
    Ban,
    BarChart3,
    CheckCircle,
    CreditCard,
    Edit3,
    Eye,
    History,
    Info,
    Loader2,
    Save,
    ShieldAlert,
    ShieldCheck,
    Users,
    X,
    Coins,
    FileText,
} from "lucide-react";
import {MessageSquareReply} from "lucide-react";
import {notify} from "@/lib/notify";

export default function AdminPage() {
    const {isLoggedIn, isLoading, user} = useAuth();
    const router = useRouter();

    const [activeTab, setActiveTab] = useState<"users" | "subscriptions" | "metrics">("users");
    const [usersList, setUsersList] = useState<any[]>([]);
    const [subsList, setSubsList] = useState<any[]>([]);
    const [isFetching, setIsFetching] = useState(true);

    const [editingSubId, setEditingSubId] = useState<string | null>(null);
    const [editTier, setEditTier] = useState("");
    const [editStatus, setEditStatus] = useState("");
    const [editCredits, setEditCredits] = useState<number>(0);
    const [editDays, setEditDays] = useState(0);
    const [isSavingSubscription, setIsSavingSubscription] = useState(false);
    const subscriptionSaveStateRef = useRef<AdminSubscriptionSaveState>(createAdminSubscriptionSaveState());

    const [selectedUserDetail, setSelectedUserDetail] = useState<any | null>(null);
    const [isInspecting, setIsInspecting] = useState(false);

    const [metrics, setMetrics] = useState<any>(null);

    const MASTER_EMAIL = "gimeshaadikari23@gmail.com";

    useEffect(() => {
        if (selectedUserDetail) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [selectedUserDetail]);

    useEffect(() => {
        if (isLoading) return;
        if (!isLoggedIn || user?.role !== "admin") {
            router.push("/");
            return;
        }
        fetchData();
    }, [isLoading, isLoggedIn, user, router]);

    const fetchData = async () => {
        setIsFetching(true);
        try {
            const [usersData, subsData, metricsData] = await Promise.all([
                fetchJson("/admin/users") as Promise<any[]>,
                fetchJson("/admin/subscriptions") as Promise<any[]>,
                fetchJson("/admin/metrics") as Promise<any>
            ]);
            setUsersList(usersData || []);
            setSubsList(subsData || []);
            setMetrics(metricsData);
        } catch (err) {
            console.error("Failed to fetch admin data", err);
        } finally {
            setIsFetching(false);
        }
    };

    const handleInspectUser = async (userId: string) => {
        setIsInspecting(true);
        try {
            const data = await fetchJson(`/admin/users/${userId}/details`) as any;
            setSelectedUserDetail(data);

            if (data.subscription) {
                setEditTier(data.subscription.Tier || "free");
                setEditStatus(data.subscription.Status || "active");
                setEditCredits(0);
            } else {
                setEditTier("free");
                setEditStatus("active");
                setEditCredits(0);
            }
            setEditDays(0);
        } catch (err) {
            notify("Failed to load full user target metrics.");
        } finally {
            setIsInspecting(false);
        }
    };

    const handleBanToggle = async (id: string, email: string) => {
        if (email === MASTER_EMAIL) {
            notify("Action Prevented: Master admin accounts cannot be suspended.", "warning");
            return;
        }
        try {
            const res = await fetchJson(`/admin/users/${id}/ban`, {method: "PATCH"}) as any;
            setUsersList(usersList.map(u => u.ID === id ? {...u, Status: res.updated_status} : u));
            if (selectedUserDetail && selectedUserDetail.user.ID === id) {
                setSelectedUserDetail({
                    ...selectedUserDetail,
                    user: {...selectedUserDetail.user, Status: res.updated_status}
                });
            }
        } catch (err) {
            notify("Failed to update user status.", "error");
        }
    };

    const handleRoleChange = async (id: string, email: string, currentRole: string) => {
        if (email === MASTER_EMAIL) {
            notify("Action Prevented: Master admin roles are unalterable.", "warning");
            return;
        }
        const newRole = currentRole === "admin" ? "user" : "admin";
        if (!confirm(`Change role to ${newRole.toUpperCase()}?`)) return;

        try {
            const res = await fetchJson(`/admin/users/${id}/role`, {
                method: "PATCH",
                body: JSON.stringify({role: newRole})
            }) as any;
            setUsersList(usersList.map(u => u.ID === id ? {...u, Role: res.new_role} : u));
            if (selectedUserDetail && selectedUserDetail.user.ID === id) {
                setSelectedUserDetail({
                    ...selectedUserDetail,
                    user: {...selectedUserDetail.user, Role: res.new_role}
                });
            }
        } catch (err) {
            notify("Failed to update user role.", "error");
        }
    };

    const handleSaveSubscription = async (userId: string, email: string) => {
        if (email === MASTER_EMAIL) {
            notify("Action Prevented: Master admin subscriptions are unalterable.", "warning");
            return;
        }

        // This synchronous ref-backed state closes the same-tick double-click
        // window before React can commit the disabled-button state. The
        // operation key stays attached to the payload so a safe retry replays
        // the same mutation.
        const payload = {
            tier: editTier,
            status: editStatus,
            custom_credits: Number(editCredits),
            days_to_plus: Number(editDays),
        };
        const operation = beginAdminSubscriptionSave(subscriptionSaveStateRef.current, {
            userId,
            tier: payload.tier,
            status: payload.status,
            customCredits: payload.custom_credits,
            daysToPlus: payload.days_to_plus,
        });
        if (!operation) return;
        setIsSavingSubscription(true);

        let succeeded = false;
        try {
            await fetchJson(`/admin/users/${userId}/tier`, {
                method: "PATCH",
                headers: {"Idempotency-Key": operation.key},
                body: JSON.stringify(payload),
            });
            notify("Subscription parameter updates deployed successfully.", "success");
            succeeded = true;
            setEditingSubId(null);
            fetchData();
            if (selectedUserDetail && selectedUserDetail.user.ID === userId) {
                handleInspectUser(userId);
            }
        } catch (err) {
            notify("Failed saving package configuration changes.", "error");
        } finally {
            finishAdminSubscriptionSave(subscriptionSaveStateRef.current, succeeded);
            setIsSavingSubscription(false);
        }
    };

    if (isLoading || isFetching || !isLoggedIn || user?.role !== "admin") {
        return <div className="min-h-screen flex items-center justify-center bg-[var(--background)]"><Loader2
            className="animate-spin text-[var(--foreground)]" size={32}/></div>;
    }

    return (
        <div className="min-h-screen bg-[var(--background)] p-8 text-[var(--foreground)] relative">
            <style>{`
                @keyframes slideInRight {
                    from { transform: translateX(100%); }
                    to { transform: translateX(0); }
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
            `}</style>

            <div className="max-w-6xl mx-auto space-y-8">
                {/* Header */}
                <div
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-[var(--surface)] p-6 border border-[var(--outline)] rounded-[var(--radius-press)]">
                    <div>
                        <h1 className="text-3xl font-display font-medium flex items-center gap-3">
                            <ShieldAlert className="text-[var(--foreground)]"/> Advanced Admin Control Panel
                        </h1>
                        <p className="text-[var(--muted)] text-xs mt-2">Modify live user states, manage
                            limits, inspect user transaction data ledgers, and check platform health logs.</p>
                    </div>
                    <Link
                        href="/admin/content"
                        className={`${buttonClassName("primary","sm")} self-start sm:self-center`}
                    >
                        <FileText size={14}/> Site Content Editor
                    </Link>
                    <Link
                        href="/admin/contact"
                        className={`${buttonClassName("primary","sm")} self-start sm:self-center`}
                    >
                        <MessageSquareReply size={14}/>
                        Support Center
                    </Link>
                </div>

                {/* Tab Row */}
                <div className="flex gap-4 overflow-x-auto border-b border-[var(--outline)] pb-px">
                    <button
                        onClick={() => setActiveTab("users")}
                        className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium transition-colors ${activeTab === "users" ? "border-[var(--primary)] text-[var(--foreground)]" : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"}`}
                    >
                        <Users size={18}/> User Access Matrix ({usersList.length})
                    </button>
                    <button
                        onClick={() => setActiveTab("subscriptions")}
                        className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium transition-colors ${activeTab === "subscriptions" ? "border-[var(--primary)] text-[var(--foreground)]" : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"}`}
                    >
                        <CreditCard size={18}/> Package Status Overrides ({subsList.length})
                    </button>
                    <button
                        onClick={() => setActiveTab("metrics")}
                        className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium transition-colors ${activeTab === "metrics" ? "border-[var(--primary)] text-[var(--foreground)]" : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"}`}
                    >
                        <BarChart3 size={18}/> Analytics Metrics
                    </button>
                </div>

                {/* Users Tab */}
                {activeTab === "users" && (
                    <div
                        className="bg-[var(--surface)] border border-[var(--outline)] rounded-[var(--radius-press)] overflow-hidden ">
                        <div className="overflow-x-auto">
                        <table className="min-w-[760px] w-full text-left text-sm">
                            <thead className="bg-[var(--background)] border-b border-[var(--outline)]">
                            <tr>
                                <th className="p-4 font-semibold">Email Target Address</th>
                                <th className="p-4 font-semibold">Role</th>
                                <th className="p-4 font-semibold">Status</th>
                                <th className="p-4 text-right">Operations & Analytics</th>
                            </tr>
                            </thead>
                            <tbody>
                            {usersList.map((u) => (
                                <tr key={u.ID}
                                    className="border-b border-[var(--outline)] last:border-0 hover:bg-[var(--background)] transition-colors">
                                    <td className="p-4 font-medium flex items-center gap-2">
                                        {u.Email}
                                        {u.Email === MASTER_EMAIL && (
                                            <span title="Immune Master Account"><ShieldCheck size={16}
                                                                                             className="text-[var(--foreground)]"/></span>
                                        )}
                                    </td>
                                    <td className="p-4">
                                            <Badge variant={u.Role === 'admin' ? 'info' : 'neutral'}>{u.Role}</Badge>
                                    </td>
                                    <td className="p-4">
                                            <span
                                                className={`px-2 py-1 rounded-[var(--radius-press)] text-xs font-semibold uppercase ${u.Status === 'active' ? 'bg-[var(--container)] text-[var(--foreground)]' : 'bg-[var(--container)] text-[var(--foreground)]'}`}>
                                                {u.Status}
                                            </span>
                                    </td>
                                    <td className="p-4 flex justify-end gap-2">
                                        <button
                                            onClick={() => handleInspectUser(u.ID)}
                                            className={`${buttonClassName("secondary","sm")} disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)] disabled:shadow-none`}
                                        >
                                            {isInspecting && selectedUserDetail?.user?.ID === u.ID ? (
                                                <Loader2 size={14} className="animate-spin"/>
                                            ) : (
                                                <Eye size={14}/>
                                            )}
                                            Inspect Account
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                        </div>
                    </div>
                )}

                {/* Subscriptions Tab */}
                {activeTab === "subscriptions" && (
                    <div
                        className="bg-[var(--surface)] border border-[var(--outline)] rounded-[var(--radius-press)] overflow-hidden ">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-[var(--background)] border-b border-[var(--outline)]">
                            <tr>
                                <th className="p-4 font-semibold">Associated Account ID</th>
                                <th className="p-4 font-semibold">Tier Level Bracket</th>
                                <th className="p-4 font-semibold">Custom Credits</th>
                                <th className="p-4 font-semibold">Paddle Flow State</th>
                                <th className="p-4 font-semibold">Expiration Bound</th>
                                <th className="p-4 text-right">Overrides</th>
                            </tr>
                            </thead>
                            <tbody>
                            {subsList.map((sub) => {
                                const associatedUser = usersList.find(u => u.ID === sub.UserID);
                                const isMasterSub = associatedUser?.Email === MASTER_EMAIL;
                                const isEditing = editingSubId === sub.ID;

                                return (
                                    <tr key={sub.ID}
                                        className="border-b border-[var(--outline)] last:border-0 hover:bg-[var(--background)] transition-colors">
                                        <td className="p-4 font-mono text-xs text-[var(--muted)]">{sub.UserID}</td>
                                        <td className="p-4">
                                            {isEditing ? (
                                                <select
                                                    value={editTier}
                                                    onChange={(e) => setEditTier(e.target.value)}
                                                    className={`${controlClass}`}
                                                >
                                                    <option value="free">Free Tier</option>
                                                    <option value="plus">Plus Tier</option>
                                                    <option value="pro">Pro Tier</option>
                                                </select>
                                            ) : (
                                                <Badge variant={sub.Tier === 'pro' ? 'accent' : sub.Tier === 'plus' ? 'info' : 'neutral'}>{sub.Tier}</Badge>
                                            )}
                                        </td>
                                        <td className="p-4 font-semibold text-[var(--foreground)] flex items-center gap-1.5">
                                            <Coins size={14}/> {sub.CustomCredits || 0}
                                        </td>
                                        <td className="p-4 capitalize">
                                            {isEditing ? (
                                                <select value={editStatus}
                                                        onChange={(e) => setEditStatus(e.target.value)}
                                                        className={`${controlClass}`}>
                                                    <option value="active">Active</option>
                                                    <option value="canceled">Canceled</option>
                                                    <option value="past_due">Past Due</option>
                                                    <option value="expired">Expired</option>
                                                </select>
                                            ) : sub.Status}
                                        </td>
                                        <td className="p-4 font-mono text-xs">{sub.CurrentPeriodEnd ? new Date(sub.CurrentPeriodEnd).toLocaleDateString() : "-"}</td>
                                        <td className="p-4 text-right">
                                            {isMasterSub ? (
                                                <span
                                                    className="text-xs text-[var(--foreground)] font-semibold px-2">Protected</span>
                                            ) : isEditing ? (
                                                <div className="flex justify-end gap-1.5">
                                                    <button
                                                        onClick={() => handleSaveSubscription(sub.UserID, associatedUser?.Email || "")}
                                                        disabled={isSavingSubscription}
                                                        className="p-1.5 bg-[var(--primary)] text-[var(--on-primary)] rounded-[var(--radius-press)] transition"
                                                    >
                                                        {isSavingSubscription ? <Loader2 size={14} className="animate-spin"/> : <Save size={14}/>}
                                                    </button>
                                                    <button onClick={() => setEditingSubId(null)}
                                                            className="p-1.5 bg-[var(--container)] border border-[var(--outline)] text-xs font-semibold rounded-[var(--radius-press)]">Cancel
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => {
                                                        setEditingSubId(sub.ID);
                                                        setEditTier(sub.Tier);
                                                        setEditStatus(sub.Status);
                                                        setEditCredits(0);
                                                        setEditDays(0);
                                                    }}
                                                    disabled={isSavingSubscription}
                                                    className="p-1.5 bg-[var(--background)] border border-[var(--outline)] rounded-[var(--radius-press)] hover:text-[var(--foreground)] transition-colors"
                                                >
                                                    <Edit3 size={14}/>
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Metrics Tab */}
                {activeTab === "metrics" && metrics && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div
                                className="bg-[var(--surface)] p-6 rounded-[var(--radius-press)] border border-[var(--outline)] flex items-center gap-4">
                                <div className="p-4 bg-[var(--container)] text-[var(--foreground)] rounded-[var(--radius-press)]"><Users size={24}/>
                                </div>
                                <div>
                                    <p className="text-sm text-[var(--muted)] font-medium">Total
                                        Registered Users</p>
                                    <p className="text-2xl font-display font-medium">{metrics.total_users || 0}</p>
                                </div>
                            </div>
                            <div
                                className="bg-[var(--surface)] p-6 rounded-[var(--radius-press)] border border-[var(--outline)] flex items-center gap-4">
                                <div className="p-4 bg-[var(--container)] text-[var(--foreground)] rounded-[var(--radius-press)]"><CreditCard
                                    size={24}/></div>
                                <div>
                                    <p className="text-sm text-[var(--muted)] font-medium">Live Gross
                                        Revenue</p>
                                    <p className="text-2xl font-display font-medium">${(metrics.total_revenue || 0).toFixed(2)}</p>
                                </div>
                            </div>
                            <div
                                className="bg-[var(--surface)] p-6 rounded-[var(--radius-press)] border border-[var(--outline)] flex items-center gap-4">
                                <div className="p-4 bg-[var(--container)] text-[var(--foreground)] rounded-[var(--radius-press)]"><BarChart3 size={24}/>
                                </div>
                                <div>
                                    <p className="text-sm text-[var(--muted)] font-medium">Total
                                        Actions Processed</p>
                                    <p className="text-2xl font-display font-medium">
                                        {metrics.tool_usage?.reduce((acc: number, curr: any) => acc + curr.count, 0) || 0}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div
                                className="bg-[var(--surface)] p-6 rounded-[var(--radius-press)] border border-[var(--outline)] lg:col-span-2">
                                <h3 className="mb-6 flex items-center gap-2 font-display font-medium">
                                    <History size={18} className="text-[var(--foreground)]"/> 30-Day Activity Trend
                                </h3>
                                <div className="h-64">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={metrics.daily_trend || []}>
                                            <defs>
                                                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="var(--ink)" stopOpacity={0.3}/>
                                                    <stop offset="95%" stopColor="var(--ink)" stopOpacity={0}/>
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="var(--outline)"
                                                           vertical={false}/>
                                            <XAxis dataKey="date" stroke="var(--muted)" fontSize={12} tickLine={false}
                                                   axisLine={false}/>
                                            <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false}/>
                                            <Tooltip contentStyle={{
                                                backgroundColor: "var(--surface)",
                                                borderColor: "var(--outline)",
                                                borderRadius: '8px'
                                            }}/>
                                            <Area type="monotone" dataKey="count" stroke="var(--ink)" strokeWidth={3}
                                                  fillOpacity={1} fill="url(#colorCount)"/>
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            <div className="bg-[var(--surface)] p-6 rounded-[var(--radius-press)] border border-[var(--outline)]">
                                <h3 className="mb-2 flex items-center gap-2 font-display font-medium">
                                    <CheckCircle size={18} className="text-[var(--foreground)]"/> Subscription Health
                                </h3>
                                <div className="h-64 flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={metrics.sub_distribution || []}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={80}
                                                paddingAngle={5}
                                                dataKey="count"
                                                nameKey="status"
                                            >
                                                {(metrics.sub_distribution || []).map((entry: any, index: number) => {
                                                    const colors: Record<string, string> = {
                                                        active: "var(--success)",
                                                        canceled: "var(--warning)",
                                                        past_due: "var(--error)",
                                                        expired: "var(--muted)"
                                                    };
                                                    return <Cell key={`cell-${index}`}
                                                                 fill={colors[entry.status] || "var(--ink)"}/>;
                                                })}
                                            </Pie>
                                            <Tooltip contentStyle={{
                                                backgroundColor: "var(--surface)",
                                                borderColor: "var(--outline)",
                                                borderRadius: '8px'
                                            }}/>
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="flex flex-wrap justify-center gap-3 text-xs mt-2">
                                    {(metrics.sub_distribution || []).map((d: any) => (
                                        <div key={d.status}
                                             className="flex items-center gap-1.5 capitalize font-medium">
                                            <span
                                                className={`w-3 h-3 rounded-[var(--radius-press)] ${d.status === 'active' ? 'bg-[var(--success)]' : d.status === 'canceled' ? 'bg-[var(--warning)]' : d.status === 'past_due' ? 'bg-[var(--error)]' : 'bg-[var(--container)]'}`}></span>
                                            {d.status}: {d.count}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="bg-[var(--surface)] p-6 rounded-[var(--radius-press)] border border-[var(--outline)]">
                            <h3 className="mb-6 flex items-center gap-2 font-display font-medium">
                                <BarChart3 size={18} className="text-[var(--foreground)]"/> Lifetime Tool Popularity
                            </h3>
                            <div className="h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={metrics.tool_usage || []}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="var(--outline)" vertical={false}/>
                                        <XAxis dataKey="tool_name" stroke="var(--muted)" fontSize={12} tickLine={false}
                                               axisLine={false}/>
                                        <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false}/>
                                        <Tooltip contentStyle={{
                                            backgroundColor: "var(--surface)",
                                            borderColor: "var(--outline)",
                                            borderRadius: '8px'
                                        }} cursor={{fill: 'var(--background)'}}/>
                                        <Bar dataKey="count" fill="var(--ink)" radius={[4, 4, 0, 0]}/>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Inspect User Animated Side Panel Drawer (No Portal Required) */}
            {selectedUserDetail && (
                <div
                    className="fixed top-[var(--header-h)] inset-x-0 bottom-0 z-[40] flex justify-end bg-[var(--surface)] "
                    style={{animation: 'fadeIn 0.2s ease-out'}}
                    onClick={() => setSelectedUserDetail(null)}
                >
                    <div
                        className="w-full sm:w-[600px] h-full bg-[var(--surface)] p-6 overflow-y-auto border-l border-[var(--outline)] flex flex-col space-y-6"
                        style={{animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)'}}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Panel Header */}
                        <div className="flex items-center justify-between border-b border-[var(--outline)] pb-4">
                            <div>
                                <h2 className="text-xl font-display font-medium flex items-center gap-2">
                                    <Info className="text-[var(--foreground)]" size={20}/> User Analytics Inspector
                                </h2>
                                <p className="text-xs text-[var(--muted)] mt-0.5 font-mono">{selectedUserDetail.user.ID}</p>
                            </div>
                            <button onClick={() => setSelectedUserDetail(null)}
                                    className="p-2 bg-[var(--background)] border border-[var(--outline)] rounded-[var(--radius-press)] hover:text-[var(--foreground)] transition">
                                <X size={18}/>
                            </button>
                        </div>

                        {/* User Overview */}
                        <div
                            className="bg-[var(--background)] border border-[var(--outline)] rounded-[var(--radius-press)] p-5 space-y-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <span className="text-xs text-[var(--muted)] block font-medium">Email Target</span>
                                    <span className="font-semibold text-md flex items-center gap-1.5 mt-0.5 break-all">
                                        {selectedUserDetail.user.Email}
                                        {selectedUserDetail.user.Email === MASTER_EMAIL &&
                                            <ShieldCheck size={16} className="text-[var(--foreground)] flex-shrink-0"/>}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-xs text-[var(--muted)] block font-medium">Joined On</span>
                                    <span
                                        className="font-mono text-xs block mt-1">{new Date(selectedUserDetail.user.CreatedAt).toLocaleString()}</span>
                                </div>
                            </div>

                            <div className="border-t border-[var(--outline)] pt-4 flex flex-wrap gap-2">
                                <button
                                    onClick={() => handleBanToggle(selectedUserDetail.user.ID, selectedUserDetail.user.Email)}
                                    disabled={selectedUserDetail.user.Email === MASTER_EMAIL}
                                    className={`px-3 py-2 rounded-[var(--radius-press)] border text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-40 ${
                                        selectedUserDetail.user.Status === 'active'
                                            ? 'bg-[var(--container)] border-[var(--outline)] text-[var(--foreground)] hover:bg-[var(--container)]'
                                            : 'bg-[var(--container)] border-[var(--outline)] text-[var(--foreground)] hover:bg-[var(--container)]'
                                    }`}
                                >
                                    {selectedUserDetail.user.Status === 'active' ? <><Ban size={14}/> Ban
                                        Account</> : <><CheckCircle size={14}/> Lift Account Ban</>}
                                </button>

                                <button
                                    onClick={() => handleRoleChange(selectedUserDetail.user.ID, selectedUserDetail.user.Email, selectedUserDetail.user.Role)}
                                    disabled={selectedUserDetail.user.Email === MASTER_EMAIL}
                                    className={`${buttonClassName("secondary","sm")} disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)] disabled:shadow-none`}
                                >
                                    Toggle Authorization Role ({selectedUserDetail.user.Role})
                                </button>
                            </div>
                        </div>

                        {/* Plan Config */}
                        <div className="border border-[var(--outline)] bg-[var(--surface)] rounded-[var(--radius-press)] p-5 space-y-4">
                            <h3 className="text-sm flex items-center gap-2 text-[var(--foreground)] font-display font-medium">
                                <CreditCard size={16}/> Live Plan Configuration Overrides
                            </h3>
                            {selectedUserDetail.user.Email === MASTER_EMAIL ? (
                                <p className="text-xs text-[var(--foreground)] font-semibold bg-[var(--container)] border border-[var(--outline)] p-3 rounded-[var(--radius-press)] flex items-center gap-2">
                                    <ShieldCheck size={14}/> Master Administrator profile possesses absolute lifelong
                                    tier clearance exemptions.
                                </p>
                            ) : selectedUserDetail.subscription ? (
                                <div className="space-y-4 text-xs">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        <div>
                                            <label className="text-[var(--muted)] block mb-1">Quota
                                                Tier</label>
                                            <select
                                                value={editTier}
                                                onChange={(e) => setEditTier(e.target.value)}
                                                disabled={isSavingSubscription}
                                                className={`${controlClass}`}
                                            >
                                                <option value="free">Free Plan (5/Day)</option>
                                                <option value="plus">Plus Plan (50/Day)</option>
                                                <option value="pro">Pro Plan (500/Day)</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-[var(--muted)] block mb-1">Paddle
                                                Status</label>
                                            <select
                                                value={editStatus}
                                                onChange={(e) => setEditStatus(e.target.value)}
                                                disabled={isSavingSubscription}
                                                className={`${controlClass}`}
                                            >
                                                <option value="active">Active</option>
                                                <option value="canceled">Canceled</option>
                                                <option value="expired">Expired</option>
                                                <option value="past_due">Past Due</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-[var(--muted)] block mb-1">Grant
                                                Additional Credits</label>
                                            <input
                                                type="number"
                                                value={editCredits}
                                                onChange={(e) => setEditCredits(Number(e.target.value))}
                                                disabled={isSavingSubscription}
                                                className={`${controlClass}`}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[var(--muted)] block mb-1">Add Time
                                                Window</label>
                                            <input
                                                type="number"
                                                placeholder="Days"
                                                onChange={(e) => setEditDays(Number(e.target.value))}
                                                disabled={isSavingSubscription}
                                                className={`${controlClass}`}
                                            />
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleSaveSubscription(selectedUserDetail.user.ID, selectedUserDetail.user.Email)}
                                        disabled={isSavingSubscription}
                                        aria-busy={isSavingSubscription}
                                        className="w-full py-2.5 bg-[var(--primary)] text-[var(--on-primary)] font-semibold rounded-[var(--radius-press)] transition flex items-center justify-center gap-2  text-xs"
                                    >
                                        {isSavingSubscription ? <Loader2 size={14} className="animate-spin"/> : <Save size={14}/>}
                                        {isSavingSubscription ? "Saving Subscription Modifications…" : "Save Subscription Modifications"}
                                    </button>
                                </div>
                            ) : (
                                <p className="text-xs text-[var(--muted)]">No registration tier row
                                    found.</p>
                            )}
                        </div>

                        {/* Ledger History */}
                        <div className="space-y-3">
                            <h3 className="text-sm flex items-center gap-2 font-display font-medium">
                                <History size={16} className="text-[var(--foreground)]"/> Transaction Ledger History
                                ({selectedUserDetail.transactions?.length || 0})
                            </h3>
                            <div
                                className="max-h-40 overflow-y-auto border border-[var(--outline)] rounded-[var(--radius-press)] text-xs bg-[var(--background)]">
                                {selectedUserDetail.transactions?.length === 0 ? (
                                    <p className="p-4 text-[var(--muted)] text-center">No transactions
                                        on record.</p>
                                ) : (
                                    <table className="w-full text-left">
                                        <thead
                                            className="bg-[var(--background)] sticky top-0 border-b border-[var(--outline)]">
                                        <tr>
                                            <th className="p-3">Date</th>
                                            <th className="p-3">Amount</th>
                                            <th className="p-3 text-right">Reference Transaction ID</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {selectedUserDetail.transactions.map((tx: any) => (
                                            <tr key={tx.ID}
                                                className="border-b border-[var(--outline)] last:border-0 hover:bg-[var(--surface)]">
                                                <td className="p-3">{new Date(tx.CreatedAt).toLocaleDateString()}</td>
                                                <td className="p-3 font-semibold text-[var(--foreground)]">{tx.Amount} {tx.Currency}</td>
                                                <td className="p-3 text-right font-mono text-[11px] text-[var(--muted)]">{tx.PaddleTransactionID}</td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>

                        {/* Activity Logs */}
                        <div className="space-y-3 flex-1 flex flex-col pb-4">
                            <h3 className="text-sm flex items-center gap-2 font-display font-medium">
                                <BarChart3 size={16} className="text-[var(--foreground)]"/> Recent Document Activity Logs
                                ({selectedUserDetail.usage_logs?.length || 0})
                            </h3>
                            <div
                                className="flex-1 max-h-56 overflow-y-auto border border-[var(--outline)] rounded-[var(--radius-press)] text-xs bg-[var(--background)]">
                                {selectedUserDetail.usage_logs?.length === 0 ? (
                                    <p className="p-4 text-[var(--muted)] text-center">No operational
                                        logs captured within current parameters window.</p>
                                ) : (
                                    <table className="w-full text-left">
                                        <thead
                                            className="bg-[var(--background)] sticky top-0 border-b border-[var(--outline)]">
                                        <tr>
                                            <th className="p-3">Timestamp</th>
                                            <th className="p-3">Tool Engine Module</th>
                                            <th className="p-3 text-right">Pages Count</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {selectedUserDetail.usage_logs.map((log: any) => (
                                            <tr key={log.ID}
                                                className="border-b border-[var(--outline)] last:border-0 hover:bg-[var(--surface)]">
                                                <td className="p-3 font-mono text-[11px] text-[var(--muted)]">{new Date(log.CreatedAt).toLocaleString()}</td>
                                                <td className="p-3 font-semibold text-[var(--foreground)] capitalize">{log.ToolName}</td>
                                                <td className="p-3 text-right font-semibold">{log.PagesCount || 1} Pages</td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
