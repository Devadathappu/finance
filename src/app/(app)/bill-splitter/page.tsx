'use client';

import React, { useState, useTransition } from 'react';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { splitBillAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Loader2, User, ArrowRight } from 'lucide-react';
import { IntelligentBillSplitterOutput } from '@/ai/flows/intelligent-bill-splitter';

export default function BillSplitterPage() {
  const [participants, setParticipants] = useState('');
  const [billDescription, setBillDescription] = useState('');
  const [result, setResult] = useState<IntelligentBillSplitterOutput | null>(null);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setResult(null);

    startTransition(async () => {
      const participantList = participants.split(',').map((p) => p.trim()).filter(Boolean);

      if (participantList.length < 1 || !billDescription) {
        toast({
          title: 'Error',
          description: 'Please provide a bill description and at least one participant.',
          variant: 'destructive',
        });
        return;
      }

      const response = await splitBillAction({
        billDescription,
        participants: participantList,
      });

      if (response.success && response.data) {
        setResult(response.data);
      } else {
        toast({
          title: 'AI Error',
          description: response.error,
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <>
      <Header
        title="Bill Splitter"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Bill Splitter' }]}
      />
      <main className="flex-1 p-4 sm:px-6 sm:py-0">
        <div className="grid gap-8 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Intelligent Bill Splitter</CardTitle>
              <CardDescription>
                Describe the bill, who was involved, and who paid. Our AI will handle the math.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="participants">Participants (comma-separated)</Label>
                  <Input
                    id="participants"
                    placeholder="e.g., Me, Alice, Bob"
                    value={participants}
                    onChange={(e) => setParticipants(e.target.value)}
                    disabled={isPending}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bill-description">Bill Description</Label>
                  <Textarea
                    id="bill-description"
                    placeholder="e.g., Dinner at The Grand Restaurant. Total was ₹1500. I paid for everyone. Bob had the steak (₹300)..."
                    className="min-h-[150px]"
                    value={billDescription}
                    onChange={(e) => setBillDescription(e.target.value)}
                    disabled={isPending}
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Split Bill
                </Button>
              </CardFooter>
            </form>
          </Card>

          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle className="font-headline">Results</CardTitle>
              <CardDescription>
                Here's the breakdown of who owes what to whom.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              {isPending && (
                <div className="flex h-full items-center justify-center rounded-lg border border-dashed">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              )}
              {result && (
                <div className="space-y-6">
                   <div>
                    <h3 className="font-semibold text-muted-foreground">Total Bill</h3>
                    <p className="text-2xl font-bold">₹{result.total.toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">Paid by <span className="font-medium text-foreground">{result.payer}</span></p>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-2">Settlements</h3>
                    {result.settlements.length > 0 ? (
                      <ul className="space-y-2">
                        {result.settlements.map((settlement, index) => (
                          <li key={index} className="flex items-center justify-between rounded-md border bg-background p-3">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium text-destructive">{settlement.from}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <ArrowRight className="h-4 w-4" />
                              <span className="font-semibold text-foreground">₹{settlement.amount.toFixed(2)}</span>
                              <ArrowRight className="h-4 w-4" />
                            </div>
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium text-green-600">{settlement.to}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">The bill is already settled!</p>
                    )}
                  </div>
                  
                  <div>
                    <h3 className="font-semibold mb-2">Summary</h3>
                    <p className="text-sm text-muted-foreground">{result.summary}</p>
                  </div>
                </div>
              )}
              {!isPending && !result && (
                <div className="flex h-full items-center justify-center rounded-lg border border-dashed">
                  <p className="text-muted-foreground">Results will appear here.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
