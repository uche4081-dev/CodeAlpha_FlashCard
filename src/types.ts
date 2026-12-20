export type Flashcard = {
  id: string;
  question: string;
  answer: string;
  topic?: string;
  options?: string[];
  correctOption?: number;
};

export type Screen = 'study' | 'manage' | 'editor';
