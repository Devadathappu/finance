'use client';

import React, { useTransition } from 'react';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Trash2 } from 'lucide-react';
import { useFirebase } from '@/firebase';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { resetAllDataAction } from '@/lib/actions';


export default function SettingsPage() {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const { firestore, user } = useFirebase();

  const handleResetData = () => {
    startTransition(async () => {
        if (!firestore || !user) {
            toast({
                title: 'Error',
                description: 'You must be logged in to perform this action.',
                variant: 'destructive',
            });
            return;
        }

      const response = await resetAllDataAction(firestore, user.uid);

      if (response.success) {
        toast({
          title: 'Data Reset',
          description: 'All your application data has been successfully reset.',
        });
      } else {
        toast({
          title: 'Error',
          description: response.error,
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <>
      <Header
        title="Settings"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Settings' }]}
      />
      <main className="flex-1 p-4 sm:px-6 sm:py-0">
        <div className="max-w-xl">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline text-destructive">Danger Zone</CardTitle>
              <CardDescription>
                These actions are irreversible. Please be certain before proceeding.
              </CardDescription>
            </CardHeader>
            <CardContent>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={isPending}>
                            {isPending ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Trash2 className="mr-2 h-4 w-4" />
                            )}
                            Reset All Data
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete all of your
                            expenses, IOUs, and reset your wallet balance.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleResetData} className="bg-destructive hover:bg-destructive/90">
                            Yes, reset everything
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
              <p className="text-sm text-muted-foreground mt-2">
                This will delete all expenses, IOUs, and reset your wallet balance to zero.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}

    