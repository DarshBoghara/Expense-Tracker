import moment from 'moment';
import { IndianRupee, Trash2, Calendar, User, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const CATEGORY_STYLE = {
    Food: { emoji: '🍔', cls: 'bg-orange-100 dark:bg-orange-900/30' },
    Travel: { emoji: '✈️', cls: 'bg-sky-100 dark:bg-sky-900/30' },
    Rent: { emoji: '🏠', cls: 'bg-violet-100 dark:bg-violet-900/30' },
    Shopping: { emoji: '🛍️', cls: 'bg-pink-100 dark:bg-pink-900/30' },
    Other: { emoji: '📦', cls: 'bg-gray-100 dark:bg-gray-800' },
};

const ExpenseList = ({ expenses, onDelete, currentGroup, onAdd }) => {
    const { user } = useAuth();

    const confirmDelete = (expense) => {
        if (window.confirm(`Delete "${expense.title}" (₹${expense.amount.toFixed(2)})?`)) {
            onDelete(expense._id);
        }
    };
    
    if (!expenses || expenses.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-teal-400 to-blue-500 flex items-center justify-center mb-4 opacity-50">
                    <IndianRupee className="w-8 h-8 text-white" />
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-center font-medium">No expenses recorded yet</p>
                <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Add your first expense to get started</p>
                {onAdd && (
                    <button onClick={onAdd} className="mt-4 btn-primary text-sm inline-flex items-center">
                        <Plus className="w-4 h-4 mr-1.5" /> Add expense
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-2.5">
            {expenses.map((expense, index) => {
                const style = CATEGORY_STYLE[expense.category] || CATEGORY_STYLE.Other;
                const paidByYou = (expense.paidBy?._id || expense.paidBy) === user._id;
                return (
                    <div
                        key={expense._id}
                        className="flex items-center gap-3 p-3 sm:p-4 rounded-2xl border border-gray-100 dark:border-gray-800/80 bg-white/70 dark:bg-[#111111]/60 hover:border-gray-300 dark:hover:border-gray-700 transition-colors animate-slideIn"
                        style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
                    >
                        <div className={`w-11 h-11 rounded-xl ${style.cls} flex items-center justify-center text-xl shrink-0`} title={expense.category}>
                            {style.emoji}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-sm truncate">{expense.title}</h4>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                <span className="flex items-center">
                                    <User className="w-3 h-3 mr-1 opacity-70" />
                                    <span className={paidByYou ? 'font-semibold text-teal-600 dark:text-teal-400' : 'font-medium text-gray-700 dark:text-gray-300'}>
                                        {paidByYou ? 'You paid' : `${expense.paidBy?.name || 'Someone'} paid`}
                                    </span>
                                </span>
                                <span className="flex items-center">
                                    <Calendar className="w-3 h-3 mr-1 opacity-70" />
                                    {moment(expense.date).format('D MMM YYYY')}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <div className="flex items-center font-bold text-base text-gray-900 dark:text-white tracking-tight">
                                <IndianRupee className="w-3.5 h-3.5 mr-0.5 text-gray-500" />
                                {expense.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                            {currentGroup && currentGroup.creator === user._id && (
                                <button
                                    onClick={() => confirmDelete(expense)}
                                    className="text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 p-2 rounded-lg transition-colors"
                                    title="Delete expense"
                                    aria-label={`Delete ${expense.title}`}
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default ExpenseList;
