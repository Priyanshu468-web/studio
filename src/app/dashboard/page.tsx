'use client';

import { DashboardLayout } from '@/components/dashboard-layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useCollection } from '@/firebase';
import { collection } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import type { Resource } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Building, Users, PlusCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { CreateBookingDialog } from '@/components/create-booking-dialog';

function ResourceCard({ resource, onBook }: { resource: Resource; onBook: (resource: Resource) => void; }) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="tracking-tight text-xl">{resource.name}</CardTitle>
        <CardDescription>
          {resource.type === 'class' ? 'Classroom' : 'Laboratory'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Building className="h-4 w-4" />
          <span>
            Room {resource.roomNumber}, Floor {resource.floor}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          <span>Capacity: {resource.capacity}</span>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
          <Badge variant={resource.type === 'class' ? 'default' : 'secondary'}>{resource.type}</Badge>
          <Button size="sm" onClick={() => onBook(resource)}>Book Now</Button>
      </CardFooter>
    </Card>
  );
}


export default function DashboardPage() {
  const { user, loading: isAuthLoading } = useAuth();
  const db = useFirestore();
  const [isBookDialogOpen, setIsBookDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

  const resourcesQuery = useMemoFirebase(
    () => (user ? collection(db, 'resources') : null),
    [db, user]
  );
  const { data: resources, isLoading: isResourcesLoading } = useCollection<Resource>(resourcesQuery);

  const isLoading = isAuthLoading || isResourcesLoading;

  const handleBookClick = (resource: Resource) => {
    setSelectedResource(resource);
    setIsBookDialogOpen(true);
  };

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
            <p className="text-muted-foreground">You have no upcoming bookings.</p>
          </CardContent>
        </Card>

        <div className="pt-4">
            <h2 className="text-2xl font-bold tracking-tight mb-4">Available Resources</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {isLoading && Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex flex-col space-y-3">
                <Skeleton className="h-[125px] w-full rounded-xl" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
                </div>
            ))}
            {!isLoading && resources && resources.length > 0 ? (
                resources.map((resource) => (
                    <ResourceCard key={resource.id} resource={resource} onBook={handleBookClick} />
                ))
            ) : !isLoading ? (
                <p className="text-muted-foreground col-span-full">
                No resources available at the moment.
                </p>
            ): null}
            </div>
        </div>
      </div>
      {selectedResource && (
        <CreateBookingDialog
            isOpen={isBookDialogOpen}
            onOpenChange={setIsBookDialogOpen}
            resource={selectedResource}
        />
      )}
    </DashboardLayout>
  );
}
