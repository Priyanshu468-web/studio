'use client';

import { useState } from 'react';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { InfraNexusLogo } from '@/components/icons';
import { User, GraduationCap, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useAuth, useFirestore } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const studentSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  rollNo: z.string().regex(/^\d+$/, 'University Roll No must be digits only.'),
  regNo: z.string().min(1, 'Registration No is required.'),
  department: z.string().min(1, 'Department is required.'),
  course: z.string().min(1, 'Course is required.'),
  year: z.coerce.number().min(1).max(5),
  email: z.string().email('Invalid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const teacherSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  facultyId: z.string().regex(/^[a-zA-Z0-9]+$/, 'Faculty ID must be alphanumeric.'),
  department: z.string().min(1, 'Department is required.'),
  email: z.string().email('Invalid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

type Role = 'student' | 'teacher';

const departments = ["Computer Science", "Electrical Engineering", "Mechanical Engineering", "Civil Engineering", "Biotechnology"];
const courses = ["B.Tech", "M.Tech", "PhD"];

const SignupForm = ({ role }: { role: Role }) => {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
  const schema = role === 'student' ? studentSchema : teacherSchema;

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues:
      role === 'student'
        ? {
            name: '',
            rollNo: '',
            regNo: '',
            department: '',
            course: '',
            year: undefined,
            email: '',
            password: '',
          }
        : {
            name: '',
            facultyId: '',
            department: '',
            email: '',
            password: '',
          },
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    setLoading(true);
    try {
      const { email, password, name, department } = values;
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const userData: any = {
        id: user.uid,
        name,
        email,
        role,
        department,
        isBlocked: false,
        createdAt: Date.now(),
      };
      
      if (role === 'student') {
        const studentValues = values as z.infer<typeof studentSchema>;
        userData.rollNo = studentValues.rollNo;
        userData.regNo = studentValues.regNo;
        userData.course = studentValues.course;
        userData.year = studentValues.year;
      } else {
        const teacherValues = values as z.infer<typeof teacherSchema>;
        userData.facultyId = teacherValues.facultyId;
      }
      
      await setDoc(doc(db, "users", user.uid), userData);

      toast({ title: "Success", description: "Account created successfully." });
      router.push('/dashboard');
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Signup Failed", description: error.message || "An error occurred." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-lg shadow-2xl">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold tracking-tight">Create a {role} account</CardTitle>
        <CardDescription>Enter your details to get started.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField name="name" control={form.control} render={({ field }) => (
              <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input placeholder="John Doe" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            
            {role === 'student' && (
              <>
                <FormField name="rollNo" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>University Roll No</FormLabel><FormControl><Input placeholder="123456789" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="regNo" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>Registration No</FormLabel><FormControl><Input placeholder="987654321" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </>
            )}

            {role === 'teacher' && (
              <FormField name="facultyId" control={form.control} render={({ field }) => (
                <FormItem><FormLabel>Faculty ID</FormLabel><FormControl><Input placeholder="F1234" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            )}
            
            <FormField name="department" control={form.control} render={({ field }) => (
              <FormItem><FormLabel>Department</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a department" /></SelectTrigger></FormControl><SelectContent>{departments.map(d=><SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
            )} />

            {role === 'student' && (
              <>
                 <FormField name="course" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>Course</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a course" /></SelectTrigger></FormControl><SelectContent>{courses.map(c=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                )} />
                <FormField name="year" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>Year</FormLabel><Select onValueChange={v => field.onChange(Number(v))}><FormControl><SelectTrigger><SelectValue placeholder="Select your year" /></SelectTrigger></FormControl><SelectContent>{[1,2,3,4,5].map(y=><SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                )} />
              </>
            )}

            <FormField name="email" control={form.control} render={({ field }) => (
              <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="name@university.edu" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField name="password" control={form.control} render={({ field }) => (
              <FormItem><FormLabel>Password</FormLabel><FormControl><Input type="password" placeholder="••••••••" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            
            <Button type="submit" className="w-full" disabled={loading}>
              {loading- ? <Loader2 className="animate-spin" /> : 'Create Account'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};


export default function SignupPage() {
  const [role, setRole] = useState<Role | null>(null);

  if (role) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
        <div className="absolute top-8 left-8">
            <button onClick={() => setRole(null)} className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-primary">
                <InfraNexusLogo />
            </button>
        </div>
        <SignupForm role={role} />
        <div className="absolute bottom-8 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Log in
            </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <div className="absolute top-8 left-8">
        <InfraNexusLogo />
      </div>
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold tracking-tight">Join InfraNexus</h1>
        <p className="text-muted-foreground mt-2">Choose your role to get started.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-2xl">
        <div
          onClick={() => setRole('student')}
          className={cn(
            'p-8 rounded-xl border-2 bg-card text-card-foreground cursor-pointer transition-all duration-300',
            'hover:border-primary hover:shadow-2xl hover:-translate-y-2'
          )}
        >
          <GraduationCap className="w-12 h-12 mb-4 text-primary" />
          <h2 className="text-2xl font-semibold mb-2">Student</h2>
          <p className="text-muted-foreground">Book and manage your sessions for classes and labs.</p>
        </div>
        <div
          onClick={() => setRole('teacher')}
          className={cn(
            'p-8 rounded-xl border-2 bg-card text-card-foreground cursor-pointer transition-all duration-300',
            'hover:border-primary hover:shadow-2xl hover:-translate-y-2'
          )}
        >
          <User className="w-12 h-12 mb-4 text-primary" />
          <h2 className="text-2xl font-semibold mb-2">Teacher</h2>
          <p className="text-muted-foreground">Create and manage resources and sessions for students.</p>
        </div>
      </div>
       <div className="absolute bottom-8 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Log in
          </Link>
      </div>
    </div>
  );
}
