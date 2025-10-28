'use client';

import React, { useState, useTransition } from 'react';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getRecommendationsAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Lightbulb, Target, TrendingUp } from 'lucide-react';
import { BudgetRecommendationOutput } from '@/ai/flows/budget-recommendation-engine';
import { useCollection, useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, query, doc } from 'firebase/firestore';
import { Expense, Iou, UserProfile } from '@/lib/data';

export default function RecommendationsPage() {
  const [result, setResult] = useState<BudgetRecommendationOutput | null>(null);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const { firestore, user } = useFirebase();

  const expensesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, `/users/${user.uid}/expenses`));
  }, [firestore, user]);

  const iousQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, `/users/${user.uid}/ious`));
  }, [firestore, user]);
  
  const userProfileDoc = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, `/users/${user.uid}`);
  }, [firestore, user]);

  const { data: expenses, isLoading: isLoadingExpenses } = useCollection<Expense>(expensesQuery);
  const { data: ious, isLoading: isLoadingIous } = useCollection<Iou>(iousQuery);
  const { data: userProfile, isLoading: isLoadingProfile } = useDoc<UserProfile>(userProfileDoc);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setResult(null);

    startTransition(async () => {
      if (!expenses || expenses.length === 0) {
        toast({
            title: 'Not Enough Data',
            description: 'You need some expense data to generate recommendations.',
            variant: 'destructive',
          });
          return;
      }

      const response = await getRecommendationsAction({
        spendingData: JSON.stringify(expenses),
        iouData: JSON.stringify(ious ?? []),
        balance: userProfile?.balance ?? 0,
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
  
  const isLoading = isPending || isLoadingExpenses || isLoadingIous || isLoadingProfile;

  return (
    <>
      <Header
        title="Recommendations"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Recommendations' }]}
      />
      <main className="flex-1 p-4 sm:px-6 sm:py-0">
        <div className="grid gap-8 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Budget Recommendation Engine</CardTitle>
              <CardDescription>
                Our AI will analyze your spending habits, IOUs, and current balance to provide personalized advice on how to improve your financial health.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardFooter>
                <Button type="submit" disabled={isLoading || (!expenses && !ious)}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Get Recommendations
                </Button>
              </CardFooter>
            </form>
          </Card>

          <div className="space-y-8">
            {isPending && (
              <div className="flex h-full min-h-64 items-center justify-center rounded-lg border border-dashed">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            )}
            {result ? (
              <>
                <Card>
                  <CardHeader className="flex-row items-center gap-4 space-y-0">
                     <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <TrendingUp className="h-6 w-6" />
                     </div>
                     <div>
                        <CardTitle className="font-headline">Summary</CardTitle>
                        <CardDescription>{result.summary}</CardDescription>
                    </div>
                  </CardHeader>
                </Card>
                 <Card>
                  <CardHeader className="flex-row items-center gap-4 space-y-0">
                     <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
                        <Target className="h-6 w-6" />
                     </div>
                     <div>
                        <CardTitle className="font-headline">Recommendations</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      {result.recommendations.map((rec, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <Lightbulb className="mt-1 h-4 w-4 flex-shrink-0 text-accent" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
                 <Card>
                  <CardHeader>
                     <CardTitle className="font-headline">Potential Monthly Savings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-4xl font-bold text-accent">₹{result.savingsPotential.toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">If all recommendations are followed.</p>
                  </CardContent>
                </Card>
              </>
            ) : (
               !isPending && <div className="flex h-full min-h-64 items-center justify-center rounded-lg border border-dashed">
                  <p className="text-muted-foreground">Your recommendations will appear here.</p>
                </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
