'use client';

import { DashboardLayout } from '@/components/dashboard-layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useCollection } from '@/firebase';
import { collection, query, where, doc, updateDoc, arrayUnion, writeBatch, serverTimestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import type { Resource, Session, Booking } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Building, Users, Clock, PlusCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { CreateSessionDialog } from '@/components/create-session-dialog';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { format } from 'date-fns';

function SessionCard({ session, onBook, isBooked, canBook }: { session: Session; onBook: (session: Session) => void; isBooked: boolean; canBook: boolean; }) {
  return (
    <div className="p-3 bg-secondary/50 rounded-lg">
        <div className="flex justify-between items-center">
            <div>
                <p className="text-sm font-semibold">{session.teacherName}</p>
                <p className="text-xs text-muted-foreground">
                    {format(session.startTime.toDate(), 'h:mm a')} - {format(session.endTime.toDate(), 'h:mm a')}
                </p>
                 <p className="text-xs text-muted-foreground">
                    {format(session.startTime.toDate(), 'EEE, MMM d')}
                </p>
            </div>
            {canBook && (
                <Button size="sm" onClick={() => onBook(session)} disabled={isBooked}>
                    {isBooked ? 'Booked' : 'Book'}
                </Button>
            )}
        </div>
    </div>
  )
}

function ResourceCard({ resource, sessions, userBookings, user, onNewSession }: { resource: Resource; sessions: Session[]; userBookings: Booking[]; user: any; onNewSession: (resource: Resource) => void; }) {
  const resourceSessions = sessions.filter(s => s.resourceId === resource.id && s.isActive);
  const isTeacher = user?.role === 'teacher';

  const { toast } = useToast();
  const db = useFirestore();

  const handleBookSession = async (session: Session) => {
    if (!user || user.role !== 'student') {
        toast({ variant: 'destructive', title: 'Only students can book sessions.' });
        return;
    }
    
    try {
        const batch = writeBatch(db);

        // 1. Create a new booking document
        const bookingRef = doc(collection(db, 'bookings'));
        batch.set(bookingRef, {
            id: bookingRef.id,
            sessionId: session.id,
            resourceId: resource.id,
            studentId: user.id,
            studentName: user.name,
            bookedAt: serverTimestamp()
        });

        // 2. Atomically add the student's ID to the session's bookedBy array
        const sessionRef = doc(db, 'sessions', session.id);
        batch.update(sessionRef, {
            bookedBy: arrayUnion(user.id)
        });

        await batch.commit();
        
        toast({ title: "Success!", description: `You have booked ${resource.name}.` });
    } catch (error: any) {
        console.error("Booking failed:", error);
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `sessions/${session.id} or /bookings`,
            operation: 'update',
        }));
        toast({ variant: 'destructive', title: 'Booking Failed', description: error.message });
    }
  };


  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="tracking-tight text-xl">{resource.name}</CardTitle>
        <CardDescription>
          {resource.type === 'class' ? 'Classroom' : 'Laboratory'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow space-y-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Building className="h-4 w-4" />
          <span>
            Room {resource.roomNumber}, Floor {resource.floor}
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          <span>Capacity: {resource.capacity}</span>
        </div>
        <div className='space-y-2'>
            <div className='flex justify-between items-center'>
                <h4 className="font-semibold text-sm">Upcoming Sessions</h4>
                {isTeacher && (
                    <Button variant="ghost" size="sm" onClick={() => onNewSession(resource)}>
                        <PlusCircle className='h-4 w-4 mr-2' />
                        New
                    </Button>
                )}
            </div>
            {resourceSessions.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {resourceSessions.map(session => {
                        const isBooked = session.bookedBy?.includes(user?.id);
                        return (
                            <SessionCard 
                                key={session.id} 
                                session={session}
                                onBook={handleBookSession}
                                isBooked={isBooked}
                                canBook={!isTeacher}
                            />
                        )
                    })}
                </div>
            ) : <p className='text-xs text-muted-foreground'>No sessions scheduled.</p>}
        </div>
      </CardContent>
      <CardFooter>
          <Badge variant={resource.type === 'class' ? 'default' : 'secondary'}>{resource.type}</Badge>
      </CardFooter>
    </Card>
  );
}


