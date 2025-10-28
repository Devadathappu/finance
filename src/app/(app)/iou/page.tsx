'use client';

import React from 'react';
import { Header } from '@/components/layout/header';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useCollection, useFirebase, useMemoFirebase, updateDocumentNonBlocking, addDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase';
import { collection, query, doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import type { Iou } from '@/lib/data';
import { Skeleton } from '@/components/ui/skeleton';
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
import { PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';

const IouCard = ({ iou }: { iou: Iou }) => {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();

  const handleMarkAsPaid = () => {
    if (!firestore || !user) return;
    
    const iouDocRef = doc(firestore, `/users/${user.uid}/ious`, iou.id);
    const userProfileDocRef = doc(firestore, `/users/${user.uid}`);

    runTransaction(firestore, async (transaction) => {
        const userProfileDoc = await transaction.get(userProfileDocRef);
        if (!userProfileDoc.exists()) {
            throw "User profile does not exist!";
        }

        let currentBalance = userProfileDoc.data().balance ?? 0;
        let newBalance = currentBalance;

        if (iou.type === 'lent') {
            // Money I lent is coming back to me, so balance increases
            newBalance += iou.amount;
        } else { // 'borrowed'
            // Money I borrowed is being paid back, so balance decreases
            newBalance -= iou.amount;
        }

        transaction.update(userProfileDocRef, { balance: newBalance });
        transaction.update(iouDocRef, { status: 'paid' });
    }).then(() => {
        toast({
            title: 'IOU Paid',
            description: `The IOU with ${iou.contactName} has been marked as paid and your balance updated.`,
        });
    }).catch((e) => {
        console.error("Transaction failed: ", e);
        toast({
            title: 'Error',
            description: 'Failed to mark IOU as paid.',
            variant: 'destructive'
        });
    });
  };
  
  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-4">
        <Avatar>
          <AvatarImage data-ai-hint="person portrait" src={`https://picsum.photos/seed/${iou.id}/40/40`} />
          <AvatarFallback>{iou.contactName.charAt(0)}</AvatarFallback>
        </Avatar>
        <div>
          <CardTitle>{iou.contactName}</CardTitle>
          <CardDescription>Due by {iou.dueDate?.seconds ? new Date(iou.dueDate.seconds * 1000).toLocaleDateString() : 'N/A'}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">
          ₹{iou.amount.toFixed(2)}
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Badge variant={iou.status === 'paid' ? 'secondary' : 'default'} className={cn(iou.status === 'pending' && 'bg-accent text-accent-foreground')}>
          {iou.status}
        </Badge>
        {iou.status === 'pending' && <Button size="sm" onClick={handleMarkAsPaid}>Mark as Paid</Button>}
      </CardFooter>
    </Card>
  );
}

export default function IouPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const [dueDate, setDueDate] = React.useState<Date>();


  const iousQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, `/users/${user.uid}/ious`));
  }, [firestore, user]);
  
  const { data: ious, isLoading } = useCollection<Iou>(iousQuery);

  const lent = ious?.filter((iou) => iou.type === 'lent') ?? [];
  const borrowed = ious?.filter((iou) => iou.type === 'borrowed') ?? [];
  
  const handleAddIou = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!firestore || !user || !dueDate) return;

    const formData = new FormData(event.currentTarget);
    const contactName = formData.get('name') as string;
    const amount = parseFloat(formData.get('amount') as string);
    const type = formData.get('type') as 'lent' | 'borrowed';

    if (!contactName || isNaN(amount) || !type) {
      toast({
        title: 'Error',
        description: 'Please fill out all fields correctly.',
        variant: 'destructive',
      });
      return;
    }
    
    const iousCollection = collection(firestore, `/users/${user.uid}/ious`);
    const newIouRef = doc(iousCollection);

    addDocumentNonBlocking(iousCollection, {
      id: newIouRef.id,
      contactName,
      amount,
      type,
      dueDate,
      status: 'pending',
      userId: user.uid,
    });

    toast({
      title: 'IOU Added',
      description: 'Your new IOU has been logged.',
    });
    
    document.getElementById('close-iou-dialog')?.click();
    event.currentTarget.reset();
    setDueDate(undefined);
  };


  return (
    <>
      <Header
        title="IOUs"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'IOUs' }]}
        actions={
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" className="h-8 gap-1">
                <PlusCircle className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  Add IOU
                </span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <form onSubmit={handleAddIou}>
                <DialogHeader>
                  <DialogTitle className="font-headline">Add New IOU</DialogTitle>
                  <DialogDescription>
                    Log a new IOU for money lent or borrowed.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">
                      Name
                    </Label>
                    <Input id="name" name="name" placeholder="e.g., Jane Doe" className="col-span-3" />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="amount" className="text-right">
                      Amount
                    </Label>
                    <Input id="amount" name="amount" type="number" step="0.01" placeholder="100.00" className="col-span-3" />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="type" className="text-right">
                      Type
                    </Label>
                    <Select name="type">
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select a type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="lent">I Lent</SelectItem>
                        <SelectItem value="borrowed">I Borrowed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="due-date" className="text-right">
                      Due Date
                    </Label>
                    <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "col-span-3 justify-start text-left font-normal",
                              !dueDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dueDate ? format(dueDate, "PPP") : <span>Pick a date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={dueDate}
                            onSelect={setDueDate}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose id="close-iou-dialog" />
                  <Button type="submit">Save IOU</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />
      <main className="flex-1 p-4 sm:px-6 sm:py-0">
        <Tabs defaultValue="lent">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="lent">Money Lent</TabsTrigger>
            <TabsTrigger value="borrowed">Money Borrowed</TabsTrigger>
          </TabsList>
          <TabsContent value="lent">
            {isLoading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-4">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-56" />)}
              </div>
            ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-4">
              {lent.map((iou) => (
                <IouCard key={iou.id} iou={iou} />
              ))}
            </div>
            )}
             {lent.length === 0 && !isLoading && <p className="text-muted-foreground text-center mt-8">You haven't lent money to anyone.</p>}
          </TabsContent>
          <TabsContent value="borrowed">
            {isLoading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-4">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-56" />)}
              </div>
            ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-4">
              {borrowed.map((iou) => (
                <IouCard key={iou.id} iou={iou} />
              ))}
            </div>
            )}
            {borrowed.length === 0 && !isLoading && <p className="text-muted-foreground text-center mt-8">You don't owe money to anyone.</p>}
          </TabsContent>
        </Tabs>
      </main>
    </>
  );
}
