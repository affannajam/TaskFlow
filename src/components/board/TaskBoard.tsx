'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, arrayMove } from '@dnd-kit/sortable';
import { createPortal } from 'react-dom';
import {
  collection,
  query,
  writeBatch,
  doc,
} from 'firebase/firestore';
import { useUser, useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { Task, Column, ColumnId } from '@/types';
import TaskColumn from './TaskColumn';
import TaskCard from './TaskCard';
import { Skeleton } from '../ui/skeleton';

const defaultCols: Column[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
];

export default function TaskBoard() {
  const { user } = useUser();
  const firestore = useFirestore();
  const [columns, setColumns] = useState<Column[]>(defaultCols);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const tasksQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `users/${user.uid}/tasks`));
  }, [firestore, user]);

  const { data: tasks, isLoading: loading } = useCollection<Task>(tasksQuery);
  const [localTasks, setLocalTasks] = useState<Task[]>([]);

  useEffect(() => {
    if (tasks) {
      setLocalTasks(tasks);
    }
  }, [tasks]);


  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 10,
      },
    })
  );

  const tasksByColumn = useMemo(() => {
    const groupedTasks: { [key in ColumnId]: Task[] } = {
      'todo': [],
      'in-progress': [],
      'done': [],
    };
    (localTasks || []).forEach(task => {
        if (task.status in groupedTasks) {
            groupedTasks[task.status].push(task);
        }
    });
    for (const columnId in groupedTasks) {
        groupedTasks[columnId as ColumnId].sort((a,b) => a.order - b.order);
    }
    return groupedTasks;
  }, [localTasks]);

  const onDragStart = (event: DragStartEvent) => {
    if (event.active.data.current?.type === 'Task') {
      setActiveTask(event.active.data.current.task);
    }
  };

  const onDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
  
    const activeId = active.id;
    const overId = over.id;
  
    if (activeId === overId) return;
  
    const isActiveATask = active.data.current?.type === 'Task';
    const isOverAColumn = over.data.current?.type === 'Column';
  
    if (isActiveATask && isOverAColumn) {
      setLocalTasks((currentTasks) => {
        const activeIndex = currentTasks.findIndex((t) => t.id === activeId);
        if (activeIndex === -1) return currentTasks;
  
        const updatedTasks = [...currentTasks];
        updatedTasks[activeIndex] = {
          ...updatedTasks[activeIndex],
          status: overId as ColumnId,
        };
        return updatedTasks;
      });
    }
  
    const isOverATask = over.data.current?.type === 'Task';
  
    if (isActiveATask && isOverATask) {
       setLocalTasks((currentTasks) => {
        const activeIndex = currentTasks.findIndex((t) => t.id === activeId);
        const overIndex = currentTasks.findIndex((t) => t.id === overId);

        if (currentTasks[activeIndex].status !== currentTasks[overIndex].status) {
           currentTasks[activeIndex].status = currentTasks[overIndex].status;
           return arrayMove(currentTasks, activeIndex, overIndex);
        }
        
        return arrayMove(currentTasks, activeIndex, overIndex);
       });
    }
  };

  const onDragEnd = async (event: DragEndEvent) => {
    setActiveTask(null);
    if (!user) return;
    const { active, over } = event;
    if (!over || !tasks) return;

    const activeId = active.id as string;
    
    const activeTask = localTasks.find(t => t.id === activeId);
    if (!activeTask) return;

    const finalStatus = activeTask.status;
    const batch = writeBatch(firestore);

    const tasksInTargetColumn = localTasks.filter(t => t.status === finalStatus).sort((a, b) => a.order - b.order);

    tasksInTargetColumn.forEach((task, index) => {
        const newOrder = (index + 1) * 1000;
        if (task.order !== newOrder || task.status !== finalStatus) {
            const taskRef = doc(firestore, `users/${user.uid}/tasks`, task.id);
            batch.update(taskRef, { order: newOrder, status: finalStatus });
        }
    });

    try {
      await batch.commit();
    } catch (error) {
      console.error("Failed to update task position:", error);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full">
        {defaultCols.map(col => (
          <div key={col.id} className="flex flex-col gap-4">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
    >
      <div className="h-full w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {columns.map((col) => (
            <TaskColumn
              key={col.id}
              column={col}
              tasks={tasksByColumn[col.id]}
            />
          ))}
        </div>
      </div>

      {typeof document !== 'undefined' && createPortal(
        <DragOverlay>
          {activeTask && (
            <TaskCard task={activeTask} />
          )}
        </DragOverlay>,
        document.body
      )}
    </DndContext>
  );
}
