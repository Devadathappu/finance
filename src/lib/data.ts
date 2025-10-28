import { Timestamp } from "firebase/firestore";

export type Expense = {
  id: string;
  userId: string;
  category: string;
  description: string;
  amount: number;
  date: Timestamp;
};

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
  userId: string;
  contactName: string;
  amount: number;
  dueDate: Timestamp;
  status: 'pending' | 'paid' | 'overdue';
  type: 'lent' | 'borrowed';
};

export type Contact = {
  id: string;
  userId: string;
  name: string;
  email?: string;
  phoneNumber?: string;
}

export type UserProfile = {
    id: string;
    name: string;
    email: string;
    balance: number;
}

    