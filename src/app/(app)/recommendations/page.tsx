'use client';

import React, { useState, useTransition } from 'react';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getRecommendationsAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Lightbulb, Target, TrendingUp } from 'lucide-react';
import { BudgetRecommendationOutput } from '@/ai/flows/budget-recommendation-engine';
import { useCollection, useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, query, doc } from 'firebase/firestore';
import { Expense, UserProfile } from '@/lib/data';

export default function RecommendationsPage() {
  const [income, setIncome] = useState('50000');
  const [savingsGoal, setSavingsGoal] = useState('10000');
  const [result, setResult] = useState<BudgetRecommendationOutput | null>(null);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const { firestore, user } = useFirebase();

  const expensesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, `/users/${user.uid}/expenses`));
  }, [firestore, user]);
  
  const userProfileDoc = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, `/users/${user.uid}`);
  }, [firestore, user]);

  const { data: expenses } = useCollection<Expense>(expensesQuery);
  const { data: userProfile } = useDoc<UserProfile>(userProfileDoc);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setResult(null);

    startTransition(async () => {
      const parsedIncome = parseFloat(income);
      const parsedSavingsGoal = parseFloat(savingsGoal);

      if (isNaN(parsedIncome) || isNaN(parsedSavingsGoal)) {
        toast({
          title: 'Error',
          description: 'Please enter valid numbers for income and savings goal.',
          variant: 'destructive',
        });
        return;
      }
      
      if (!expenses || expenses.length === 0) {
        toast({
            title: 'Error',
            description: 'No expense data available to generate recommendations.',
            variant: 'destructive',
          });
          return;
      }

      const response = await getRecommendationsAction({
        income: parsedIncome,
        savingsGoal: parsedSavingsGoal,
        spendingData: JSON.stringify(expenses),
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
                Enter your financial details to get AI-powered advice on how to meet your savings goals. Your expense and balance data is used automatically.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="income">Monthly Income (₹)</Label>
                  <Input
                    id="income"
                    type="number"
                    placeholder="e.g., 50000"
                    value={income}
                    onChange={(e) => setIncome(e.target.value)}
                    disabled={isPending}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="savings-goal">Monthly Savings Goal (₹)</Label>
                  <Input
                    id="savings-goal"
                    type="number"
                    placeholder="e.g., 10000"
                    value={savingsGoal}
                    onChange={(e) => setSavingsGoal(e.target.value)}
                    disabled={isPending}
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={isPending || !expenses}>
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
                    <p className="text-4xl font-bold text-green-600">₹{result.savingsPotential.toFixed(2)}</p>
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

    