'use client';

import { DashboardLayout } from '@/components/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { Skeleton } from '@/components/ui/skeleton';

function ProfileDetail({ label, value }: { label: string; value?: string | number | null }) {
    return (
      <div className="grid grid-cols-3 gap-4 py-2">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span className="col-span-2 text-sm">
          {value || <span className="text-muted-foreground">Not set</span>}
        </span>
      </div>
    );
}

export default function ProfilePage() {
  const { user, loading } = useAuth();

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">Your Profile</h1>
        <p className="text-muted-foreground">
          View and manage your account details.
        </p>
        <Card>
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>
              This is the information associated with your account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
                <div className="space-y-4">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-6 w-2/3" />
                </div>
            ) : user ? (
                <div className="space-y-2">
                    <ProfileDetail label="Name" value={user.name} />
                    <ProfileDetail label="Email" value={user.email} />
                    <ProfileDetail label="Role" value={user.role} />
                    <ProfileDetail label="Department" value={user.department} />
                    {user.role === 'student' && (
                        <>
                            <ProfileDetail label="Roll Number" value={user.rollNo} />
                            <ProfileDetail label="Registration No." value={user.regNo} />
                            <ProfileDetail label="Course" value={user.course} />
                            <ProfileDetail label="Year" value={user.year} />
                        </>
                    )}
                     {user.role === 'teacher' && (
                        <ProfileDetail label="Faculty ID" value={user.facultyId} />
                    )}
                </div>
            ) : (
              <p className="text-muted-foreground">
                Could not load user profile.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
