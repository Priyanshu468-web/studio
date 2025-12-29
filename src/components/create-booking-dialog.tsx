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
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useFirestore } from '@/firebase';
import { useAuth } from '@/hooks/use-auth';
import { writeBatch, doc, collection, serverTimestamp } from 'firebase/firestore';
import type { Resource } from '@/lib/types';
import { errorEmitter } from '@/firebase';
import { FirestorePermissionError } from '@/firebase/errors';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const bookingSchema = z.object({
    day: z.string().min(1, 'Day is required.'),
    month: z.string().min(1, 'Month is required.'),
    year: z.string().min(1, 'Year is required.'),
    startHour: z.string().min(1, 'Hour is required'),
    startMinute: z.string().min(1, 'Minute is required'),
    startMeridiem: z.string().min(1, 'AM/PM is required'),
    endHour: z.string().min(1, 'Hour is required'),
    endMinute: z.string().min(1, 'Minute is required'),
    endMeridiem: z.string().min(1, 'AM/PM is required'),
  }).refine(data => {
      const { startHour, startMinute, startMeridiem, endHour, endMinute, endMeridiem } = data;
      const get24Hour = (hourStr: string, meridiem: string) => {
        let hour = parseInt(hourStr, 10);
        if (meridiem === 'PM' && hour < 12) hour += 12;
        if (meridiem === 'AM' && hour === 12) hour = 0;
        return hour;
      };
      const startTime = get24Hour(startHour, startMeridiem) * 60 + parseInt(startMinute, 10);
      const endTime = get24Hour(endHour, endMeridiem) * 60 + parseInt(endMinute, 10);
      return endTime > startTime;
  }, {
      message: "End time must be after start time.",
      path: ["endHour"],
  });

interface CreateBookingDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  resource: Resource;
}

const hours = Array.from({ length: 12 }, (_, i) => String(i + 1));
const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const meridiems = ['AM', 'PM'];
const days = Array.from({ length: 31 }, (_, i) => String(i + 1));
const months = [
  { value: '0', label: 'Jan' }, { value: '1', label: 'Feb' }, { value: '2', label: 'Mar' },
  { value: '3', label: 'Apr' }, { value: '4', label: 'May' }, { value: '5', label: 'Jun' },
  { value: '6', label: 'Jul' }, { value: '7', label: 'Aug' }, { value: '8', label: 'Sep' },
  { value: '9', label: 'Oct' }, { value: '10', label: 'Nov' }, { value: '11', label: 'Dec' },
];
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => String(currentYear + i));


export function CreateBookingDialog({ isOpen, onOpenChange, resource }: CreateBookingDialogProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useAuth();

  const form = useForm<z.infer<typeof bookingSchema>>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
        day: '',
        month: '',
        year: '',
        startHour: '',
        startMinute: '',
        startMeridiem: '',
        endHour: '',
        endMinute: '',
        endMeridiem: '',
      },
  });

  // Reset form when dialog is closed
  useEffect(() => {
    if (!isOpen) {
      form.reset();
    }
  }, [isOpen, form]);
  
  const parseTime = (year: number, month: number, day: number, hourStr: string, minuteStr: string, meridiem: string) => {
    let hours = parseInt(hourStr, 10);
    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0; // Midnight case
    return new Date(year, month, day, hours, parseInt(minuteStr, 10));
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
      const year = parseInt(values.year, 10);
      const month = parseInt(values.month, 10);
      const day = parseInt(values.day, 10);

      const startTime = parseTime(year, month, day, values.startHour, values.startMinute, values.startMeridiem);
      const endTime = parseTime(year, month, day, values.endHour, values.endMinute, values.endMeridiem);
      
      const batch = writeBatch(db);

      // 1. Create the session
      const sessionRef = doc(collection(db, 'sessions'));
      const sessionData = {
          id: sessionRef.id,
          resourceId: resource.id,
          teacherId: user.id, // Assuming the booker is the teacher for the session
          teacherName: user.name,
          startTime: startTime,
          endTime: endTime,
          isActive: true
      };
      batch.set(sessionRef, sessionData);

      // 2. Create the booking
      const bookingRef = doc(collection(db, 'bookings'));
      const bookingData = {
          id: bookingRef.id,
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Book: {resource.name}</DialogTitle>
          <DialogDescription>
            Select a date and time to book this resource.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <div className="space-y-2">
                <FormLabel>Date</FormLabel>
                <div className="grid grid-cols-3 gap-2">
                    <FormField control={form.control} name="day" render={({field}) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Day" /></SelectTrigger></FormControl><SelectContent>{days.map(d=><SelectItem key={`d-${d}`} value={d}>{d}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="month" render={({field}) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Month" /></SelectTrigger></FormControl><SelectContent>{months.map(m=><SelectItem key={`m-${m.value}`} value={m.value}>{m.label}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="year" render={({field}) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Year" /></SelectTrigger></FormControl><SelectContent>{years.map(y=><SelectItem key={`y-${y}`} value={y}>{y}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                </div>
            </div>

            <div className="space-y-2">
                <FormLabel>Start Time</FormLabel>
                <div className="grid grid-cols-3 gap-2">
                    <FormField control={form.control} name="startHour" render={({field}) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Hour" /></SelectTrigger></FormControl><SelectContent>{hours.map(h=><SelectItem key={`sh-${h}`} value={h}>{h}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="startMinute" render={({field}) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Min" /></SelectTrigger></FormControl><SelectContent>{minutes.map(m=><SelectItem key={`sm-${m}`} value={m}>{m}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="startMeridiem" render={({field}) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="AM/PM" /></SelectTrigger></FormControl><SelectContent>{meridiems.map(m=><SelectItem key={`smer-${m}`} value={m}>{m}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                </div>
            </div>
            <div className="space-y-2">
                <FormLabel>End Time</FormLabel>
                <div className="grid grid-cols-3 gap-2">
                    <FormField control={form.control} name="endHour" render={({field}) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Hour" /></SelectTrigger></FormControl><SelectContent>{hours.map(h=><SelectItem key={`eh-${h}`} value={h}>{h}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="endMinute" render={({field}) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Min" /></SelectTrigger></FormControl><SelectContent>{minutes.map(m=><SelectItem key={`em-${m}`} value={m}>{m}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="endMeridiem" render={({field}) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="AM/PM" /></SelectTrigger></FormControl><SelectContent>{meridiems.map(m=><SelectItem key={`emer-${m}`} value={m}>{m}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                </div>
                {form.formState.errors.endHour && <p className="text-sm font-medium text-destructive">{form.formState.errors.endHour.message}</p>}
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
