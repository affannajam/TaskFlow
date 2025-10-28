import type { Timestamp } from 'firebase/firestore';

export type ColumnId = 'todo' | 'in-progress' | 'done';

export interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;
  status: ColumnId;
  order: number;
  createdAt: Timestamp;
}

export interface Column {
    id: ColumnId;
    title: string;
}
