import AsyncStorage from '@react-native-async-storage/async-storage';
import { Flashcard } from './types';

const STORAGE_KEY = '@sabledeck/flashcards-v1';

export const starterCards: Flashcard[] = [
  {
    id: 'starter-1',
    topic: 'Programming',
    question: 'What is an algorithm?',
    options: [
      'A finite sequence of steps used to solve a problem',
      'A computer screen',
      'A type of programming language',
      'A storage device',
    ],
    correctOption: 0,
    answer: 'An algorithm is a finite sequence of clear steps used to solve a problem or complete a task.',
  },
  {
    id: 'starter-2',
    topic: 'Web Development',
    question: 'What does HTML stand for?',
    options: [
      'HighText Machine Language',
      'HyperText Markup Language',
      'HyperTransfer Main Link',
      'Home Tool Markup Language',
    ],
    correctOption: 1,
    answer: 'HTML stands for HyperText Markup Language. It is used to structure content on the web.',
  },
  {
    id: 'starter-3',
    topic: 'Programming',
    question: 'What is a variable in programming?',
    options: [
      'A fixed image',
      'A type of computer',
      'A named place to store a value',
      'A network connection',
    ],
    correctOption: 2,
    answer: 'A variable is a named place to store a value that a program can use or change.',
  },
  {
    id: 'starter-4',
    topic: 'Science',
    question: 'Which planet is known as the Red Planet?',
    options: ['Venus', 'Jupiter', 'Mercury', 'Mars'],
    correctOption: 3,
    answer: 'Mars is called the Red Planet because iron minerals in its soil give it a reddish appearance.',
  },
  {
    id: 'starter-5',
    topic: 'Geography',
    question: 'What is the largest ocean on Earth?',
    options: ['Atlantic Ocean', 'Pacific Ocean', 'Indian Ocean', 'Arctic Ocean'],
    correctOption: 1,
    answer: 'The Pacific Ocean is the largest and deepest ocean on Earth.',
  },
];

export async function loadCards(): Promise<Flashcard[]> {
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
  if (saved === null) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(starterCards));
    return starterCards;
  }

  try {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is Flashcard =>
          item &&
          typeof item.id === 'string' &&
          typeof item.question === 'string' &&
          typeof item.answer === 'string',
      ).map((item) => {
        // Upgrade the original built-in cards so existing installs get the new quiz format too.
        const upgradedStarter = starterCards.find((starter) => starter.id === item.id);
        const rawOptions = Array.isArray(item.options) ? item.options : upgradedStarter?.options;
        const rawCorrectOption = typeof item.correctOption === 'number' ? item.correctOption : upgradedStarter?.correctOption;
        return {
          ...item,
          topic: typeof item.topic === 'string' && item.topic.trim() ? item.topic : (upgradedStarter?.topic ?? 'General'),
          options: rawOptions && rawOptions.length === 4 && rawOptions.every((choice: unknown) => typeof choice === 'string')
            ? rawOptions
            : undefined,
          correctOption: typeof rawCorrectOption === 'number' && Number.isInteger(rawCorrectOption) && rawCorrectOption >= 0 && rawCorrectOption <= 3
            ? rawCorrectOption
            : undefined,
        };
      });
    }
  } catch {
    // A damaged local value is ignored and replaced with an empty deck.
  }

  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(starterCards));
  return starterCards;
}

export async function saveCards(cards: Flashcard[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}
