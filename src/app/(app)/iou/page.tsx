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
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, query, doc, runTransaction, where, getDocs, setDoc } from 'firebase/firestore';
import type { Iou, Contact } from '@/lib/data';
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
        <p className="text-sm text-muted-foreground">
          {iou.type === 'lent' ? `Owed to you` : `You owe`}
        </p>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Badge variant={iou.status === 'paid' ? 'secondary' : 'default'} className={cn(iou.status === 'pending' && 'bg-accent text-accent-foreground', iou.status === 'overdue' && 'bg-destructive text-destructive-foreground' )}>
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
    return query(collection(firestore, `/users/${user.uid}/ious`), where("status", "in", ["pending", "overdue"]));
  }, [firestore, user]);
  
  const { data: ious, isLoading: isLoadingIous } = useCollection<Iou>(iousQuery);

  const contactsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, `/users/${user.uid}/contacts`));
  }, [firestore, user]);

  const { data: contacts, isLoading: isLoadingContacts } = useCollection<Contact>(contactsQuery);

  const lent = ious?.filter((iou) => iou.type === 'lent') ?? [];
  const borrowed = ious?.filter((iou) => iou.type === 'borrowed') ?? [];
  
  const handleAddIou = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!firestore || !user || !dueDate) return;

    const formData = new FormData(event.currentTarget);
    const contactId = formData.get('contactId') as string;
    const newAmount = parseFloat(formData.get('amount') as string);
    const transactionType = formData.get('type') as 'lent' | 'borrowed'; // 'lent' or 'borrowed'

    const contact = contacts?.find(c => c.id === contactId);

    if (!contact || isNaN(newAmount) || !transactionType) {
      toast({
        title: 'Error',
        description: 'Please fill out all fields correctly.',
        variant: 'destructive',
      });
      return;
    }

    try {
        await runTransaction(firestore, async (transaction) => {
            const iousCollection = collection(firestore, `users/${user.uid}/ious`);
            const existingIouQuery = query(iousCollection, where("contactName", "==", contact.name), where("status", "==", "pending"));
            const existingIouSnapshot = await getDocs(existingIouQuery);
            const existingIou = existingIouSnapshot.docs.length > 0 ? { id: existingIouSnapshot.docs[0].id, ...existingIouSnapshot.docs[0].data() } as Iou : null;

            let finalAmount = 0;
            let finalType: 'lent' | 'borrowed' = 'lent';

            if (existingIou) {
                // Update existing IOU
                const currentOwedByMe = existingIou.type === 'borrowed' ? existingIou.amount : -existingIou.amount;
                const transactionChange = transactionType === 'borrowed' ? newAmount : -newAmount;
                const finalBalance = currentOwedByMe + transactionChange;
                
                finalAmount = Math.abs(finalBalance);
                finalType = finalBalance > 0 ? 'borrowed' : 'lent';

                if (finalAmount < 0.01) {
                    transaction.update(doc(firestore, iousCollection.path, existingIou.id), { status: 'paid', amount: 0 });
                } else {
                    transaction.update(doc(firestore, iousCollection.path, existingIou.id), {
                        amount: finalAmount,
                        type: finalType,
                        dueDate: dueDate,
                        status: 'pending'
                    });
                }
            } else {
                // Create new IOU
                const newIouRef = doc(iousCollection);
                transaction.set(newIouRef, {
                    id: newIouRef.id,
                    contactName: contact.name,
                    amount: newAmount,
                    type: transactionType,
                    dueDate,
                    status: 'pending',
                    userId: user.uid,
                });
            }
        });
        toast({
            title: 'IOU Recorded',
            description: 'Your IOU with ' + contact.name + ' has been updated.',
        });

    } catch (error) {
        console.error("Failed to update IOU:", error);
        toast({
            title: 'Error',
            description: 'Could not update the IOU.',
            variant: 'destructive',
        });
    }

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
              <Button size="sm" className="h-8 gap-1" disabled={isLoadingContacts}>
                <PlusCircle className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  Add IOU
                </span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <form onSubmit={handleAddIou}>
                <DialogHeader>
                  <DialogTitle className="font-headline">Add IOU Transaction</DialogTitle>
                  <DialogDescription>
                    Log a new transaction. It will update any existing balance with the contact.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="contactId" className="text-right">
                      Contact
                    </Label>
                    <Select name="contactId">
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select a contact" />
                      </SelectTrigger>
                      <SelectContent>
                        {contacts?.map(contact => (
                            <SelectItem key={contact.id} value={contact.id}>{contact.name}</SelectItem>
                        ))}
                         {contacts?.length === 0 && <p className="p-4 text-sm text-muted-foreground">No contacts found. Please add one on the Contacts page.</p>}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="amount" className="text-right">
                      Amount
                    </Label>
                    <Input id="amount" name="amount" type="number" step="0.01" placeholder="100.00" className="col-span-3" />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="type" className="text-right">
                      Transaction
                    </Label>
                    <Select name="type">
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select transaction type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="lent">You Lent Money</SelectItem>
                        <SelectItem value="borrowed">You Borrowed Money</SelectItem>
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
                            required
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
                    <DialogClose asChild>
                      <Button type="button" variant="ghost" id="close-iou-dialog">Cancel</Button>
                    </DialogClose>
                  <Button type="submit">Save Transaction</Button>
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
            {(isLoadingIous || isLoadingContacts) ? (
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
             {lent.length === 0 && !isLoadingIous && <p className="text-muted-foreground text-center mt-8">You haven't lent money to anyone.</p>}
          </TabsContent>
          <TabsContent value="borrowed">
            {(isLoadingIous || isLoadingContacts) ? (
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
            {borrowed.length === 0 && !isLoadingIous && <p className="text-muted-foreground text-center mt-8">You don't owe money to anyone.</p>}
          </TabsContent>
        </Tabs>
      </main>
    </>
  );
}
