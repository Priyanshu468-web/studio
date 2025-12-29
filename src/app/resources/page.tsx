'use client';

import { DashboardLayout } from '@/components/dashboard-layout';
import { Button } from '@/components/ui/button';
import { PlusCircle, Building, Users } from 'lucide-react';
import { CreateResourceDialog } from '@/components/create-resource-dialog';
import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useCollection } from '@/firebase';
import { collection } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import type { Resource } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

function ResourceCard({ resource }: { resource: Resource }) {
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
        <CardFooter>
            <Badge variant={resource.type === 'class' ? 'default' : 'secondary'}>{resource.type}</Badge>
        </CardFooter>
      </Card>
    );
  }

export default function ResourcesPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { user, loading: isAuthLoading } = useAuth();
  const db = useFirestore();

  const resourcesQuery = useMemoFirebase(
    () => (user ? collection(db, 'resources') : null),
    [db, user]
  );
  const { data: resources, isLoading: isResourcesLoading } = useCollection<Resource>(resourcesQuery);

  const isTeacher = user?.role === 'teacher';
  const isLoading = isAuthLoading || isResourcesLoading;

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Resources</h1>
            <p className="text-muted-foreground">
              Browse and book available classrooms and labs.
            </p>
          </div>
          {isTeacher && (
            <Button onClick={() => setIsDialogOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" /> Create Resource
            </Button>
          )}
        </div>

        <div className="grid gap-6 pt-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
                <ResourceCard key={resource.id} resource={resource} />
              ))
          ) : !isLoading ? (
            <p className="text-muted-foreground col-span-full">
              No resources available at the moment.
            </p>
          ): null}
        </div>
      </div>
      {isTeacher && (
        <CreateResourceDialog
          isOpen={isDialogOpen}
          onOpenChange={setIsDialogOpen}
        />
      )}
    </DashboardLayout>
  );
}
