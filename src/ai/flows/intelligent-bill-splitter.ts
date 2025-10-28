'use server';

/**
 * @fileOverview This flow intelligently splits a bill among multiple parties, using an LLM to parse the expenses
 *  and calculate each person's share.
 *
 * - intelligentBillSplitter - A function that handles the bill splitting process.
 * - IntelligentBillSplitterInput - The input type for the intelligentBillSplitter function.
 * - IntelligentBillSplitterOutput - The return type for the intelligentBillSplitter function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IntelligentBillSplitterInputSchema = z.object({
  billDescription: z
    .string()
    .describe('A detailed description of the bill, including items, costs, and who paid.'),
  participants: z.array(z.string()).describe('A list of names of the people splitting the bill.'),
});
export type IntelligentBillSplitterInput = z.infer<typeof IntelligentBillSplitterInputSchema>;

const OwedAmountSchema = z.object({
  from: z.string().describe('The person who owes money.'),
  to: z.string().describe('The person who should receive the money.'),
  amount: z.number().describe('The amount of money to be paid.'),
});

const IntelligentBillSplitterOutputSchema = z.object({
  total: z.number().describe('The total amount of the bill.'),
  payer: z.string().describe('The name of the person who paid the bill.'),
  settlements: z.array(OwedAmountSchema).describe('A list of transactions required to settle the bill.'),
  summary: z.string().describe('A step-by-step summary of how the bill was split and the reasoning for the final amounts.'),
});
export type IntelligentBillSplitterOutput = z.infer<typeof IntelligentBillSplitterOutputSchema>;

export async function intelligentBillSplitter(
  input: IntelligentBillSplitterInput
): Promise<IntelligentBillSplitterOutput> {
  return intelligentBillSplitterFlow(input);
}

const prompt = ai.definePrompt({
  name: 'intelligentBillSplitterPrompt',
  input: {schema: IntelligentBillSplitterInputSchema},
  output: {schema: IntelligentBillSplitterOutputSchema},
  prompt: `You are an expert financial assistant that splits restaurant bills. Your task is to analyze a bill description, determine who owes what to whom, and provide a clear settlement plan. All calculations must be in Indian Rupees (₹).

  RULES:
  1.  Identify the Payer: First, determine who paid the bill from the description. If not specified, assume the user writing the prompt paid.
  2.  Calculate Total: Sum up all costs to get the total bill amount.
  3.  Split Evenly by Default: Unless specified otherwise, split the total bill evenly among all participants.
  4.  Handle Specific Items: If the description assigns specific items to individuals, attribute those costs to them directly. Any remaining unassigned costs should be split evenly among all participants.
  5.  Generate Settlements: Create a list of who needs to pay whom to settle the bill. Each settlement should have a 'from', 'to', and 'amount'. The goal is to resolve all debts with the payer.
  6.  Provide a Summary: Explain the calculation step-by-step. Start with the total, mention how it was split (evenly or by item), and conclude with the final settlement amounts.

  Participants:
  {{#each participants}}- {{this}}\n{{/each}}

  Bill Description:
  {{{billDescription}}}

  EXAMPLE 1: Simple Even Split
  - Description: "Dinner at The Grand Restaurant. Total was ₹3000. Alice paid."
  - Participants: Alice, Bob, Charlie
  - Analysis: The bill is ₹3000. Split 3 ways is ₹1000 each. Alice paid, so Bob and Charlie each owe Alice ₹1000.
  - Output:
    {
      "total": 3000,
      "payer": "Alice",
      "settlements": [
        { "from": "Bob", "to": "Alice", "amount": 1000 },
        { "from": "Charlie", "to": "Alice", "amount": 1000 }
      ],
      "summary": "The total bill was ₹3000. Split evenly among 3 people, each person's share is ₹1000. Since Alice paid the full amount, Bob and Charlie each need to pay Alice ₹1000."
    }

  EXAMPLE 2: Complex Itemized Split
  - Description: "Lunch today. I paid ₹900 total. I had a salad for ₹250. Bob had a pizza for ₹400. We shared fries for ₹250."
  - Participants: Me, Bob
  - Analysis: "I" (the user) paid ₹900. The user's salad is ₹250. Bob's pizza is ₹400. The shared fries are ₹250, so that's ₹125 each. User's total share: ₹250 (salad) + ₹125 (fries) = ₹375. Bob's total share: ₹400 (pizza) + ₹125 (fries) = ₹525. Since the user paid ₹900, Bob needs to pay the user his share of ₹525.
  - Output:
    {
      "total": 900,
      "payer": "Me",
      "settlements": [
        { "from": "Bob", "to": "Me", "amount": 525 }
      ],
      "summary": "The total bill was ₹900. Your share was ₹375 (₹250 for the salad + ₹125 for shared fries). Bob's share was ₹525 (₹400 for the pizza + ₹125 for shared fries). Since you paid the full amount, Bob needs to pay you ₹525."
    }

  Your final output must be a valid JSON object matching the defined schema.
`,
});

const intelligentBillSplitterFlow = ai.defineFlow(
  {
    name: 'intelligentBillSplitterFlow',
    inputSchema: IntelligentBillSplitterInputSchema,
    outputSchema: IntelligentBillSplitterOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
