import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";

export default function ResourcesPage() {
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
          {/* This button should be visible to teachers only */}
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" /> Create Resource
          </Button>
        </div>
        
        <div className="grid gap-6 pt-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {/* Resource Cards will be mapped here */}
          <p className="text-muted-foreground col-span-full">
            No resources available at the moment.
          </p>
        </div>

      </div>
    </DashboardLayout>
  );
}
