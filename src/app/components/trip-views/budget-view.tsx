import { ChevronDown, Plus, Save, Trash2, UserPlus, IndianRupee, Users } from "lucide-react";
import { useState, useMemo } from "react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { useTripContext } from "../../contexts/trip-context";
import { toast } from "sonner";

const CATEGORY_COLORS = [
  "from-blue-400 to-blue-600",
  "from-green-400 to-green-600",
  "from-purple-400 to-purple-600",
  "from-pink-400 to-pink-600",
  "from-yellow-400 to-yellow-600",
  "from-indigo-400 to-indigo-600",
  "from-red-400 to-red-600",
  "from-teal-400 to-teal-600",
];

const PREDEFINED_CATEGORIES = [
  "Accommodation",
  "Food & Dining",
  "Transportation",
  "Activities",
  "Shopping",
  "Entertainment",
  "Other",
];

export function BudgetView() {
  const { tripData, updateBudget, addExpense, deleteExpense, updateTripmates } = useTripContext();
  const [setBudgetModalOpen, setSetBudgetModalOpen] = useState(false);
  const [addExpenseModalOpen, setAddExpenseModalOpen] = useState(false);
  const [tripmateModalOpen, setTripmateModalOpen] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [sortOrder, setSortOrder] = useState<"recent" | "oldest" | "highest" | "lowest">("recent");
  const [budgetInput, setBudgetInput] = useState("");
  const [tripmateInput, setTripmateInput] = useState("");

  const [expenseName, setExpenseName] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("");

  const totalSpent = useMemo(() => {
    return tripData.budget.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  }, [tripData.budget.expenses]);

  const sortedExpenses = useMemo(() => {
    const copy = [...tripData.budget.expenses];
    switch (sortOrder) {
      case "oldest":
        return copy.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      case "highest":
        return copy.sort((a, b) => b.amount - a.amount);
      case "lowest":
        return copy.sort((a, b) => a.amount - b.amount);
      default:
        return copy.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
  }, [tripData.budget.expenses, sortOrder]);

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    tripData.budget.expenses.forEach((expense) => {
      totals[expense.category] = (totals[expense.category] || 0) + expense.amount;
    });
    return totals;
  }, [tripData.budget.expenses]);

  const activeCategories = useMemo(() => {
    return Object.keys(categoryTotals).map((cat, index) => ({
      name: cat,
      total: categoryTotals[cat],
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    }));
  }, [categoryTotals]);

  const budgetPercentage =
    tripData.budget.total > 0 ? Math.min((totalSpent / tripData.budget.total) * 100, 100) : 0;

  const remaining = tripData.budget.total - totalSpent;
  const totalGroupMembers = Math.max(1, (tripData.tripmates?.length || 0) + 1);
  const perPersonShare = totalSpent / totalGroupMembers;

  const handleSetBudget = () => {
    const amount = parseFloat(budgetInput);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid budget amount");
      return;
    }
    updateBudget({
      total: amount,
      spent: totalSpent,
      expenses: tripData.budget.expenses,
      categories: tripData.budget.categories,
    });
    toast.success("Budget set successfully!");
    setSetBudgetModalOpen(false);
    setBudgetInput("");
  };

  const handleAddExpense = () => {
    const amount = parseFloat(expenseAmount);
    if (!expenseName.trim()) {
      toast.error("Please enter an expense name");
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }
    if (!expenseCategory) {
      toast.error("Please select a category");
      return;
    }

    addExpense({
      id: `exp-${Date.now()}`,
      name: expenseName.trim(),
      amount,
      category: expenseCategory,
      date: new Date().toISOString(),
    });

    toast.success(`Expense "${expenseName}" added!`);
    setAddExpenseModalOpen(false);
    setExpenseName("");
    setExpenseAmount("");
    setExpenseCategory("");
  };

  const handleAddTripmate = () => {
    if (!tripmateInput.trim()) return;
    const current = tripData.tripmates || [];
    if (current.includes(tripmateInput.trim())) {
      toast.info("Tripmate already added");
      return;
    }
    updateTripmates([...current, tripmateInput.trim()]);
    setTripmateInput("");
    toast.success("Tripmate added to group split!");
  };

  const formatCurrency = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Budget & Cost Splitting</h1>
        <p className="text-gray-600">Track expenses, manage your budget, and split costs with tripmates</p>
      </div>

      {/* Budgeting Card */}
      <Card className="p-8 mb-8 rounded-2xl border-0 bg-gradient-to-br from-teal-50 to-emerald-50 shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
              Total Budget
            </h2>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-bold text-gray-900">
                {tripData.budget.total > 0 ? formatCurrency(tripData.budget.total) : "₹0"}
              </span>
              <span className="text-lg text-gray-600">INR</span>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              {tripData.budget.total > 0
                ? `${formatCurrency(remaining)} remaining • ${Math.round(budgetPercentage)}% spent`
                : "Set your budget to start tracking"}
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl bg-white hover:bg-gray-50"
              onClick={() => {
                setBudgetInput(tripData.budget.total > 0 ? tripData.budget.total.toString() : "");
                setSetBudgetModalOpen(true);
              }}
            >
              <IndianRupee className="w-4 h-4 mr-1.5" />
              Set budget
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl bg-white hover:bg-gray-50"
              onClick={() => setTripmateModalOpen(true)}
            >
              <Users className="w-4 h-4 mr-1.5" />
              Group split ({totalGroupMembers})
            </Button>
          </div>
        </div>

        <div className="mb-6">
          <div className="w-full bg-white rounded-full h-3 shadow-inner">
            <div
              className="bg-gradient-to-r from-teal-500 to-emerald-500 h-3 rounded-full shadow-sm transition-all"
              style={{ width: `${budgetPercentage}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 justify-between items-center text-sm">
          <span className="text-teal-800 font-medium">
            Per person share ({totalGroupMembers}): <strong>{formatCurrency(perPersonShare)}</strong>
          </span>
          <div className="flex gap-3">
            <button
              onClick={() => setShowBreakdown((v) => !v)}
              className="text-teal-600 hover:text-teal-700 font-medium"
            >
              {showBreakdown ? "Hide breakdown" : "View breakdown"}
            </button>
            <span className="text-gray-300">•</span>
            <button
              onClick={() => setTripmateModalOpen(true)}
              className="text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1"
            >
              <UserPlus className="w-4 h-4" /> Add tripmate
            </button>
          </div>
        </div>
      </Card>

      {/* Expenses */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Expenses</h2>
          <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as any)}>
            <SelectTrigger className="w-48 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Most recent</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="highest">Highest amount</SelectItem>
              <SelectItem value="lowest">Lowest amount</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {sortedExpenses.length === 0 ? (
          <Card className="p-12 rounded-2xl border-2 border-dashed border-gray-200 bg-white shadow-sm text-center mb-6">
            <div className="max-w-md mx-auto">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <IndianRupee className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No expenses yet</h3>
              <p className="text-gray-600 mb-6">Start tracking your trip expenses to stay within budget</p>
            </div>
          </Card>
        ) : (
          <Card className="p-6 rounded-2xl border-gray-200 bg-white shadow-sm mb-6">
            <div className="space-y-3">
              {sortedExpenses.map((expense) => (
                <div
                  key={expense.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 truncate">{expense.name}</h4>
                    <p className="text-sm text-gray-600">{expense.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">{formatCurrency(expense.amount)}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(expense.date).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      deleteExpense(expense.id);
                      toast.success("Expense removed");
                    }}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg"
                    aria-label="Delete expense"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        )}

        <div className="flex flex-wrap justify-center gap-4">
          <Button
            size="lg"
            className="bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white rounded-full px-8 shadow-lg"
            onClick={() => setAddExpenseModalOpen(true)}
          >
            <Plus className="w-5 h-5 mr-2" /> Add expense
          </Button>
          <Button
            onClick={() => {
              updateBudget({
                total: tripData.budget.total,
                spent: totalSpent,
                expenses: tripData.budget.expenses,
                categories: tripData.budget.categories,
              });
              toast.success("Budget saved!");
            }}
            size="lg"
            variant="outline"
            className="rounded-full px-8"
          >
            <Save className="w-5 h-5 mr-2" /> Save Budget
          </Button>
        </div>
      </div>

      {/* Category Breakdown */}
      {showBreakdown && activeCategories.length > 0 && (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {activeCategories.map((item, index) => (
            <Card key={index} className="p-6 rounded-2xl border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 bg-gradient-to-br ${item.color} rounded-xl`} />
                <ChevronDown className="w-5 h-5 text-gray-400" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{item.name}</h3>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(item.total)}</p>
              <p className="text-xs text-gray-500 mt-1">Spent so far</p>
            </Card>
          ))}
        </div>
      )}

      {/* Set Budget Modal */}
      <Dialog open={setBudgetModalOpen} onOpenChange={setSetBudgetModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-900">Set Total Budget</DialogTitle>
            <DialogDescription>Enter your total trip budget in Indian Rupees</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="budget" className="text-sm font-medium text-gray-700 mb-2 block">
              Budget Amount (INR)
            </Label>
            <div className="relative">
              <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                id="budget"
                type="number"
                placeholder="Enter amount"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                className="pl-10 rounded-xl text-lg"
                min="0"
                step="100"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSetBudgetModalOpen(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button
              onClick={handleSetBudget}
              className="bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-xl"
            >
              Set Budget
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Expense Modal */}
      <Dialog open={addExpenseModalOpen} onOpenChange={setAddExpenseModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-900">Add Expense</DialogTitle>
            <DialogDescription>Record a new expense for your trip</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="expense-name" className="text-sm font-medium text-gray-700 mb-2 block">
                Expense Name
              </Label>
              <Input
                id="expense-name"
                placeholder="e.g., Hotel booking, Dinner, Taxi"
                value={expenseName}
                onChange={(e) => setExpenseName(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="expense-amount" className="text-sm font-medium text-gray-700 mb-2 block">
                Amount (INR)
              </Label>
              <Input
                id="expense-amount"
                type="number"
                placeholder="Enter amount"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                className="rounded-xl"
                min="0"
              />
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-2 block">Category</Label>
              <Select value={expenseCategory} onValueChange={setExpenseCategory}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {PREDEFINED_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setAddExpenseModalOpen(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button
              onClick={handleAddExpense}
              className="bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-xl"
            >
              Add Expense
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Group Split / Tripmates Modal */}
      <Dialog open={tripmateModalOpen} onOpenChange={setTripmateModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Tripmates & Group Split</DialogTitle>
            <DialogDescription>
              Total spent ({formatCurrency(totalSpent)}) split across {totalGroupMembers} traveler(s):{" "}
              <strong>{formatCurrency(perPersonShare)} each</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex gap-2">
              <Input
                value={tripmateInput}
                onChange={(e) => setTripmateInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddTripmate()}
                placeholder="Tripmate name or email..."
                className="rounded-xl"
              />
              <Button onClick={handleAddTripmate} className="bg-teal-600 text-white rounded-xl">
                Add
              </Button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              <div className="p-3 bg-teal-50 rounded-xl flex items-center justify-between text-sm">
                <span className="font-semibold text-teal-900">You (Organizer)</span>
                <span className="font-bold text-teal-700">{formatCurrency(perPersonShare)}</span>
              </div>
              {(tripData.tripmates || []).map((tm) => (
                <div key={tm} className="p-3 bg-gray-50 rounded-xl flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-800">{tm}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-gray-700">{formatCurrency(perPersonShare)}</span>
                    <button
                      onClick={() => updateTripmates(tripData.tripmates.filter((x) => x !== tm))}
                      className="text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
