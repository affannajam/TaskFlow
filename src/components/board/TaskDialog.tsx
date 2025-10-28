'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useUser, useFirestore, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import {
  collection,
  doc,
  serverTimestamp,
  query,
  getDocs,
  limit,
  orderBy,
} from 'firebase/firestore';
import { Task, ColumnId } from '@/types';
import { useEffect } from 'react';

const formSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
});

interface TaskDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  task?: Task;
  status: ColumnId;
}

export default function TaskDialog({
  isOpen,
  onOpenChange,
  task,
  status,
}: TaskDialogProps) {
  const { user } = useUser();
  const { toast } = useToast();
  const firestore = useFirestore();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
    },
  });

  useEffect(() => {
    if (task) {
      form.reset({
        title: task.title,
        description: task.description || '',
      });
    } else {
      form.reset({
        title: '',
        description: '',
      });
    }
  }, [task, form, isOpen]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!user) {
      toast({
        title: 'Error',
        description: 'You must be logged in to perform this action.',
        variant: 'destructive',
      });
      return;
    }

    try {
      if (task) {
        // Update existing task
        const taskRef = doc(firestore, `users/${user.uid}/tasks`, task.id);
        updateDocumentNonBlocking(taskRef, values);
        toast({
          title: 'Task Updated',
          description: 'Your task has been successfully updated.',
        });
      } else {
        // Create new task
        const tasksCollection = collection(firestore, `users/${user.uid}/tasks`);
        const q = query(
          tasksCollection,
          orderBy('order', 'desc'),
          limit(1)
        );
        const querySnapshot = await getDocs(q);
        const lastTask = querySnapshot.docs[0]?.data();
        const newOrder = (lastTask?.order || 0) + 1000;

        addDocumentNonBlocking(tasksCollection, {
          ...values,
          userId: user.uid,
          status: status,
          order: newOrder,
          createdAt: serverTimestamp(),
        });
        toast({
          title: 'Task Created',
          description: 'Your new task has been successfully added.',
        });
      }
      onOpenChange(false);
    } catch (error) {
      toast({
        title: 'An Error Occurred',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{task ? 'Edit Task' : 'Create Task'}</DialogTitle>
          <DialogDescription>
            {task ? 'Make changes to your task.' : 'Add a new task to your board.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Design the landing page" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add more details about the task..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {task ? 'Save Changes' : 'Create Task'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
