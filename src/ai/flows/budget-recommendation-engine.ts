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
      'A JSON string of the user\'s expense records. Each record includes categories, amounts, and dates.'
    ),
  iouData: z
    .string()
    .describe(
      'A JSON string of the user\'s IOU records (money lent and borrowed). Includes amounts, types, and statuses.'
    ),
  balance: z.number().describe('The user\'s current total wallet balance.')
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
      'A list of specific, actionable recommendations for adjusting the budget and managing finances.'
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
  prompt: `You are a personal finance advisor. Analyze the user's financial data to provide personalized recommendations for improving their financial health.

  Spending Data: {{{spendingData}}}
  IOU Data (Lent/Borrowed): {{{iouData}}}
  Current Balance: {{{balance}}}

  Analyze the user's spending habits, their IOU situation (money they are owed and money they owe), and their current balance. Identify areas for potential savings, suggest strategies for managing their IOUs, and provide actionable recommendations. Estimate the potential monthly savings in Indian Rupees (₹).

  Format your output as a JSON object with the following keys:
  - summary: A 2-3 sentence summary of your analysis and key recommendations.
  - recommendations: A list of specific, actionable recommendations. Include advice on spending cuts and managing IOUs.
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
