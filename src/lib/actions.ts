'use server';

import { getBudgetRecommendations, BudgetRecommendationInput } from "@/ai/flows/budget-recommendation-engine";
import { intelligentBillSplitter, IntelligentBillSplitterInput } from "@/ai/flows/intelligent-bill-splitter";

export async function getRecommendationsAction(input: BudgetRecommendationInput) {
    try {
        const result = await getBudgetRecommendations(input);
        return { success: true, data: result };
    } catch (error) {
        console.error(error);
        return { success: false, error: "Failed to get recommendations." };
    }
}

export async function splitBillAction(input: IntelligentBillSplitterInput) {
    try {
        const result = await intelligentBillSplitter(input);
        return { success: true, data: result };
    } catch (error) {
        console.error(error);
        return { success: false, error: "Failed to split the bill." };
    }
}
