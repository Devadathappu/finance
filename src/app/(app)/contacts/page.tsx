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
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PlusCircle, Trash2 } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { useToast } from '@/hooks/use-toast';
import { useCollection, useFirebase, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, doc } from 'firebase/firestore';
import type { Contact } from '@/lib/data';
import { Skeleton } from '@/components/ui/skeleton';

export default function ContactsPage() {
  const { toast } = useToast();
  const { firestore, user } = useFirebase();

  const contactsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, `/users/${user.uid}/contacts`));
  }, [firestore, user]);

  const { data: contacts, isLoading } = useCollection<Contact>(contactsQuery);

  const handleAddContact = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!firestore || !user) return;

    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const phoneNumber = formData.get('phoneNumber') as string;

    if (!name) {
      toast({
        title: 'Error',
        description: 'Contact name is required.',
        variant: 'destructive',
      });
      return;
    }

    const newContactRef = doc(collection(firestore, `/users/${user.uid}/contacts`));

    addDocumentNonBlocking(collection(firestore, `/users/${user.uid}/contacts`), {
      id: newContactRef.id,
      userId: user.uid,
      name,
      email,
      phoneNumber,
    });

    toast({
      title: 'Contact Added',
      description: `Successfully added ${name} to your contacts.`,
    });

    document.getElementById('close-contact-dialog')?.click();
    event.currentTarget.reset();
  };

  const handleDeleteContact = (contact: Contact) => {
    if (!firestore || !user) return;
    const contactDoc = doc(firestore, `/users/${user.uid}/contacts`, contact.id);
    deleteDocumentNonBlocking(contactDoc);
    toast({
      title: 'Contact Deleted',
      description: `${contact.name} has been removed from your contacts.`,
    });
  };

  return (
    <>
      <Header
        title="Contacts"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Contacts' }]}
        actions={
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" className="h-8 gap-1">
                <PlusCircle className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  Add Contact
                </span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <form onSubmit={handleAddContact}>
                <DialogHeader>
                  <DialogTitle className="font-headline">Add New Contact</DialogTitle>
                  <DialogDescription>
                    Add a new contact to easily track IOUs.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">
                      Name
                    </Label>
                    <Input id="name" name="name" placeholder="e.g., Jane Doe" className="col-span-3" required />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="email" className="text-right">
                      Email
                    </Label>
                    <Input id="email" name="email" type="email" placeholder="jane@example.com" className="col-span-3" />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="phoneNumber" className="text-right">
                      Phone
                    </Label>
                    <Input id="phoneNumber" name="phoneNumber" placeholder="123-456-7890" className="col-span-3" />
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="ghost" id="close-contact-dialog">Cancel</Button>
                  </DialogClose>
                  <Button type="submit">Save Contact</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />
      <main className="flex-1 p-4 sm:px-6 sm:py-0">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Your Contacts</CardTitle>
            <CardDescription>
              A list of people for tracking IOUs.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone Number</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                  </TableRow>
                ))}
                {contacts?.map((contact) => (
                  <TableRow key={contact.id}>
                    <TableCell className="font-medium">{contact.name}</TableCell>
                    <TableCell>{contact.email || 'N/A'}</TableCell>
                    <TableCell>{contact.phoneNumber || 'N/A'}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteContact(contact)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
             {contacts?.length === 0 && !isLoading && (
              <p className="text-center text-muted-foreground py-8">You haven't added any contacts yet.</p>
            )}
          </CardContent>
        </Card>
      </main>
    </>
  );
}
