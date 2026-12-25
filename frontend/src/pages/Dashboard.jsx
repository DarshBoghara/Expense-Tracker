import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Sidebar from '../components/Sidebar';
import ExpenseList from '../components/ExpenseList';
import ExpenseModal from '../components/ExpenseModal';
import AddMemberModal from '../components/AddMemberModal';
import SettlementView from '../components/SettlementView';
import SettlementHistory from '../components/SettlementHistory';
import SmartInsights from '../components/SmartInsights';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import VoiceExpenseEntry from '../components/VoiceExpenseEntry';
import AdminConsole from '../components/AdminConsole';
import { LogOut, Users, Plus, Activity, IndianRupee, UserPlus, Bell, Sun, Moon, Download, FileText, FileSpreadsheet, Shield, Menu, RefreshCw, Wallet, Receipt, ArrowUpRight, ArrowDownRight, User as UserIcon } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const Dashboard = () => {
    const { user, logout } = useAuth();
    const socket = useSocket();
    const navigate = useNavigate();
    const [currentGroup, setCurrentGroup] = useState(null);
    const [expenses, setExpenses] = useState([]);
    const [balances, setBalances] = useState([]);
    const [settlementRequests, setSettlementRequests] = useState([]);
    const [showExpenseModal, setShowExpenseModal] = useState(false);
    const [showAddMemberModal, setShowAddMemberModal] = useState(false);
    const { isDark, toggleTheme } = useTheme();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [createGroupSignal, setCreateGroupSignal] = useState(0);
    const [groupCount, setGroupCount] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [showAdminConsole, setShowAdminConsole] = useState(false);

    const notificationRef = useRef(null);
    const exportMenuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setShowNotifications(false);
            }
            if (exportMenuRef.current && !exportMenuRef.current.contains(event.target)) {
                setShowExportMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const unreadCount = notifications.filter(n => !n.read).length;

    useEffect(() => {
        if (!user) return;
        const fetchUserData = async () => {
            try {
                const token = localStorage.getItem('token');
                const [invRes, delReqRes] = await Promise.all([
                    axios.get(`${import.meta.env.VITE_API_URL}/api/invitations`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${import.meta.env.VITE_API_URL}/api/delete-requests/pending`, { headers: { Authorization: `Bearer ${token}` } })
                ]);

                const inviteNotifs = invRes.data.map(inv => ({
                    id: inv._id, inviteId: inv._id, isInvite: true,
                    message: `${inv.sender?.name || 'Someone'} invited you to join ${inv.group?.name}`,
                    time: new Date(inv.createdAt), read: false
                }));

                const delReqNotifs = delReqRes.data.map(req => ({
                    id: req._id, delReqId: req._id, isDelReq: true,
                    message: `${req.leader?.name} wants to delete your expense "${req.expense?.title}" in ${req.group?.name || 'the group'}.`,
                    time: new Date(req.createdAt), read: false
                }));

                // Only add if not already in state
                setNotifications(prev => [...inviteNotifs, ...delReqNotifs, ...prev.filter(n => !n.isInvite && !n.isDelReq)]);
            } catch (error) {
                console.error('Failed to fetch user data', error);
            }
        };
        fetchUserData();
    }, [user]);

    const handleAcceptDeleteReq = async (id) => {
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${import.meta.env.VITE_API_URL}/api/delete-requests/${id}/accept`, {}, { headers: { Authorization: `Bearer ${token}` } });
            setNotifications(prev => prev.filter(n => n.delReqId !== id));
        } catch (error) { alert("Failed to accept"); }
    };

    const handleRejectDeleteReq = async (id) => {
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${import.meta.env.VITE_API_URL}/api/delete-requests/${id}/reject`, {}, { headers: { Authorization: `Bearer ${token}` } });
            setNotifications(prev => prev.filter(n => n.delReqId !== id));
        } catch (error) { alert("Failed to reject"); }
    };

    useEffect(() => {
        if (!user || !socket) return;

        const onNewInvitation = (invitation) => {
            setNotifications(prev => [{
                id: invitation._id,
                inviteId: invitation._id,
                isInvite: true,
                message: `${invitation.sender?.name || 'Someone'} invited you to join ${invitation.group?.name}`,
                time: new Date(),
                read: false
            }, ...prev]);
        };

        const onInvitationAccepted = (data) => {
            setNotifications(prev => [{
                id: Date.now().toString(),
                message: `${data.receiverName} accepted your invitation to ${data.groupName}`,
                time: new Date(),
                read: false
            }, ...prev]);
        };

        const onInvitationRejected = (data) => {
            setNotifications(prev => [{
                id: Date.now().toString(),
                message: `${data.receiverName} rejected your invitation to ${data.groupName}`,
                time: new Date(),
                read: false
            }, ...prev]);
        };

        socket.on('new_invitation', onNewInvitation);
        socket.on('invitation_accepted', onInvitationAccepted);
        socket.on('invitation_rejected', onInvitationRejected);

        return () => {
            socket.off('new_invitation', onNewInvitation);
            socket.off('invitation_accepted', onInvitationAccepted);
            socket.off('invitation_rejected', onInvitationRejected);
        };
    }, [user, socket]);

    const handleAcceptInvite = async (inviteId) => {
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${import.meta.env.VITE_API_URL}/api/invitations/${inviteId}/accept`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setNotifications(prev => prev.filter(n => n.inviteId !== inviteId));
            window.location.reload();
        } catch (error) {
            console.error('Error accepting invite', error);
        }
    };

    const handleRejectInvite = async (inviteId) => {
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${import.meta.env.VITE_API_URL}/api/invitations/${inviteId}/reject`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setNotifications(prev => prev.filter(n => n.inviteId !== inviteId));
        } catch (error) {
            console.error('Error rejecting invite', error);
        }
    };

    const refreshCurrentGroup = async () => {
        setIsRefreshing(true);
        try {
            const token = localStorage.getItem('token');
            const { data } = await axios.get(`${import.meta.env.VITE_API_URL}/api/groups/${currentGroup._id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setCurrentGroup(data);
            setRefreshKey(prev => prev + 1);
        } catch (error) {
            console.error('Failed to refresh group', error);
        } finally {
            setIsRefreshing(false);
        }
    };

    useEffect(() => {
        if (!currentGroup || !user) return;

        const fetchGroupData = async () => {
            try {
                const token = localStorage.getItem('token');
                const { data } = await axios.get(`${import.meta.env.VITE_API_URL}/api/expenses/group/${currentGroup._id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setExpenses(data.expenses);
                setBalances(data.balances);

                const settlementsRes = await axios.get(`${import.meta.env.VITE_API_URL}/api/settlements/group/${currentGroup._id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setSettlementRequests(settlementsRes.data);
            } catch (error) {
                console.error('Failed to fetch group expenses', error);
            }
        };

        fetchGroupData();

        // Socket.IO Room Join
        if (socket) {
            socket.emit('join_group', currentGroup._id);

            socket.on('new_expense', (expense) => {
                // If the expense is from another user, we receive it here. 
                // But honestly, just re-fetching is safer to recalculate settlements,
                // or we can just append it. Let's append and then refetch to update settlements cleanly.
                setExpenses((prev) => [expense, ...prev]);
                fetchGroupData(); // Recalculate balances dynamically

                if (expense.paidBy?._id !== user?._id) {
                    setNotifications(prev => [{
                        id: expense._id + Date.now().toString(),
                        message: `${expense.paidBy?.name || 'Someone'} added an expense: ${expense.title}`,
                        time: new Date(),
                        read: false
                    }, ...prev]);
                }
            });

            socket.on('expense_deleted', (expenseId) => {
                setExpenses((prev) => prev.filter(e => e._id !== expenseId));
                fetchGroupData();

                setNotifications(prev => [{
                    id: expenseId + Date.now().toString(),
                    message: `An expense was deleted from the group.`,
                    time: new Date(),
                    read: false
                }, ...prev]);
            });

            socket.on('new_settlement_request', (req) => {
                setSettlementRequests(prev => [req, ...prev.filter(r => r._id !== req._id)]);
                if (req.receiver._id === user?._id) {
                    setNotifications(prev => [{
                        id: req._id + Date.now().toString(),
                        message: `${req.payer?.name} sent a settlement request for Rs. ${req.amount}`,
                        time: new Date(),
                        read: false
                    }, ...prev]);
                }
            });

            socket.on('settlement_accepted', (req) => {
                fetchGroupData();
            });

            socket.on('settlement_rejected', (req) => {
                setSettlementRequests(prev => prev.map(r => r._id === req._id ? req : r));
                if (req.payer._id === user?._id) {
                    setNotifications(prev => [{
                        id: req._id + Date.now().toString(),
                        message: `${req.receiver?.name} rejected your settlement request.`,
                        time: new Date(),
                        read: false
                    }, ...prev]);
                }
            });

            socket.on('new_delete_request', (req) => {
                if (req.targetUser === user?._id || req.targetUser._id === user?._id) {
                    setNotifications(prev => [{
                        id: req._id, delReqId: req._id, isDelReq: true,
                        message: `${req.leader?.name || 'Leader'} wants to delete your expense "${req.expense?.title}".`,
                        time: new Date(), read: false
                    }, ...prev]);
                }
            });

            socket.on('delete_request_accepted', (req) => {
                if (req.leader === user?._id || req.leader._id === user?._id) {
                    setNotifications(prev => [{
                        id: req._id + Date.now().toString(),
                        message: `${req.targetUser?.name || 'User'} accepted your deletion request.`,
                        time: new Date(), read: false
                    }, ...prev]);
                }
            });

            socket.on('delete_request_rejected', (req) => {
                if (req.leader === user?._id || req.leader._id === user?._id) {
                    setNotifications(prev => [{
                        id: req._id + Date.now().toString(),
                        message: `${req.targetUser?.name || 'User'} rejected your deletion request.`,
                        time: new Date(), read: false
                    }, ...prev]);
                }
            });

            socket.on('member_added', (data) => {
                if (currentGroup._id === data.groupId) {
                    refreshCurrentGroup();
                }
            });

            socket.on('user_left', (data) => {
                if (currentGroup._id === data.groupId) {
                    refreshCurrentGroup();
                }
            });
        }

        return () => {
            if (socket) {
                socket.off('new_expense');
                socket.off('expense_deleted');
                socket.off('new_settlement_request');
                socket.off('settlement_accepted');
                socket.off('settlement_rejected');
                socket.off('new_delete_request');
                socket.off('delete_request_accepted');
                socket.off('delete_request_rejected');
                socket.off('member_added');
                socket.off('user_left');
            }
        };
    }, [currentGroup, user, socket]);

    const handleLeaveGroup = async () => {
        if (!window.confirm("Are you sure you want to leave this group?")) return;
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${import.meta.env.VITE_API_URL}/api/groups/${currentGroup._id}/leave`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setCurrentGroup(null);
            alert("You have successfully left the group.");
            window.location.reload();
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to leave group');
        }
    };

    const handleDeleteExpense = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.delete(`${import.meta.env.VITE_API_URL}/api/expenses/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.status === 202) {
                alert(res.data.message);
            }
            // Update handled by socket event 
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to delete expense');
        }
    };

    const exportCSV = () => {
        // ── 1. Expenses Table ──
        const expenseHeaders = ['Title', 'Amount', 'Category', 'Paid By', 'Date'];

        // Exclude all settlement entries
        const originalExpenses = expenses.filter(e => !e.title?.startsWith('Settlement:'));

        const expenseRows = originalExpenses.map(e => [
            `"${e.title.replace(/"/g, '""')}"`,
            e.amount,
            `"${e.category}"`,
            `"${e.paidBy?.name || 'Unknown'}"`,
            `"${new Date(e.date).toLocaleDateString()}"`
        ].join(','));

        const expenseContent = [
            '--- EXPENSES ---',
            expenseHeaders.join(','),
            ...expenseRows
        ].join('\n');

        // ── 2. Settlements/Balances Table ──
        const memberStats = {};
        if (currentGroup && currentGroup.members) {
            currentGroup.members.forEach(m => {
                memberStats[m._id] = { name: m.name, totalGive: 0, totalCollect: 0, details: [] };
            });
        }

        balances.forEach(b => {
            const amount = Number(b.amount).toFixed(2);
            if (memberStats[b.from._id]) {
                memberStats[b.from._id].totalGive += Number(b.amount);
                memberStats[b.from._id].details.push(`Give $${amount} to ${b.to.name}`);
            }
            if (memberStats[b.to._id]) {
                memberStats[b.to._id].totalCollect += Number(b.amount);
                memberStats[b.to._id].details.push(`Collect $${amount} from ${b.from.name}`);
            }
        });

        const balanceHeaders = ['Member Name', 'Amount to Give', 'Amount to Collect', 'Respective Names'];
        const balanceRows = Object.values(memberStats).map(stats => [
            `"${stats.name.replace(/"/g, '""')}"`,
            stats.totalGive.toFixed(2),
            stats.totalCollect.toFixed(2),
            `"${stats.details.join(' | ').replace(/"/g, '""')}"`
        ].join(','));

        const balanceContent = [
            '--- SETTLEMENTS & BALANCES ---',
            balanceHeaders.join(','),
            ...balanceRows
        ].join('\n');

        // Combine both tables with space
        const csvContent = expenseContent + '\n\n\n' + balanceContent;

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.setAttribute('download', `${currentGroup.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_expenses.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setShowExportMenu(false);
    };

    const exportPDF = async () => {
        try {
            // Loaded on demand so the app opens faster on phones
            const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
                import('jspdf'),
                import('jspdf-autotable'),
            ]);
            const doc = new jsPDF();

            // Premium Colors
            const primaryColor = [20, 184, 166]; // Teal 500
            const textColor = [55, 65, 81]; // Gray 700
            const lightGray = [243, 244, 246]; // Gray 100

            // 1. Group Name & Header
            doc.setFontSize(22);
            doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
            doc.setFont("helvetica", "bold");
            doc.text(`${currentGroup.name || 'Group'} - Expense Report`, 14, 22);

            doc.setFontSize(10);
            doc.setTextColor(100, 100, 100);
            doc.setFont("helvetica", "normal");
            doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 28);

            // 2. Group Description
            let currentY = 38;
            doc.setFontSize(12);
            doc.setTextColor(textColor[0], textColor[1], textColor[2]);
            doc.setFont("helvetica", "bold");
            doc.text("Group Description", 14, currentY);
            
            currentY += 6;
            doc.setFontSize(10);
            doc.setFont("helvetica", "normal");
            const descriptionText = currentGroup.description || 'No description provided for this group.';
            const splitDesc = doc.splitTextToSize(descriptionText, 180);
            doc.text(splitDesc, 14, currentY);
            currentY += splitDesc.length * 5 + 6;

            // 3. Group Members
            doc.setFontSize(12);
            doc.setFont("helvetica", "bold");
            doc.text("Members", 14, currentY);
            
            currentY += 6;
            doc.setFontSize(10);
            doc.setFont("helvetica", "normal");
            const memberNames = currentGroup.members ? currentGroup.members.map(m => m.name).join(', ') : 'Unknown';
            const splitMembers = doc.splitTextToSize(memberNames, 180);
            doc.text(splitMembers, 14, currentY);
            currentY += splitMembers.length * 5 + 10;

            // Draw a separator line
            doc.setDrawColor(200, 200, 200);
            doc.line(14, currentY, 196, currentY);
            currentY += 10;

            // 4. Expenses Table
            doc.setFontSize(14);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
            doc.text("Expense Details", 14, currentY);
            currentY += 6;

            const tableColumn = ["Title", "Amount", "Category", "Paid By", "Date"];
            // Include ALL expenses as requested by user
            const allExpenses = expenses || [];
            
            const tableRows = allExpenses.map(e => [
                e.title || 'Unknown',
                `Rs. ${Number(e.amount || 0).toFixed(2)}`,
                e.category || 'Unknown',
                e.paidBy?.name || 'Unknown',
                e.date ? new Date(e.date).toLocaleDateString() : 'Unknown'
            ]);

            autoTable(doc, {
                head: [tableColumn],
                body: tableRows,
                startY: currentY,
                theme: 'striped',
                styles: { fontSize: 10, cellPadding: 4 },
                headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold' },
                alternateRowStyles: { fillColor: lightGray },
                margin: { top: 10 }
            });

            const finalY = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? doc.lastAutoTable.finalY : currentY + 10;

            // 5. Balances Summary Table
            let summaryY = finalY + 15;
            if (summaryY > doc.internal.pageSize.getHeight() - 40) {
                doc.addPage();
                summaryY = 20;
            }

            doc.setFontSize(14);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
            doc.text("Settlements & Balances", 14, summaryY);

            const balanceCols = ["Who owes", "Whom", "Amount"];
            const balanceRows = balances ? balances.map(b => [
                b.from?.name || 'Unknown',
                b.to?.name || 'Unknown',
                `Rs. ${Number(b.amount || 0).toFixed(2)}`
            ]) : [];

            if (balanceRows.length > 0) {
                autoTable(doc, {
                    head: [balanceCols],
                    body: balanceRows,
                    startY: summaryY + 6,
                    theme: 'grid',
                    styles: { fontSize: 10, cellPadding: 4 },
                    headStyles: { fillColor: [75, 85, 99], textColor: [255, 255, 255] }
                });
            } else {
                doc.setFontSize(10);
                doc.setFont("helvetica", "italic");
                doc.setTextColor(100, 100, 100);
                doc.text("All settled up! No pending balances.", 14, summaryY + 8);
            }

            // Add page numbers safely
            const pageCount = doc.internal && typeof doc.internal.getNumberOfPages === 'function' ? doc.internal.getNumberOfPages() : 1;
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(8);
                doc.setTextColor(150);
                doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.getWidth() / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' });
            }

            doc.save(`${(currentGroup.name || 'group').replace(/[^a-z0-9]/gi, '_').toLowerCase()}_expenses.pdf`);
            setShowExportMenu(false);
        } catch (error) {
            console.error("PDF Export Error: ", error);
            alert("Error exporting PDF: " + error.message);
        }
    };

    // ── Summary numbers for the quick-glance cards ──
    const realExpenses = expenses.filter(e => !e.title?.startsWith('Settlement:'));
    const totalSpent = realExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const youPaid = realExpenses
        .filter(e => (e.paidBy?._id || e.paidBy) === user?._id)
        .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const youOwe = balances
        .filter(b => b.from?._id === user?._id)
        .reduce((sum, b) => sum + Number(b.amount || 0), 0);
    const youAreOwed = balances
        .filter(b => b.to?._id === user?._id)
        .reduce((sum, b) => sum + Number(b.amount || 0), 0);

    const formatINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    const isAdmin = currentGroup && (currentGroup.creator === user?._id || currentGroup.admins?.includes(user?._id));

    const actionBtn = "flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 text-[11px] sm:text-sm font-semibold py-2.5 sm:py-2 px-2 sm:px-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-[#151515]/70 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors active:scale-95";

    return (
        <div className="min-h-[100dvh] lg:h-screen w-full bg-gray-50 dark:bg-[#0a0a0a] transition-colors duration-300 flex flex-col lg:p-5 lg:gap-4 lg:overflow-hidden">
            {/* ══════════ Header ══════════ */}
            <header className="sticky top-0 lg:static z-[200] pt-safe bg-white/85 dark:bg-[#111111]/85 backdrop-blur-xl border-b lg:border border-gray-200/60 dark:border-gray-800/60 lg:rounded-2xl shadow-sm shrink-0">
                <div className="flex justify-between items-center gap-2 px-3 sm:px-5 py-2.5 lg:py-3">
                    <div className="flex items-center gap-2 min-w-0">
                        {/* Mobile: open groups drawer */}
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 -ml-1 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                            aria-label="Open groups"
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                        <div className="hidden lg:flex w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-blue-500 items-center justify-center text-white shadow-sm">
                            <IndianRupee className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-base lg:text-lg font-bold text-gray-900 dark:text-white leading-tight tracking-tight truncate">
                                <span className="lg:hidden">{currentGroup ? currentGroup.name : 'FriendExpense'}</span>
                                <span className="hidden lg:inline">FriendExpense</span>
                            </h1>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium truncate">
                                <span className="lg:hidden">{currentGroup ? `${currentGroup.members.length} members · tap ☰ to switch` : `Hi, ${user?.name?.split(' ')[0] || 'there'}`}</span>
                                <span className="hidden lg:inline">Welcome back, {user?.name}</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                        <div className="sm:relative" ref={notificationRef}>
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className="relative p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                aria-label="Notifications"
                            >
                                <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                                {unreadCount > 0 && (
                                    <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                                        {unreadCount > 9 ? '9+' : unreadCount}
                                    </span>
                                )}
                            </button>

                            {showNotifications && (
                                <div className="fixed left-3 right-3 top-[calc(env(safe-area-inset-top)+64px)] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 z-50 overflow-hidden animate-slideDown">
                                    <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center">
                                        <h3 className="font-semibold text-gray-800 dark:text-white">Notifications</h3>
                                        {unreadCount > 0 && (
                                            <button
                                                onClick={() => setNotifications(prev => prev.map(n => ({ ...n, read: true })))}
                                                className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-semibold"
                                            >
                                                Mark all as read
                                            </button>
                                        )}
                                    </div>
                                    <div className="max-h-[60vh] sm:max-h-96 overflow-y-auto">
                                        {notifications.length > 0 ? (
                                            notifications.map(notification => (
                                                <div key={notification.id} className={`p-4 border-b border-gray-50 dark:border-gray-800/70 transition-colors ${!notification.read ? 'bg-teal-50/60 dark:bg-teal-900/10' : ''}`}>
                                                    <p className="text-sm text-gray-800 dark:text-gray-200">{notification.message}</p>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                        {new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit' }).format(new Date(notification.time))}
                                                    </p>
                                                    {notification.isInvite && (
                                                        <div className="mt-3 flex gap-2">
                                                            <button onClick={() => handleAcceptInvite(notification.inviteId)}
                                                                className="flex-1 sm:flex-none px-4 py-2 bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold rounded-lg transition-colors">Accept</button>
                                                            <button onClick={() => handleRejectInvite(notification.inviteId)}
                                                                className="flex-1 sm:flex-none px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/40 dark:text-red-400 text-xs font-semibold rounded-lg transition-colors border border-red-200 dark:border-red-800">Decline</button>
                                                        </div>
                                                    )}
                                                    {notification.isDelReq && (
                                                        <div className="mt-3 flex gap-2">
                                                            <button onClick={() => handleAcceptDeleteReq(notification.delReqId)}
                                                                className="flex-1 sm:flex-none px-4 py-2 bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold rounded-lg transition-colors">Approve</button>
                                                            <button onClick={() => handleRejectDeleteReq(notification.delReqId)}
                                                                className="flex-1 sm:flex-none px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-800">Reject</button>
                                                        </div>
                                                    )}
                                                </div>
                                            ))
                                        ) : (
                                            <div className="p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
                                                <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                                You're all caught up
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                        <button
                            onClick={toggleTheme}
                            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                            title={isDark ? 'Light mode' : 'Dark mode'}
                        >
                            {isDark ? <Sun className="w-5 h-5 text-yellow-500" /> : <Moon className="w-5 h-5 text-gray-600" />}
                        </button>
                        <button
                            onClick={() => navigate('/profile')}
                            title="View Profile"
                            aria-label="View profile"
                            className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-500 to-blue-600 flex items-center justify-center text-white font-semibold text-sm shadow-sm ring-2 ring-transparent hover:ring-gray-200 dark:hover:ring-gray-700 overflow-hidden transition-all ml-1"
                        >
                            {user?.avatar && user.avatar !== 'https://cdn-icons-png.flaticon.com/512/149/149071.png' ? (
                                <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                user?.name?.charAt(0)?.toUpperCase()
                            )}
                        </button>
                        <button onClick={logout} className="hidden lg:flex items-center text-gray-500 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400 transition-colors px-3 py-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20">
                            <span className="mr-2 text-sm font-medium">Sign Out</span>
                            <LogOut className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </header>

            {/* ══════════ Body ══════════ */}
            <div className="flex-1 flex gap-4 lg:min-h-0">
                <Sidebar
                    currentGroup={currentGroup}
                    setCurrentGroup={setCurrentGroup}
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    createSignal={createGroupSignal}
                    onGroupsLoaded={setGroupCount}
                />

                <main className="flex-1 min-w-0 lg:glass-card lg:shadow-card lg:overflow-y-auto custom-scrollbar">
                    {currentGroup ? (
                        <div className="animate-fadeIn px-3 sm:px-5 lg:px-6 pt-4 lg:pt-6 pb-36 lg:pb-10">
                            {/* ── Group header ── */}
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-5">
                                <div className="min-w-0 hidden lg:block">
                                    <div className="inline-flex items-center text-[10px] font-bold tracking-widest uppercase mb-2 text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20 px-2 py-0.5 rounded-full border border-teal-100 dark:border-teal-800/50">
                                        <Activity className="w-3 h-3 mr-1" />
                                        Active Group
                                    </div>
                                    <h2 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white mb-1.5 truncate">
                                        {currentGroup.name}
                                    </h2>
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-gray-500 dark:text-gray-400 text-xs font-medium">
                                        <span className="flex items-center"><Users className="w-3.5 h-3.5 mr-1.5 opacity-70" />{currentGroup.members.length} Members</span>
                                        <span className="flex items-center text-gray-400 dark:text-gray-500 min-w-0">
                                            <FileText className="w-3.5 h-3.5 mr-1.5 opacity-70 shrink-0" />
                                            <span className="truncate">{currentGroup.description || 'No description provided'}</span>
                                        </span>
                                    </div>
                                </div>
                                {currentGroup.description && (
                                    <p className="lg:hidden text-sm text-gray-500 dark:text-gray-400 -mb-1">{currentGroup.description}</p>
                                )}

                                <div className={`w-full md:w-auto grid ${isAdmin ? 'grid-cols-4' : 'grid-cols-3'} sm:flex sm:flex-wrap gap-2 sm:gap-3 items-stretch`}>
                                    <button onClick={refreshCurrentGroup} disabled={isRefreshing} className={actionBtn}>
                                        <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} /> {isRefreshing ? 'Syncing' : 'Sync'}
                                    </button>

                                    <div className="relative" ref={exportMenuRef}>
                                        <button onClick={() => setShowExportMenu(!showExportMenu)} className={`${actionBtn} w-full`}>
                                            <Download className="w-4 h-4" /> Export
                                        </button>
                                        {showExportMenu && (
                                            <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-48 bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-gray-100 dark:border-gray-800 z-50 overflow-hidden animate-slideDown">
                                                <button onClick={exportPDF} className="w-full text-left px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center transition-colors">
                                                    <FileText className="w-4 h-4 mr-2 text-red-500" /> PDF Report
                                                </button>
                                                <button onClick={exportCSV} className="w-full text-left px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center transition-colors border-t border-gray-100 dark:border-gray-800">
                                                    <FileSpreadsheet className="w-4 h-4 mr-2 text-green-500" /> CSV (Excel)
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <button onClick={() => setShowAddMemberModal(true)} className={actionBtn}>
                                        <UserPlus className="w-4 h-4" /> Invite
                                    </button>
                                    {isAdmin && (
                                        <button onClick={() => setShowAdminConsole(true)} className={`${actionBtn} !border-orange-200/70 !text-orange-600 dark:!border-orange-900/40 dark:!text-orange-400 !bg-orange-50/60 dark:!bg-orange-900/10`}>
                                            <Shield className="w-4 h-4" /> Admin
                                        </button>
                                    )}
                                    <button onClick={() => setShowExpenseModal(true)} className="hidden lg:flex bg-gray-900 hover:bg-black dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white font-semibold py-2 px-5 rounded-xl transition-all duration-300 shadow-md items-center active:scale-95 text-sm">
                                        <Plus className="w-4 h-4 mr-1.5" /> New Expense
                                    </button>
                                </div>
                            </div>

                            {/* ── Quick summary ── */}
                            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
                                <div className="rounded-2xl p-4 bg-gradient-to-br from-teal-500 to-blue-600 text-white shadow-md">
                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-90"><Wallet className="w-3.5 h-3.5" /> Group spend</div>
                                    <div className="text-xl sm:text-2xl font-bold mt-1 tracking-tight">{formatINR(totalSpent)}</div>
                                    <div className="text-[11px] opacity-80 mt-0.5">{realExpenses.length} expense{realExpenses.length === 1 ? '' : 's'}</div>
                                </div>
                                <div className="rounded-2xl p-4 bg-white dark:bg-[#151515] border border-gray-200/70 dark:border-gray-800 shadow-sm">
                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"><Receipt className="w-3.5 h-3.5" /> You paid</div>
                                    <div className="text-xl sm:text-2xl font-bold mt-1 tracking-tight text-gray-900 dark:text-white">{formatINR(youPaid)}</div>
                                    <div className="text-[11px] text-gray-400 mt-0.5">Your share ≈ {formatINR(totalSpent / Math.max(currentGroup.members.length, 1))}</div>
                                </div>
                                <div className="rounded-2xl p-4 bg-white dark:bg-[#151515] border border-gray-200/70 dark:border-gray-800 shadow-sm">
                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"><ArrowUpRight className="w-3.5 h-3.5 text-red-500" /> You owe</div>
                                    <div className={`text-xl sm:text-2xl font-bold mt-1 tracking-tight ${youOwe > 0 ? 'text-red-500 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>{formatINR(youOwe)}</div>
                                    <div className="text-[11px] text-gray-400 mt-0.5">{youOwe > 0 ? 'Settle up below' : 'Nothing to pay 🎉'}</div>
                                </div>
                                <div className="rounded-2xl p-4 bg-white dark:bg-[#151515] border border-gray-200/70 dark:border-gray-800 shadow-sm">
                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"><ArrowDownRight className="w-3.5 h-3.5 text-emerald-500" /> You get back</div>
                                    <div className={`text-xl sm:text-2xl font-bold mt-1 tracking-tight ${youAreOwed > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-900 dark:text-white'}`}>{formatINR(youAreOwed)}</div>
                                    <div className="text-[11px] text-gray-400 mt-0.5">{youAreOwed > 0 ? 'Others owe you' : 'All square'}</div>
                                </div>
                            </div>

                            {/* ── Transactions | Settlements + Insights ── */}
                            <div className="grid grid-cols-1 xl:grid-cols-5 gap-5 mb-6">
                                <div className="xl:col-span-3 flex flex-col">
                                    <div className="card p-4 sm:p-6 flex-1 flex flex-col">
                                        <div className="flex items-center justify-between mb-4">
                                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center uppercase tracking-wide">
                                                <Activity className="w-4 h-4 mr-2 text-gray-400" />
                                                Recent Transactions
                                            </h3>
                                            <button onClick={() => setShowExpenseModal(true)} className="lg:hidden text-xs font-semibold text-teal-600 dark:text-teal-400 flex items-center">
                                                <Plus className="w-4 h-4 mr-0.5" /> Add
                                            </button>
                                        </div>
                                        <div className="xl:max-h-[560px] xl:overflow-y-auto custom-scrollbar">
                                            <ExpenseList expenses={realExpenses} onDelete={handleDeleteExpense} currentGroup={currentGroup} onAdd={() => setShowExpenseModal(true)} />
                                        </div>
                                    </div>
                                </div>

                                <div className="xl:col-span-2 flex flex-col space-y-5">
                                    {currentGroup.members.length > 1 ? (
                                        <>
                                            <div className="card p-4 sm:p-6 shrink-0">
                                                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center uppercase tracking-wider">
                                                    <IndianRupee className="w-4 h-4 mr-2 text-gray-400" />
                                                    Settlements
                                                </h3>
                                                <SettlementView balances={balances} settlementRequests={settlementRequests} groupId={currentGroup._id} />
                                            </div>
                                            <SettlementHistory expenses={expenses} />
                                        </>
                                    ) : (
                                        <div className="card p-5 sm:p-6 text-center">
                                            <div className="w-12 h-12 rounded-full bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center mx-auto mb-3">
                                                <UserPlus className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                                            </div>
                                            <p className="font-semibold text-gray-800 dark:text-gray-100">You're the only one here</p>
                                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-4">Invite friends to start splitting expenses.</p>
                                            <button onClick={() => setShowAddMemberModal(true)} className="btn-primary text-sm inline-flex items-center">
                                                <UserPlus className="w-4 h-4 mr-2" /> Invite friends
                                            </button>
                                        </div>
                                    )}

                                    <SmartInsights key={`insights-${refreshKey}`} groupId={currentGroup._id} className="flex-1" />
                                </div>
                            </div>

                            {/* ── Analytics ── */}
                            <div className="mt-6">
                                <AnalyticsDashboard key={`analytics-${refreshKey}`} groupId={currentGroup._id} />
                            </div>
                        </div>
                    ) : (
                        <div className="min-h-[70vh] lg:h-full flex items-center justify-center flex-col p-8 text-center">
                            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center mb-6 shadow-glow">
                                <Users className="w-10 h-10 text-white" />
                            </div>
                            {groupCount === 0 ? (
                                <>
                                    <h3 className="text-2xl font-bold mb-2 text-gray-800 dark:text-gray-100">Create your first group</h3>
                                    <p className="max-w-sm text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
                                        A group is where you and your friends add shared expenses — a trip, your flat, or a dinner night.
                                    </p>
                                    <button onClick={() => setCreateGroupSignal(s => s + 1)} className="btn-primary inline-flex items-center">
                                        <Plus className="w-5 h-5 mr-2" /> Create a group
                                    </button>
                                    <p className="text-xs text-gray-400 mt-4">Waiting for an invite? It will show up under the 🔔 bell.</p>
                                </>
                            ) : (
                                <>
                                    <h3 className="text-2xl font-bold mb-2 text-gray-800 dark:text-gray-100">No group selected</h3>
                                    <p className="max-w-sm text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
                                        Pick a group to see its expenses, or create a new one.
                                    </p>
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <button onClick={() => setSidebarOpen(true)} className="lg:hidden btn-outline inline-flex items-center justify-center">
                                            <Menu className="w-5 h-5 mr-2" /> Choose a group
                                        </button>
                                        <button onClick={() => setCreateGroupSignal(s => s + 1)} className="btn-primary inline-flex items-center justify-center">
                                            <Plus className="w-5 h-5 mr-2" /> New group
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </main>
            </div>

            {/* ══════════ Mobile bottom bar ══════════ */}
            <nav className="lg:hidden fixed bottom-0 inset-x-0 z-[150] bg-white/90 dark:bg-[#111111]/90 backdrop-blur-xl border-t border-gray-200/70 dark:border-gray-800 pb-safe">
                <div className="grid grid-cols-3 items-end px-4 pt-2">
                    <button onClick={() => setSidebarOpen(true)} className="flex flex-col items-center gap-0.5 py-1 text-gray-500 dark:text-gray-400 active:text-teal-600">
                        <Users className="w-6 h-6" />
                        <span className="text-[11px] font-medium">Groups</span>
                    </button>
                    <div className="flex justify-center">
                        <button
                            onClick={() => currentGroup ? setShowExpenseModal(true) : setCreateGroupSignal(s => s + 1)}
                            className="-mt-7 w-16 h-16 rounded-full bg-gradient-to-br from-teal-400 to-blue-500 text-white shadow-lg shadow-teal-500/30 flex items-center justify-center ring-4 ring-gray-50 dark:ring-[#0a0a0a] active:scale-95 transition-transform"
                            aria-label={currentGroup ? 'Add expense' : 'Create group'}
                        >
                            <Plus className="w-8 h-8" />
                        </button>
                    </div>
                    <button onClick={() => navigate('/profile')} className="flex flex-col items-center gap-0.5 py-1 text-gray-500 dark:text-gray-400 active:text-teal-600">
                        <UserIcon className="w-6 h-6" />
                        <span className="text-[11px] font-medium">Profile</span>
                    </button>
                </div>
            </nav>

            {/* 🎤 Voice Expense Entry — floating mic, always visible when a group is selected */}
            {currentGroup && (
                <VoiceExpenseEntry
                    group={currentGroup}
                    setExpenses={setExpenses}
                    setBalances={setBalances}
                />
            )}

            {showExpenseModal && currentGroup && (
                <ExpenseModal
                    group={currentGroup}
                    onClose={() => setShowExpenseModal(false)}
                    setExpenses={setExpenses}
                    setBalances={setBalances}
                />
            )}

            {showAddMemberModal && (
                <AddMemberModal
                    group={currentGroup}
                    onClose={() => setShowAddMemberModal(false)}
                    onMemberAdded={() => {
                        setShowAddMemberModal(false);
                        refreshCurrentGroup();
                    }}
                />
            )}

            {showAdminConsole && (
                <AdminConsole
                    groupId={currentGroup._id}
                    onClose={() => setShowAdminConsole(false)}
                />
            )}
        </div>
    );
};

export default Dashboard;
