
export interface Flashcard {
  id: string;
  front: string;
  back: string;
}

export interface StudyNote {
  title: string;
  sections: {
    heading: string;
    content: string;
  }[];
}

export interface Question {
  id: string;
  type: 'mcq' | 'short' | 'long';
  question: string;
  options?: string[];
  answer: string;
  marks: number;
}

export interface QuestionPaper {
  title: string;
  duration: string;
  totalMarks: number;
  sections: {
    name: string;
    questions: Question[];
  }[];
}

export interface ProgressData {
  date: string;
  flashcardsLearned: number;
  questionsSolved: number;
  studyTimeMinutes: number;
}

export type AppMode = 'generate' | 'flashcards' | 'notes' | 'questions' | 'homework' | 'progress';

export interface UploadedFile {
  name: string;
  type: string;
  data: string; // base64
}
