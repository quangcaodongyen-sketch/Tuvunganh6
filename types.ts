
export type QuestionType = 'MEANING' | 'MISSING_LETTER' | 'RIDDLE' | 'VOCAB_CHOICE' | 'VISUAL';

export interface Question {
  id: number;
  type: QuestionType;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  unit: string;
  emoji?: string; // Dùng cho dạng câu hỏi hình ảnh bằng Emoji
}

export type QuizState = 'REG' | 'PHOTO' | 'QUIZ' | 'CERT';
