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
    .describe('A detailed description of the bill, including items and costs.'),
  participants: z.array(z.string()).describe('A list of names of the people splitting the bill.'),
});
export type IntelligentBillSplitterInput = z.infer<typeof IntelligentBillSplitterInputSchema>;

const IntelligentBillSplitterOutputSchema = z.object({
  owedAmounts: z.record(z.string(), z.number()).describe('A mapping of each person to the amount they owe or are owed, can be negative.'),
  summary: z.string().describe('A summary of how the bill was split and why.'),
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
  prompt: `You are a highly skilled financial assistant who specializes in splitting bills fairly among friends.

Given the following bill description:
{{{billDescription}}}

And the following participants:
{{#each participants}}- {{this}}\n{{/each}}

Determine how much each person owes or is owed. The output should be a JSON object where the keys are the names of the participants, and the values are the amount they owe (positive number) or are owed (negative number).

Also provide a brief summary of how the bill was split and why.

Ensure that the amounts are in Indian Rupees (₹). Please round each number to two decimal places. Note that the amounts can be negative if someone is owed money.

Example Output:
{
  "owedAmounts": {
    "Alice": 15.50,
    "Bob": -15.50
  },
  "summary": "Alice owes Bob ₹15.50 because the total bill was ₹31 and they agreed to split it evenly."
}

Your output should be in JSON format:
{
  "owedAmounts": {
      "<participant_name>": <amount_owed_or_owed>,
      "<participant_name>": <amount_owed_or_owed>,
       ...
    },
    "summary": "<summary_of_bill_split>"
}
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
