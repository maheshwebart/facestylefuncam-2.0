import { db, storage } from '../firebase';
import firebase from 'firebase/compat/app';

export interface BattleScore {
    userId: string;
    displayName: string;
    photoURL?: string;
    currentStreak: number;
    highScore: number; // Max streak
    totalWins: number;
    lastPlayedAt: number;
}

export type LeaderboardEntry = BattleScore;

const SCORES_COLLECTION = 'battle_scores';

// Named exports for individual usage
export const updateScore = async (userId: string, displayName: string, photoURL: string | undefined, won: boolean) => {
    return battleService.updateScore(userId, displayName, photoURL, won, 0); // Note: Original signature had 5 derived args but interface only 4 needed? Wait, let's keep original logic but verify signature.
};

export const subscribeToLeaderboard = (callback: (scores: BattleScore[]) => void) => {
    return battleService.subscribeToLeaderboard(callback);
};

export const getUserRank = async (userId: string) => {
    return battleService.getUserRank(userId);
};

export const battleService = {
    /**
     * Updates the user's battle score in Firestore.
     * Records current streak, updates high score if beaten, and increments total wins.
     */
    updateScore: async (userId: string, displayName: string, photoURL: string | undefined, won: boolean, currentStreakMock: number) => { // Refactored to not need currentStreak passed if we read it first, but original logic read it inside transaction.
        if (!userId) return;

        const docRef = db.collection(SCORES_COLLECTION).doc(userId);

        try {
            await db.runTransaction(async (transaction) => {
                const doc = await transaction.get(docRef);
                const now = Date.now();

                if (!doc.exists) {
                    const newScore: BattleScore = {
                        userId,
                        displayName: displayName || 'Anonymous Warrior',
                        photoURL: photoURL || '',
                        currentStreak: won ? 1 : 0,
                        highScore: won ? 1 : 0,
                        totalWins: won ? 1 : 0,
                        lastPlayedAt: now
                    };
                    transaction.set(docRef, newScore);
                } else {
                    const data = doc.data() as BattleScore;
                    const newStreak = won ? (data.currentStreak + 1) : 0;
                    const newHighScore = Math.max(data.highScore, newStreak);
                    const newTotalWins = won ? (data.totalWins + 1) : data.totalWins;

                    transaction.update(docRef, {
                        displayName: displayName || data.displayName, // Update name if changed
                        photoURL: photoURL || data.photoURL,
                        currentStreak: newStreak,
                        highScore: newHighScore,
                        totalWins: newTotalWins,
                        lastPlayedAt: now
                    });
                }
            });
        } catch (error) {
            console.error("Error updating battle score:", error);
        }
    },

    /**
     * Subscribes to the top 10 leaderboard by High Score.
     */
    subscribeToLeaderboard: (callback: (scores: BattleScore[]) => void) => {
        return db.collection(SCORES_COLLECTION)
            .orderBy('highScore', 'desc')
            .limit(10)
            .onSnapshot((snapshot) => {
                const scores = snapshot.docs.map(doc => doc.data() as BattleScore);
                callback(scores);
            }, (error) => {
                console.error("Error fetching leaderboard:", error);
                callback([]);
            });
    },

    /**
     * (Optional) Get user's own rank/score document directly
     */
    getUserRank: async (userId: string): Promise<BattleScore | null> => {
        try {
            const doc = await db.collection(SCORES_COLLECTION).doc(userId).get();
            if (doc.exists) {
                return doc.data() as BattleScore;
            }
            return null;
        } catch (error) {
            console.error("Error fetching user rank:", error);
            return null;
        }
    }
};
