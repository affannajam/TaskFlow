'use client';

import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { GripVertical, MoreHorizontal, Trash, Edit, CheckCircle2 } from 'lucide-react';
import TaskDialog from './TaskDialog';
import { doc } from 'firebase/firestore';
import { useFirestore, updateDocumentNonBlocking, deleteDocumentNonBlocking, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '../ui/checkbox';
import { cn } from '@/lib/utils';

interface TaskCardProps {
  task: Task;
}

export default function TaskCard({ task }: TaskCardProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();

  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: 'Task',
      task,
    },
  });

  const style = {
    transition,
    transform: CSS.Transform.toString(transform),
  };

  const handleDelete = async () => {
    if (!user) return;
    deleteDocumentNonBlocking(doc(firestore, `users/${user.uid}/tasks`, task.id));
    toast({
      title: 'Task Deleted',
      description: 'The task has been successfully deleted.',
    });
  };

  const handleToggleComplete = async (checked: boolean) => {
    if (!user) return;
    const newStatus = checked ? 'done' : 'todo';
    updateDocumentNonBlocking(doc(firestore, `users/${user.uid}/tasks`, task.id), { status: newStatus });
    toast({
      title: `Task marked as ${newStatus === 'done' ? 'complete' : 'to-do'}.`,
    });
  };


  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="h-24 w-full rounded-lg bg-primary/10 border-2 border-primary"
      />
    );
  }

  return (
    <>
      <Card
        ref={setNodeRef}
        style={style}
        className={cn(
          'touch-none relative bg-black/10 backdrop-blur-sm border border-white/10',
           task.status === 'done' && 'bg-black/20 backdrop-blur-sm'
        )}
      >
        <div 
          {...attributes}
          {...listeners}
          className="absolute left-2 top-1/2 -translate-y-1/2 p-2 text-muted-foreground cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="h-5 w-5" />
        </div>
        <CardHeader className="pl-10 pr-4 pt-4 pb-2">
            <div className="flex items-start justify-between">
                <CardTitle className={cn("text-base font-medium leading-tight", task.status === 'done' && 'line-through text-muted-foreground')}>
                    {task.title}
                </CardTitle>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0">
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        disabled={task.status === 'done'}
                        onClick={() => handleToggleComplete(true)}
                    >
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Mark as done
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        className="text-red-500 focus:text-red-500"
                        onClick={() => setIsDeleteDialogOpen(true)}
                    >
                        <Trash className="mr-2 h-4 w-4" />
                        Delete
                    </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </CardHeader>
        <CardContent className="pl-10 pr-4 pb-4">
          {task.description && (
            <p className={cn("text-sm text-muted-foreground", task.status === 'done' && 'line-through')}>
              {task.description}
            </p>
          )}
           <div className="flex items-center space-x-2 mt-4">
              <Checkbox
                id={`complete-${task.id}`}
                checked={task.status === 'done'}
                onCheckedChange={handleToggleComplete}
              />
              <label
                htmlFor={`complete-${task.id}`}
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Mark as complete
              </label>
            </div>
        </CardContent>
      </Card>
      <TaskDialog
        isOpen={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        task={task}
        status={task.status}
      />
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this task.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={handleDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
