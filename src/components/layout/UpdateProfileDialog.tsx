'use client';

import { useState, useRef, ChangeEvent, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useUser, useAuth, useStorage } from '@/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { updateProfile } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload } from 'lucide-react';

interface UpdateProfileDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export default function UpdateProfileDialog({ isOpen, onOpenChange }: UpdateProfileDialogProps) {
  const { user } = useUser();
  const auth = useAuth();
  const storage = useStorage();
  const { toast } = useToast();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
    if (user?.photoURL) {
      setPreviewUrl(user.photoURL);
    } else {
      setPreviewUrl(null);
    }
  }, [user]);


  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !user || !auth.currentUser) return;

    setIsLoading(true);
    const toastId = toast({
      title: 'Uploading...',
      description: 'Your new profile picture is being uploaded.',
    }).id;

    try {
      const storageRef = ref(storage, `avatars/${user.uid}/${selectedFile.name}`);
      const snapshot = await uploadBytes(storageRef, selectedFile);
      const photoURL = await getDownloadURL(snapshot.ref);
      await updateProfile(auth.currentUser, { photoURL });

      toast({
        id: toastId,
        title: 'Profile Updated',
        description: 'Your profile picture has been successfully updated.',
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        id: toastId,
        title: 'Upload Failed',
        description: 'Something went wrong while uploading your image. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getInitials = (email?: string | null) => {
    if (!email) return 'U';
    return email.substring(0, 2).toUpperCase();
  };
  
  const handleOpenChange = (open: boolean) => {
    if (!open) {
        setSelectedFile(null);
        setPreviewUrl(user?.photoURL || null);
    }
    onOpenChange(open);
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Update Profile</DialogTitle>
          <DialogDescription>
            Change your profile picture. Click on the image to select a new one.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="flex flex-col items-center gap-4">
            <Avatar
              className="h-32 w-32 cursor-pointer"
              onClick={() => !isLoading && fileInputRef.current?.click()}
            >
              <AvatarImage src={previewUrl || undefined} alt="Profile preview" />
              <AvatarFallback className="bg-primary text-primary-foreground text-4xl">
                {getInitials(user?.email)}
              </AvatarFallback>
            </Avatar>
            <Input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/png, image/jpeg, image/gif"
              disabled={isLoading}
            />
            <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
            >
                <Upload className="mr-2 h-4 w-4" />
                Choose Image
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleUpload} disabled={!selectedFile || isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
