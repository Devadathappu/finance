export type Expense = {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
};

export const expenses: Expense[] = [
  { id: '1', category: 'Groceries', description: 'Weekly grocery shopping', amount: 75.6, date: '2024-07-20' },
  { id: '2', category: 'Transport', description: 'Monthly metro pass', amount: 55, date: '2024-07-01' },
  { id: '3', category: 'Entertainment', description: 'Cinema tickets', amount: 25, date: '2024-07-18' },
  { id: '4', category: 'Food', description: 'Dinner with friends', amount: 45.5, date: '2024-07-15' },
  { id: '5', category: 'Utilities', description: 'Electricity bill', amount: 90, date: '2024-07-10' },
  { id: '6', category: 'Health', description: 'Pharmacy', amount: 15.2, date: '2024-07-22' },
  { id: '7', category: 'Shopping', description: 'New shoes', amount: 120, date: '2024-07-05' },
];

export const expenseCategories = [
  'Groceries',
  'Food',
  'Transport',
  'Entertainment',
  'Utilities',
  'Health',
  'Shopping',
  'Other',
];

export type Iou = {
  id: string;
  person: string;
  avatar: string;
  amount: number;
  dueDate: string;
  status: 'pending' | 'paid';
  type: 'lent' | 'borrowed';
};

export const ious: Iou[] = [
  { id: '1', person: 'Alice Johnson', avatar: '1', amount: 50, dueDate: '2024-08-01', status: 'pending', type: 'lent' },
  { id: '2', person: 'Bob Williams', avatar: '2', amount: 20, dueDate: '2024-07-30', status: 'pending', type: 'lent' },
  { id: '3', person: 'Charlie Brown', avatar: '3', amount: 100, dueDate: '2024-08-15', status: 'pending', type: 'borrowed' },
  { id: '4', person: 'Diana Miller', avatar: '4', amount: 75, dueDate: '2024-07-25', status: 'paid', type: 'lent' },
  { id: '5', person: 'Ethan Davis', avatar: '5', amount: 30, dueDate: '2024-08-05', status: 'pending', type: 'borrowed' },
];

export const recentTransactions = [
  {
    name: "Olivia Martin",
    email: "olivia.martin@email.com",
    amount: 1999.00,
    avatar: '6',
    description: "Shopping",
  },
  {
    name: "Jackson Lee",
    email: "jackson.lee@email.com",
    amount: 39.00,
    avatar: '7',
    description: "Food",
  },
  {
    name: "Isabella Nguyen",
    email: "isabella.nguyen@email.com",
    amount: 299.00,
    avatar: '8',
    description: "Utilities",
  },
  {
    name: "William Kim",
    email: "will@email.com",
    amount: 99.00,
    avatar: '9',
    description: "Entertainment",
  },
  {
    name: "Sofia Davis",
    email: "sofia.davis@email.com",
    amount: 39.00,
    avatar: '10',
    description: "Groceries",
  },
];
