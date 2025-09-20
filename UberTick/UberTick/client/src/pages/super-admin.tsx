import { useState } from "react";
import { Navbar } from "@/components/layout/navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { 
  BarChart3, 
  AlertTriangle, 
  University, 
  CheckCircle, 
  Plus,
  Search,
  Eye,
  Edit,
  Ban,
  TrendingUp,
  Users,
  Shield,
  Upload
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function SuperAdminPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['/api/admin/analytics'],
    retry: false
  });

  const { data: institutions, isLoading: institutionsLoading } = useQuery({
    queryKey: ['/api/admin/institutions'],
    retry: false
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Super Admin Dashboard</h1>
          <p className="text-muted-foreground">System-wide analytics and management for Jharkhand academic verification</p>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Verifications</p>
                  {analyticsLoading ? (
                    <Skeleton className="h-8 w-24 mt-1" />
                  ) : (
                    <>
                      <p className="text-3xl font-bold" data-testid="total-verifications">
                        {analytics?.metrics?.totalVerifications?.toLocaleString() || "0"}
                      </p>
                      <p className="text-sm text-secondary">↑ 12.5% from last month</p>
                    </>
                  )}
                </div>
                <div className="w-14 h-14 bg-primary/10 rounded-lg flex items-center justify-center">
                  <BarChart3 className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Fraud Attempts</p>
                  {analyticsLoading ? (
                    <Skeleton className="h-8 w-20 mt-1" />
                  ) : (
                    <>
                      <p className="text-3xl font-bold text-destructive" data-testid="fraud-attempts">
                        {analytics?.metrics?.fraudAttempts?.toLocaleString() || "0"}
                      </p>
                      <p className="text-sm text-destructive">↑ 3.2% from last month</p>
                    </>
                  )}
                </div>
                <div className="w-14 h-14 bg-destructive/10 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Institutions</p>
                  {analyticsLoading ? (
                    <Skeleton className="h-8 w-16 mt-1" />
                  ) : (
                    <>
                      <p className="text-3xl font-bold" data-testid="active-institutions">
                        {analytics?.metrics?.activeInstitutions || "0"}
                      </p>
                      <p className="text-sm text-secondary">↑ 2 new this month</p>
                    </>
                  )}
                </div>
                <div className="w-14 h-14 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <University className="h-6 w-6 text-secondary" />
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
                    <>
                      <p className="text-3xl font-bold text-secondary" data-testid="success-rate">
                        {analytics?.metrics?.successRate || "0"}%
                      </p>
                      <p className="text-sm text-secondary">↑ 0.3% improvement</p>
                    </>
                  )}
                </div>
                <div className="w-14 h-14 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-secondary" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts and Analytics Section */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Verification Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 bg-muted/50 rounded-lg flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <TrendingUp className="h-12 w-12 mx-auto mb-2" />
                  <p>Chart: Monthly verification volume with trend lines</p>
                  <p className="text-sm">Jan-Dec 2024 comparison with 2023</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Fraud Detection Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 bg-muted/50 rounded-lg flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <AlertTriangle className="h-12 w-12 mx-auto mb-2" />
                  <p>Chart: Fraud attempt categories</p>
                  <p className="text-sm">Fake certificates, Altered documents, etc.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Institution Management Section */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Institution Management</CardTitle>
              <Button className="bg-primary hover:bg-primary/90" data-testid="button-add-institution">
                <Plus className="mr-2 h-4 w-4" />
                Add Institution
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Institution Stats */}
            <div className="grid md:grid-cols-3 gap-6 mb-6">
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold" data-testid="universities-count">
                  {analytics?.institutionsByType?.universities || 0}
                </div>
                <div className="text-sm text-muted-foreground">Universities</div>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold" data-testid="colleges-count">
                  {analytics?.institutionsByType?.colleges || 0}
                </div>
                <div className="text-sm text-muted-foreground">Colleges</div>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold" data-testid="technical-count">
                  {analytics?.institutionsByType?.technical || 0}
                </div>
                <div className="text-sm text-muted-foreground">Technical Institutes</div>
              </div>
            </div>

            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search institutions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-institutions"
                />
              </div>
            </div>

            {/* Institutions Table */}
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Institution</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Certificates</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {institutionsLoading ? (
                    Array.from({ length: 3 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                      </TableRow>
                    ))
                  ) : institutions?.filter((inst: any) => 
                    inst.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    inst.code.toLowerCase().includes(searchQuery.toLowerCase())
                  ).map((institution: any) => (
                    <TableRow key={institution.id}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                            <University className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <div className="font-medium">{institution.name}</div>
                            <div className="text-sm text-muted-foreground">{institution.contactEmail}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{institution.code}</TableCell>
                      <TableCell>
                        {institution.name.toLowerCase().includes('university') ? 'University' :
                         institution.name.toLowerCase().includes('college') ? 'College' :
                         'Institute'}
                      </TableCell>
                      <TableCell>0</TableCell>
                      <TableCell>
                        <Badge variant={institution.isVerified ? "default" : "secondary"}>
                          {institution.isVerified ? "VERIFIED" : "PENDING"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button variant="ghost" size="sm" data-testid={`button-view-${institution.code}`}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" data-testid={`button-edit-${institution.code}`}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" data-testid={`button-ban-${institution.code}`}>
                            <Ban className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Recent System Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent System Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analyticsLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex items-center justify-between py-3 border-b border-border last:border-b-0">
                    <div className="flex items-center space-x-4">
                      <Skeleton className="w-8 h-8 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-48" />
                        <Skeleton className="h-3 w-64" />
                      </div>
                    </div>
                    <Skeleton className="h-3 w-20" />
                  </div>
                ))
              ) : analytics?.recentActivity?.slice(0, 5).map((log: any, index: number) => (
                <div key={log.id || index} className="flex items-center justify-between py-3 border-b border-border last:border-b-0">
                  <div className="flex items-center space-x-4">
                    <div className="w-8 h-8 bg-secondary/10 rounded-full flex items-center justify-center">
                      {log.action === 'CREATE' ? (
                        <Plus className="h-4 w-4 text-secondary" />
                      ) : log.action === 'BULK_CREATE' ? (
                        <Upload className="h-4 w-4 text-secondary" />
                      ) : (
                        <Shield className="h-4 w-4 text-secondary" />
                      )}
                    </div>
                    <div>
                      <div className="font-medium">
                        {log.action === 'CREATE' && log.resourceType === 'certificate' ? 'New certificate added' :
                         log.action === 'BULK_CREATE' ? 'Bulk certificate upload' :
                         log.action === 'CREATE' && log.resourceType === 'institution' ? 'New institution added' :
                         'System activity'}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {log.details?.certificateNumber ? `Certificate: ${log.details.certificateNumber}` :
                         log.details?.institutionName ? `Institution: ${log.details.institutionName}` :
                         log.details?.total ? `${log.details.success}/${log.details.total} certificates processed` :
                         'Activity details'}
                      </div>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 text-center">
              <Button variant="ghost" className="text-primary hover:text-primary/80">
                View All Activity Logs
                <TrendingUp className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
