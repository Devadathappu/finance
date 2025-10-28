'use server';

/**
 * @fileOverview Provides personalized budget recommendations based on user spending habits.
 *
 * - getBudgetRecommendations - A function to analyze spending and suggest budget adjustments.
 * - BudgetRecommendationInput - The input type for the getBudgetRecommendations function.
 * - BudgetRecommendationOutput - The return type for the getBudgetRecommendations function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const BudgetRecommendationInputSchema = z.object({
  spendingData: z
    .string()
    .describe(
      'A JSON string containing the user\u0027s spending data. Include expense categories and amounts.'
    ),
  income: z.number().describe('The user\u0027s monthly income.'),
  savingsGoal: z
    .number()
    .describe(
      'The user\u0027s desired monthly savings amount. Must be in the same currency as the income.'
    ),
   balance: z.number().describe('The user\u0027s current total balance.')
});

export type BudgetRecommendationInput = z.infer<
  typeof BudgetRecommendationInputSchema
>;

const BudgetRecommendationOutputSchema = z.object({
  summary: z
    .string()
    .describe(
      'A summary of the budget analysis and key recommendations. Should be 2-3 sentences long.'
    ),
  recommendations: z
    .array(z.string())
    .describe(
      'A list of specific, actionable recommendations for adjusting the budget to meet the savings goal.'
    ),
  savingsPotential: z
    .number()
    .describe(
      'The estimated amount the user could save per month if they follow the recommendations.'
    ),
});

export type BudgetRecommendationOutput = z.infer<
  typeof BudgetRecommendationOutputSchema
>;

export async function getBudgetRecommendations(
  input: BudgetRecommendationInput
): Promise<BudgetRecommendationOutput> {
  return budgetRecommendationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'budgetRecommendationPrompt',
  input: {schema: BudgetRecommendationInputSchema},
  output: {schema: BudgetRecommendationOutputSchema},
  prompt: `You are a personal finance advisor. Analyze the user\u0027s spending data and provide personalized recommendations to help them meet their savings goal.

  Spending Data: {{{spendingData}}}
  Monthly Income: {{{income}}}
  Savings Goal: {{{savingsGoal}}}
  Current Balance: {{{balance}}}

  Consider the user\u0027s income, spending habits, current balance, and savings goal to identify areas where they can reduce spending and increase savings. Provide specific, actionable recommendations and estimate the potential savings. Ensure all currency is in Indian Rupees (₹).

  Format your output as a JSON object with the following keys:
  - summary: A 2-3 sentence summary of your analysis and key recommendations.
  - recommendations: A list of specific, actionable recommendations for adjusting the budget to meet the savings goal. 
  - savingsPotential: The estimated amount the user could save per month if they follow the recommendations. All currency values in the output must be in Indian Rupees (₹).
  `,
});

const budgetRecommendationFlow = ai.defineFlow(
  {
    name: 'budgetRecommendationFlow',
    inputSchema: BudgetRecommendationInputSchema,
    outputSchema: BudgetRecommendationOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
