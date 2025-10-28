'use server';

import { getBudgetRecommendations, BudgetRecommendationInput } from "@/ai/flows/budget-recommendation-engine";
import { intelligentBillSplitter, IntelligentBillSplitterInput } from "@/ai/flows/intelligent-bill-splitter";
import { collectionGroup, getDocs, writeBatch, type Firestore } from "firebase/firestore";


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

export async function resetAllDataAction(db: Firestore, userId: string) {
    try {
        const batch = writeBatch(db);

        // Queries for all subcollections
        const expensesQuery = collectionGroup(db, 'expenses');
        const iousQuery = collectionGroup(db, 'ious');
        
        // Helper to delete docs in a collection owned by the user
        const deleteCollection = async (query: any, collectionName: string) => {
            const snapshot = await getDocs(query);
            snapshot.docs.forEach((doc) => {
                if (doc.ref.path.startsWith(`users/${userId}/`)) {
                     batch.delete(doc.ref);
                }
            });
        };

        // Delete all data in subcollections
        await deleteCollection(expensesQuery, 'expenses');
        await deleteCollection(iousQuery, 'ious');

        // Reset the user's balance
        const userDocRef = db.collection('users').doc(userId);
        batch.update(userDocRef, { balance: 0 });

        await batch.commit();

        return { success: true };
    } catch (error) {
        console.error("Failed to reset data:", error);
        return { success: false, error: "Failed to reset data." };
    }
}

    