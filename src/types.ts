export interface Participant {
  uid: string;
  displayName: string;
  photoURL: string;
  betAmount: number;
  score: number;
  isBot: boolean;
  finalStatus: "PENDING" | "WINNER" | "LOSER";
  payout: number;
}

export interface GameState {
  roundId: string;
  phase: "BETTING" | "PLAYING" | "ENDED";
  timeLeft: number;
  prizePool: number;
  participants: Participant[];
  winners: string[];
  losers: string[];
}

export interface UserDb {
  uid: string;
  displayName: string;
  photoURL: string;
  email: string;
  walletBalance: number;
  betsWon: number;
  betsLost: number;
  totalWinnings: number;
}
