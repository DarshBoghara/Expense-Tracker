import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { IndianRupee, Tag, User, Plus, X } from 'lucide-react';

const CATEGORIES = [
    { value: 'Food', emoji: '🍔' },
    { value: 'Travel', emoji: '✈️' },
    { value: 'Rent', emoji: '🏠' },
    { value: 'Shopping', emoji: '🛍️' },
    { value: 'Other', emoji: '📦' },
];

const inputCls = "w-full px-4 py-3 rounded-xl text-sm font-medium outline-none transition-all duration-200 border-2 bg-gray-50 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:border-teal-500 dark:focus:border-teal-400 focus:bg-white dark:focus:bg-gray-800";

const ExpenseModal = ({ group, onClose }) => {
    const { user } = useAuth();
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('Other');
    const [splitType] = useState('Equal');
    const [paidBy, setPaidBy] = useState(user._id);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    // Close with Escape
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    const numericAmount = parseFloat(amount);
    const memberCount = group.members.length || 1;
    const perPerson = numericAmount > 0 ? numericAmount / memberCount : 0;

    // Equal split simple logic
    const handleAdd = async (e) => {
        e.preventDefault();
        setError('');
        if (!(numericAmount > 0)) {
            setError('Please enter an amount greater than 0.');
            return;
        }
        const splits = group.members.map(m => ({
            user: m._id,
            amount: numericAmount / memberCount
        }));

        setSaving(true);
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${import.meta.env.VITE_API_URL}/api/expenses`,
                { title: title.trim(), amount, category, groupId: group._id, splits, splitType, paidBy },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            // The real-time socket connection updates the Dashboard expenses and balances.
            onClose();
        } catch (err) {
            console.error('Error adding expense', err);
            setError(err.response?.data?.message || 'Could not save the expense. Check your connection and try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-[500] animate-fadeIn sm:p-4" onClick={onClose}>
            <div
                className="bg-white dark:bg-[#111111] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-800/60 w-full sm:max-w-md max-h-[92dvh] overflow-y-auto sheet-up sm:animate-scale"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="expense-modal-title"
            >
                {/* Grab handle (mobile) */}
                <div className="sm:hidden flex justify-center pt-3">
                    <div className="w-10 h-1.5 rounded-full bg-gray-300 dark:bg-gray-700" />
                </div>

                {/* ── Header ── */}
                <div className="relative px-6 pt-4 sm:pt-6 pb-4 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-4 pr-10">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center flex-shrink-0 shadow-sm">
                            <Plus className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                            <h2 id="expense-modal-title" className="text-lg font-bold text-gray-900 dark:text-white">New Expense</h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">Split equally in <span className="font-semibold text-gray-700 dark:text-gray-300">{group.name}</span></p>
                        </div>
                    </div>
                    <button onClick={onClose} className="absolute top-4 sm:top-6 right-5 p-2 rounded-xl text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Close">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleAdd}>
                    <div className="px-6 py-5 space-y-5">
                        {/* Amount first — it's the most important field */}
                        <div>
                            <label htmlFor="exp-amount" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center uppercase tracking-wider">
                                <IndianRupee className="w-3.5 h-3.5 mr-1.5 text-gray-400" /> Amount
                            </label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400">₹</span>
                                <input
                                    id="exp-amount"
                                    type="number"
                                    inputMode="decimal"
                                    step="0.01"
                                    min="0.01"
                                    autoFocus
                                    className={`${inputCls} !text-2xl !font-bold pl-10 py-3.5`}
                                    value={amount}
                                    onChange={e => setAmount(e.target.value)}
                                    required
                                    placeholder="0"
                                />
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 min-h-[1rem]">
                                {perPerson > 0
                                    ? <>Each of {memberCount} member{memberCount === 1 ? '' : 's'} pays <span className="font-semibold text-teal-600 dark:text-teal-400">₹{perPerson.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span></>
                                    : `Will be split equally between ${memberCount} member${memberCount === 1 ? '' : 's'}`}
                            </p>
                        </div>

                        <div>
                            <label htmlFor="exp-title" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center uppercase tracking-wider">
                                <Tag className="w-3.5 h-3.5 mr-1.5 text-gray-400" /> What was it for?
                            </label>
                            <input
                                id="exp-title"
                                type="text"
                                className={inputCls}
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                required
                                maxLength={80}
                                placeholder="e.g. Dinner at KFC"
                            />
                        </div>

                        <div>
                            <span className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wider">Category</span>
                            <div className="grid grid-cols-5 gap-2">
                                {CATEGORIES.map(c => (
                                    <button
                                        key={c.value}
                                        type="button"
                                        onClick={() => setCategory(c.value)}
                                        aria-pressed={category === c.value}
                                        className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border-2 text-[11px] font-semibold transition-all ${category === c.value
                                            ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300'
                                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                                            }`}
                                    >
                                        <span className="text-xl leading-none">{c.emoji}</span>
                                        {c.value}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="exp-paidby" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center uppercase tracking-wider">
                                <User className="w-3.5 h-3.5 mr-1.5 text-gray-400" /> Paid By
                            </label>
                            <select id="exp-paidby" className={inputCls} value={paidBy} onChange={e => setPaidBy(e.target.value)}>
                                {group.members.map(m => (
                                    <option key={m._id} value={m._id}>
                                        {m._id === user._id ? 'You' : m.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {error && (
                            <div className="px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-red-600 dark:text-red-400 text-sm" role="alert">
                                {error}
                            </div>
                        )}
                    </div>

                    {/* ── Footer ── */}
                    <div className="px-6 pt-1 pb-safe sm:pb-6 flex gap-3 sticky bottom-0 bg-white dark:bg-[#111111]">
                        <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl text-sm font-semibold border-2 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                            Cancel
                        </button>
                        <button type="submit" disabled={saving} className="flex-[2] py-3 rounded-xl text-sm font-bold bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-md hover:shadow-lg transition-all active:scale-[0.98] disabled:opacity-60">
                            {saving ? 'Saving…' : 'Add Expense'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ExpenseModal;
