'use client';

import { useMemo, useState } from 'react';
import { SortableContext } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { Task, Column } from '@/types';
import { PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import TaskCard from './TaskCard';
import TaskDialog from './TaskDialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface TaskColumnProps {
  column: Column;
  tasks: Task[];
}

export default function TaskColumn({ column, tasks }: TaskColumnProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const tasksIds = useMemo(() => tasks.map((task) => task.id), [tasks]);

  const { setNodeRef } = useDroppable({
    id: column.id,
    data: {
      type: 'Column',
      column,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className="flex h-full flex-col rounded-lg bg-white/10 backdrop-blur-lg border border-white/20 shadow-sm"
    >
      <div className="flex items-center justify-between p-4 border-b border-white/20">
        <div className="flex items-center gap-2">
            <h3 className="font-semibold text-lg text-foreground">{column.title}</h3>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                {tasks.length}
            </span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setIsDialogOpen(true)}
        >
          <PlusCircle className="h-5 w-5 text-muted-foreground" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="flex flex-grow flex-col gap-4 p-4">
            <SortableContext items={tasksIds}>
            {tasks.length > 0 ? (
                tasks.map((task) => <TaskCard key={task.id} task={task} />)
            ) : (
                <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border text-center p-8 h-40">
                    <p className="text-muted-foreground">Drag tasks here or</p>
                    <Button variant="link" className="p-0 h-auto" onClick={() => setIsDialogOpen(true)}>
                        create a new one
                    </Button>
                </div>
            )}
            </SortableContext>
        </div>
      </ScrollArea>
      <TaskDialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        status={column.id}
      />
    </div>
  );
}
