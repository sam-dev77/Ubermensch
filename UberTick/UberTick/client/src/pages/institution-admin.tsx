import { Navbar } from "@/components/layout/navbar";
import { CertificateForm } from "@/components/admin/certificate-form";
import { BulkUpload } from "@/components/admin/bulk-upload";
import { CertificateManagement } from "@/components/admin/certificate-management";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Plus, Upload, List, Tag, TrendingUp, Search, BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function InstitutionAdminPage() {
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['/api/admin/institution-analytics'],
    retry: false
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Institution Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage certificates for your institution</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Certificates</p>
                  {analyticsLoading ? (
                    <Skeleton className="h-8 w-20 mt-1" />
                  ) : (
                    <p className="text-2xl font-bold" data-testid="total-certificates">
                      {analytics?.totalCertificates || 0}
                    </p>
                  )}
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Tag className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Month</p>
                  {analyticsLoading ? (
                    <Skeleton className="h-8 w-16 mt-1" />
                  ) : (
                    <p className="text-2xl font-bold" data-testid="this-month-count">
                      {analytics?.thisMonth || 0}
                    </p>
                  )}
                </div>
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <Plus className="h-6 w-6 text-secondary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Verifications</p>
                  {analyticsLoading ? (
                    <Skeleton className="h-8 w-20 mt-1" />
                  ) : (
                    <p className="text-2xl font-bold" data-testid="verifications-count">
                      {analytics?.verifications || 0}
                    </p>
                  )}
                </div>
                <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                  <Search className="h-6 w-6 text-accent" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Success Rate</p>
                  {analyticsLoading ? (
                    <Skeleton className="h-8 w-16 mt-1" />
                  ) : (
                    <p className="text-2xl font-bold" data-testid="success-rate">
                      {analytics?.successRate || 0}%
                    </p>
                  )}
                </div>
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <BarChart3 className="h-6 w-6 text-secondary" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Card>
          <CardHeader>
            <CardTitle>Tag Management</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="add" className="space-y-6">
              <TabsList>
                <TabsTrigger value="add" className="flex items-center space-x-2" data-testid="tab-add-certificate">
                  <Plus className="h-4 w-4" />
                  <span>Add Tag</span>
                </TabsTrigger>
                <TabsTrigger value="bulk" className="flex items-center space-x-2" data-testid="tab-bulk-upload">
                  <Upload className="h-4 w-4" />
                  <span>Bulk Upload</span>
                </TabsTrigger>
                <TabsTrigger value="manage" className="flex items-center space-x-2" data-testid="tab-manage-certificates">
                  <List className="h-4 w-4" />
                  <span>Manage Certificates</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="add">
                <CertificateForm />
              </TabsContent>

              <TabsContent value="bulk">
                <BulkUpload />
              </TabsContent>

              <TabsContent value="manage">
                <CertificateManagement />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
