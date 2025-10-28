'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card"
import {
  DollarSign,
  CreditCard,
  Users,
  Activity,
  Wallet,
} from "lucide-react"
import { Header } from "@/components/layout/header"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from "@/components/ui/chart"
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { useCollection, useDoc, useFirebase, useMemoFirebase, setDocumentNonBlocking } from "@/firebase";
import { collection, query, doc, runTransaction } from "firebase/firestore";
import type { Expense, Iou, UserProfile } from "@/lib/data";
import { Skeleton } from "@/components/ui/skeleton";
import React from "react";


const chartConfig = {
  amount: {
    label: "Amount",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig

export default function DashboardPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();

  const userProfileDoc = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, `/users/${user.uid}`);
  }, [firestore, user]);

  const expensesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, `/users/${user.uid}/expenses`));
  }, [firestore, user]);

  const iousQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, `/users/${user.uid}/ious`));
  }, [firestore, user]);

  const { data: userProfile, isLoading: isLoadingProfile } = useDoc<UserProfile>(userProfileDoc);
  const { data: expenses, isLoading: isLoadingExpenses } = useCollection<Expense>(expensesQuery);
  const { data: ious, isLoading: isLoadingIous } = useCollection<Iou>(iousQuery);


  const totalExpenses = expenses?.reduce((acc, expense) => acc + expense.amount, 0) ?? 0;
  const totalLent = ious?.filter((iou) => iou.type === "lent").reduce((acc, iou) => acc + iou.amount, 0) ?? 0;
  const totalBorrowed = ious?.filter((iou) => iou.type === "borrowed").reduce((acc, iou) => acc + iou.amount, 0) ?? 0;

  const chartData = expenses?.reduce((acc, expense) => {
    const existing = acc.find((item) => item.category === expense.category);
    if (existing) {
      existing.amount += expense.amount;
    } else {
      acc.push({ category: expense.category, amount: expense.amount });
    }
    return acc;
  }, [] as { category: string; amount: number }[]) ?? [];

  const recentTransactions = expenses?.slice(0, 5) ?? [];

  const handleUpdateBalance = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!firestore || !user) return;
    
    const userProfileDocRef = doc(firestore, `/users/${user.uid}`);

    const formData = new FormData(event.currentTarget);
    const newBalance = parseFloat(formData.get('balance') as string);

    if (isNaN(newBalance)) {
      toast({
        title: 'Error',
        description: 'Please enter a valid number for the balance.',
        variant: 'destructive',
      });
      return;
    }
    
    try {
        await runTransaction(firestore, async (transaction) => {
            const userProfileDoc = await transaction.get(userProfileDocRef);
            if (userProfileDoc.exists()) {
                transaction.update(userProfileDocRef, { balance: newBalance });
            } else {
                transaction.set(userProfileDocRef, {
                    balance: newBalance,
                    email: user.email,
                    name: user.displayName || 'Anonymous',
                    id: user.uid,
                });
            }
        });
        toast({
          title: 'Balance Updated',
          description: 'Your wallet balance has been successfully updated.',
        });

    } catch (e) {
        console.error("Transaction failed: ", e);
        toast({
            title: 'Error updating balance',
            description: 'Could not update your balance. Please try again.',
            variant: 'destructive',
        });
    }


    document.getElementById('close-balance-dialog')?.click();
  };

  const currentBalance = userProfile?.balance ?? 0;


  return (
    <>
      <Header title="Dashboard" breadcrumbs={[{ label: 'Dashboard' }]} />
      <main className="flex flex-1 flex-col gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
        <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">My Wallet</CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingProfile ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">₹{currentBalance.toFixed(2)}</div>}
              <p className="text-xs text-muted-foreground">Your current available funds</p>
            </CardContent>
            <CardFooter>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">Set Balance</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleUpdateBalance}>
                  <DialogHeader>
                    <DialogTitle className="font-headline">Update Wallet Balance</DialogTitle>
                    <DialogDescription>
                      Set your total available funds.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="balance" className="text-right">
                        Balance
                      </Label>
                      <Input id="balance" name="balance" type="number" placeholder="50000" className="col-span-3" defaultValue={currentBalance || ''} />
                    </div>
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button type="button" variant="ghost" id="close-balance-dialog">Cancel</Button>
                    </DialogClose>
                    <Button type="submit">Save Balance</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Expenses
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingExpenses ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">₹{totalExpenses.toFixed(2)}</div>}
              <p className="text-xs text-muted-foreground">
                in the last 30 days
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Money Lent
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingIous ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">+₹{totalLent.toFixed(2)}</div>}
              <p className="text-xs text-muted-foreground">
                {ious?.filter(i => i.type === 'lent' && i.status === 'pending').length} pending repayments
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Money Borrowed</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingIous ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">-₹{totalBorrowed.toFixed(2)}</div>}
              <p className="text-xs text-muted-foreground">
                 {ious?.filter(i => i.type === 'borrowed' && i.status === 'pending').length} open debts
              </p>
            </CardContent>
          </Card>
          
        </div>
        <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle className="font-headline">Overview</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
              {isLoadingExpenses ? <div className="flex h-[300px] w-full items-center justify-center"><Skeleton className="h-full w-full" /></div> : (
              <ChartContainer config={chartConfig} className="h-[300px] w-full">
                <BarChart accessibilityLayer data={chartData}>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="category"
                    tickLine={false}
                    tickMargin={10}
                    axisLine={false}
                    tickFormatter={(value) => value.slice(0, 3)}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent indicator="dot" formatter={(value) => `₹${Number(value).toFixed(2)}`} />}
                  />
                  <Bar dataKey="amount" fill="var(--color-amount)" radius={4} />
                </BarChart>
              </ChartContainer>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Recent Transactions</CardTitle>
              <CardDescription>
                Your most recent expenses this month.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-8">
              {isLoadingExpenses ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="grid gap-1 w-full">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                    <Skeleton className="h-5 w-12 ml-auto" />
                  </div>
                ))
              ) : recentTransactions.map((tx) => {
                const placeholderImage = PlaceHolderImages.find(p => p.id === tx.id);
                return (
                  <div key={tx.id} className="flex items-center gap-4">
                    <Avatar className="hidden h-9 w-9 sm:flex">
                      <AvatarImage data-ai-hint={placeholderImage?.imageHint || 'person portrait'} src={placeholderImage?.imageUrl || `https://picsum.photos/seed/${tx.id}/40/40`} alt="Avatar" />
                      <AvatarFallback>{tx.description.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="grid gap-1">
                      <p className="text-sm font-medium leading-none">{tx.description}</p>
                      <p className="text-sm text-muted-foreground">
                        {tx.category}
                      </p>
                    </div>
                    <div className="ml-auto font-medium">₹{tx.amount.toFixed(2)}</div>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  )
}
