'use client';

import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useCollection, useFirestore } from "@/firebase";
import { collection, query, where } from "firebase/firestore";
import type { User } from "@/lib/types";
import { useMemoFirebase } from "@/firebase/provider";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";

function getInitials(name: string) {
  const names = name.split(' ');
  if (names.length > 1) {
    return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};


export default function AdminPage() {
  const db = useFirestore();
  const { user, loading: isAuthLoading } = useAuth();

  const teachersQuery = useMemoFirebase(
    () => (user ? query(collection(db, 'users'), where('role', '==', 'teacher')) : null),
    [db, user]
  );
  const { data: teachers, isLoading: isTeachersLoading } = useCollection<User>(teachersQuery);

  const isLoading = isAuthLoading || isTeachersLoading;

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">Admin Panel</h1>
        <p className="text-muted-foreground">
          View all registered teachers in the system.
        </p>
        <Card>
            <CardHeader>
                <CardTitle>Teacher Directory</CardTitle>
                <CardDescription>A list of all teachers registered on the platform.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Department</TableHead>
                            <TableHead>Faculty ID</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading && Array.from({length: 3}).map((_, i) => (
                            <TableRow key={i}>
                                <TableCell><Skeleton className="h-8 w-48" /></TableCell>
                                <TableCell><Skeleton className="h-8 w-48" /></TableCell>
                                <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                                <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                            </TableRow>
                        ))}
                        {!isLoading && teachers && teachers.length > 0 && teachers.map((teacher) => (
                            <TableRow key={teacher.id}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <Avatar>
                                            <AvatarImage src={`https://avatar.vercel.sh/${teacher.email}.png`} alt={teacher.name} />
                                            <AvatarFallback>{getInitials(teacher.name)}</AvatarFallback>
                                        </Avatar>
                                        <span className="font-medium">{teacher.name}</span>
                                    </div>
                                </TableCell>
                                <TableCell className="text-muted-foreground">{teacher.email}</TableCell>
                                <TableCell>
                                    <Badge variant="secondary">{teacher.department}</Badge>
                                </TableCell>
                                <TableCell className="font-mono text-sm text-muted-foreground">{teacher.facultyId}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                {!isLoading && (!teachers || teachers.length === 0) && (
                    <div className="text-center py-12">
                        <p className="text-muted-foreground">No teachers found.</p>
                    </div>
                )}
            </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
