'use client';

import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Download, PlusCircle, Trash2 } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { expenseCategories } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { useCollection, useFirebase, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, serverTimestamp, doc, runTransaction, getDoc } from 'firebase/firestore';
import type { Expense } from '@/lib/data';
import { Skeleton } from '@/components/ui/skeleton';

export default function ExpensesPage() {
  const { toast } = useToast();
  const { firestore, user } = useFirebase();

  const expensesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, `/users/${user.uid}/expenses`));
  }, [firestore, user]);

  const { data: expenses, isLoading } = useCollection<Expense>(expensesQuery);

  const handleGenerateReport = () => {
    toast({
      title: 'Report Generated',
      description: 'Your expense report has been successfully downloaded.',
    });
  };
  
  const handleAddExpense = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!firestore || !user) return;

    const formData = new FormData(event.currentTarget);
    const description = formData.get('description') as string;
    const amount = parseFloat(formData.get('amount') as string);
    const category = formData.get('category') as string;

    if (!description || !amount || !category) {
      toast({
        title: 'Error',
        description: 'Please fill out all fields.',
        variant: 'destructive',
      });
      return;
    }
    
    const expensesCollection = collection(firestore, `/users/${user.uid}/expenses`);
    const userProfileDocRef = doc(firestore, `/users/${user.uid}`);
    const newExpenseRef = doc(expensesCollection);

    try {
        await runTransaction(firestore, async (transaction) => {
            const userProfileDoc = await transaction.get(userProfileDocRef);
            let currentBalance = userProfileDoc.exists() ? userProfileDoc.data().balance : 0;
            
            const newBalance = currentBalance - amount;

            if (userProfileDoc.exists()) {
                transaction.update(userProfileDocRef, { balance: newBalance });
            } else {
                transaction.set(userProfileDocRef, { balance: newBalance, email: user.email, name: user.displayName || 'Anonymous' });
            }
            
            transaction.set(newExpenseRef, {
                id: newExpenseRef.id,
                description,
                amount,
                category,
                date: serverTimestamp(),
                userId: user.uid,
            });
        });

        toast({
            title: 'Expense Added',
            description: 'Your new expense has been logged and balance updated.',
        });
    } catch (e) {
        console.error("Transaction failed: ", e);
        toast({
            title: 'Error',
            description: 'Failed to add expense.',
            variant: 'destructive'
        });
    }
    
    document.getElementById('close-dialog')?.click();
    event.currentTarget.reset();
  };

  const handleDeleteExpense = (expense: Expense) => {
    if (!firestore || !user) return;
    const expenseDocRef = doc(firestore, `/users/${user.uid}/expenses`, expense.id);
    const userProfileDocRef = doc(firestore, `/users/${user.uid}`);
    
    runTransaction(firestore, async (transaction) => {
        const userProfileDoc = await transaction.get(userProfileDocRef);
        if (!userProfileDoc.exists()) {
            throw "User profile does not exist!";
        }
        
        const currentBalance = userProfileDoc.data().balance ?? 0;
        const newBalance = currentBalance + expense.amount;

        transaction.update(userProfileDocRef, { balance: newBalance });
        transaction.delete(expenseDocRef);
    }).then(() => {
        toast({
          title: 'Expense Deleted',
          description: 'The expense has been removed and your balance restored.',
        });
    }).catch((e) => {
        console.error("Transaction failed: ", e);
        toast({
            title: 'Error',
            description: 'Failed to delete expense.',
            variant: 'destructive'
        });
    });
  };


  return (
    <>
      <Header
        title="Expenses"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Expenses' }]}
        actions={
          <>
            <Button size="sm" variant="outline" className="h-8 gap-1" onClick={handleGenerateReport}>
              <Download className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Generate Report
              </span>
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm" className="h-8 gap-1">
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                    Add Expense
                  </span>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleAddExpense}>
                  <DialogHeader>
                    <DialogTitle className="font-headline">Add New Expense</DialogTitle>
                    <DialogDescription>
                      Log a new expense. Click save when you're done.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="description" className="text-right">
                        Description
                      </Label>
                      <Input id="description" name="description" placeholder="e.g., Coffee with friends" className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="amount" className="text-right">
                        Amount
                      </Label>
                      <Input id="amount" name="amount" type="number" step="0.01" placeholder="25.50" className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="category" className="text-right">
                        Category
                      </Label>
                      <Select name="category">
                        <SelectTrigger className="col-span-3">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                          {expenseCategories.map((cat) => (
                            <SelectItem key={cat} value={cat.toLowerCase()}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <DialogClose id="close-dialog" />
                    <Button type="submit">Save Expense</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </>
        }
      />
      <main className="flex-1 p-4 sm:px-6 sm:py-0">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Expense History</CardTitle>
            <CardDescription>
              A detailed list of your recent expenses.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                  </TableRow>
                ))}
                {expenses?.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell className="font-medium">{expense.description}</TableCell>
                    <TableCell>{expense.category}</TableCell>
                    <TableCell>{expense.date?.seconds ? new Date(expense.date.seconds * 1000).toLocaleDateString() : 'Just now'}</TableCell>
                    <TableCell className="text-right">₹{expense.amount.toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteExpense(expense)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
