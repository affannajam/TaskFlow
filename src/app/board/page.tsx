'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import TaskBoard from '@/components/board/TaskBoard';
import Header from '@/components/layout/Header';
import LoadingSpinner from '@/components/layout/LoadingSpinner';

export default function BoardPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.replace('/login');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-transparent">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full flex-col bg-transparent">
      <Header />
      <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
        <TaskBoard />
      </main>
    </div>
  );
}
