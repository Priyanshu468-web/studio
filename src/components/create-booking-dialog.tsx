'use client';

import { useEffect, useState } from 'react';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useFirestore } from '@/firebase';
import { useAuth } from '@/hooks/use-auth';
import { addDoc, collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import type { Resource } from '@/lib/types';
import { errorEmitter } from '@/firebase';
import { FirestorePermissionError } from '@/firebase/errors';

const bookingSchema = z.object({
  date: z.date({
    required_error: 'A date is required.',
  }),
  startTime: z.string().regex(/^(0[1-9]|1[0-2]):[0-5][0-9] (AM|PM)$/, 'Invalid time format. Use HH:MM AM/PM'),
  endTime: z.string().regex(/^(0[1-9]|1[0-2]):[0-5][0-9] (AM|PM)$/, 'Invalid time format. Use HH:MM AM/PM'),
});

interface CreateBookingDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  resource: Resource;
}

export function CreateBookingDialog({ isOpen, onOpenChange, resource }: CreateBookingDialogProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useAuth();

  const form = useForm<z.infer<typeof bookingSchema>>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      date: undefined,
      startTime: '',
      endTime: '',
    },
  });

  // Reset form when dialog is closed
  useEffect(() => {
    if (!isOpen) {
      form.reset();
    }
  }, [isOpen, form]);
  
  const parseTime = (date: Date, timeStr: string) => {
    const [time, modifier] = timeStr.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    const newDate = new Date(date);
    newDate.setHours(hours, minutes, 0, 0);
    return newDate;
  };

  async function onSubmit(values: z.infer<typeof bookingSchema>) {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'You must be logged in to book a resource.',
      });
      return;
    }

    setLoading(true);
    try {
      const startTime = parseTime(values.date, values.startTime);
      const endTime = parseTime(values.date, values.endTime);

      if (startTime >= endTime) {
        form.setError('endTime', { message: 'End time must be after start time.' });
        setLoading(false);
        return;
      }
      
      const batch = writeBatch(db);

      // 1. Create the session
      const sessionRef = doc(collection(db, 'sessions'));
      const sessionData = {
          resourceId: resource.id,
          teacherId: user.id, // Assuming the booker is the teacher for the session
          teacherName: user.name,
          startTime: startTime.getTime(),
          endTime: endTime.getTime(),
          isActive: true
      };
      batch.set(sessionRef, sessionData);

      // 2. Create the booking
      const bookingRef = doc(collection(db, 'bookings'));
      const bookingData = {
          sessionId: sessionRef.id,
          resourceId: resource.id,
          studentId: user.id, // User who books is the student
          studentName: user.name,
          bookedAt: serverTimestamp()
      };
      batch.set(bookingRef, bookingData);

      await batch.commit();

      toast({
        title: 'Success!',
        description: `Your booking for ${resource.name} has been confirmed.`,
      });
      form.reset();
      onOpenChange(false);
    } catch (error: any) {
        console.error("Error creating booking: ", error);
        errorEmitter.emit(
          'permission-error',
          new FirestorePermissionError({
            path: 'bookings or sessions',
            operation: 'create',
            requestResourceData: values,
          })
        );
        toast({
          variant: 'destructive',
          title: 'Uh oh! Something went wrong.',
          description: error.message || 'Could not create the booking.',
        });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Book: {resource.name}</DialogTitle>
          <DialogDescription>
            Select a date and time to book this resource.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={'outline'}
                          className={cn(
                            'w-full pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground'
                          )}
                        >
                          {field.value ? (
                            format(field.value, 'PPP')
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0,0,0,0))
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="startTime"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Start Time</FormLabel>
                    <FormControl>
                        <Input placeholder="e.g. 10:00 AM" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="endTime"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>End Time</FormLabel>
                    <FormControl>
                        <Input placeholder="e.g. 11:00 AM" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>

            <DialogFooter>
              <Button type="submit" disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : 'Confirm Booking'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