export default function DashboardPage() {
  const { user, loading: isAuthLoading } = useAuth();
  const db = useFirestore();
  const [isSessionDialogOpen, setIsSessionDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

  const resourcesQuery = useMemoFirebase(
    () => (user ? collection(db, 'resources') : null),
    [db, user]
  );
  const { data: resources, isLoading: isResourcesLoading } = useCollection<Resource>(resourcesQuery);

  const sessionsQuery = useMemoFirebase(
    () => (user ? query(collection(db, 'sessions'), where('isActive', '==', true)) : null),
    [db, user]
  );
  const { data: sessions, isLoading: isSessionsLoading } = useCollection<Session>(sessionsQuery);

  const bookingsQuery = useMemoFirebase(
    () => (user ? collection(db, 'bookings') : null),
    [db, user]
  );
  const { data: bookings, isLoading: isBookingsLoading } = useCollection<Booking>(bookingsQuery);

  const userBookingsQuery = useMemoFirebase(
    () => (user ? query(collection(db, 'bookings'), where('studentId', '==', user.id)) : null),
    [db, user]
  );
  const { data: userBookings, isLoading: isUserBookingsLoading } = useCollection<Booking>(userBookingsQuery);

  const isLoading = isAuthLoading || isResourcesLoading || isSessionsLoading || isBookingsLoading || isUserBookingsLoading;

  const handleNewSessionClick = (resource: Resource) => {
    setSelectedResource(resource);
    setIsSessionDialogOpen(true);
  };
  
  const upcomingBookings = useMemoFirebase(() => {
    if (!userBookings || !sessions) return [];
    return userBookings.map(booking => {
      const session = sessions.find(s => s.id === booking.sessionId);
      const resource = resources?.find(r => r.id === booking.resourceId);
      if (session && resource && session.startTime.toDate() > new Date()) {
        return { ...booking, session, resource };
      }
      return null;
    }).filter(Boolean);
  }, [userBookings, sessions, resources]);

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground">
                Welcome to InfraNexus. Here&apos;s an overview of campus resources.
                </p>
            </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Your Upcoming Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-1/2" /> :
             upcomingBookings.length > 0 ? (
                <ul className="space-y-2">
                    {upcomingBookings.map(booking => (
                        <li key={booking.id} className="text-sm p-2 bg-secondary/50 rounded-md">
                            <span className="font-semibold">{booking.resource.name}</span> on {' '}
                            {format(booking.session.startTime.toDate(), 'EEE, MMM d, yyyy')} from {' '}
                            {format(booking.session.startTime.toDate(), 'h:mm a')} to {format(booking.session.endTime.toDate(), 'h:mm a')}
                        </li>
                    ))}
                </ul>
             ) : (
                <p className="text-muted-foreground">You have no upcoming bookings.</p>
             )
            }
          </CardContent>
        </Card>

        <div className="pt-4">
            <h2 className="text-2xl font-bold tracking-tight mb-4">Available Resources</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {isLoading && Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex flex-col space-y-3">
                <Skeleton className="h-[200px] w-full rounded-xl" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
                </div>
            ))}
            {!isLoading && resources && sessions && bookings && user ? (
                resources.map((resource) => (
                    <ResourceCard key={resource.id} resource={resource} sessions={sessions} userBookings={bookings} user={user} onNewSession={handleNewSessionClick} />
                ))
            ) : !isLoading ? (
                <p className="text-muted-foreground col-span-full">
                No resources available at the moment.
                </p>
            ): null}
            </div>
        </div>
      </div>
      {selectedResource && user?.role === 'teacher' && (
        <CreateSessionDialog
            isOpen={isSessionDialogOpen}
            onOpenChange={setIsSessionDialogOpen}
            resource={selectedResource}
        />
      )}
    </DashboardLayout>
  );
}
