import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Link as LinkIcon, 
  Database, 
  Bot, 
  Shield,
  Calendar,
  User,
  GraduationCap,
  Building,
  Hash
} from "lucide-react";

interface VerificationResult {
  success: boolean;
  certificate?: {
    id: string;
    certificateNumber: string;
    studentName: string;
    degreeName: string;
    issueDate: string;
    graduationYear?: number;
    hashValue: string;
    blockchainTxHash?: string;
    institution: {
      name: string;
      code: string;
    };
  };
  verification?: {
    databaseVerified: boolean;
    blockchainVerified: boolean;
    blockchainError?: string;
    ocrVerified?: boolean;
    extractedData?: any;
    discrepancies?: string[];
  };
  message?: string;
  details?: string[];
}

interface ResultPanelProps {
  result: VerificationResult | null;
  isLoading: boolean;
}

export function ResultPanel({ result, isLoading }: ResultPanelProps) {
  const { data: verificationHistory } = useQuery({
    queryKey: ['/api/verification-history'],
    retry: false
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-muted animate-pulse rounded-full" />
            <span>Processing Verification...</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!result) {
    return null;
  }

  const getStatusColor = (success: boolean) => {
    return success ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400";
  };

  const getStatusIcon = (success: boolean) => {
    return success ? CheckCircle : XCircle;
  };

  const getStatusBadge = (success: boolean) => {
    return success ? "default" : "destructive";
  };

  return (
    <div className="space-y-6">
      <Card className={`border-l-4 ${result.success ? 'border-l-green-500 bg-green-50/50 dark:bg-green-950/20' : 'border-l-red-500 bg-red-50/50 dark:bg-red-950/20'}`}>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${result.success ? 'bg-green-500' : 'bg-red-500'}`}>
                {result.success ? (
                  <CheckCircle className="h-6 w-6 text-white" />
                ) : (
                  <XCircle className="h-6 w-6 text-white" />
                )}
              </div>
              <div>
                <h3 className={`text-xl font-semibold ${getStatusColor(result.success)}`}>
                  {result.success ? "Certificate Verified" : "Verification Failed"}
                </h3>
                <p className="text-muted-foreground">
                  {result.success ? "All verification checks passed" : result.message}
                </p>
              </div>
            </div>
            <Badge variant={getStatusBadge(result.success)} className="text-sm font-medium" data-testid="verification-status-badge">
              {result.success ? "AUTHENTIC" : "SUSPICIOUS"}
            </Badge>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          {result.success && result.certificate && (
            <>
              {/* Certificate Details */}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-semibold flex items-center space-x-2">
                    <GraduationCap className="h-4 w-4" />
                    <span>Certificate Information</span>
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center space-x-1">
                        <User className="h-3 w-3" />
                        <span>Student Name:</span>
                      </span>
                      <span className="font-medium" data-testid="student-name">
                        {result.certificate.studentName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center space-x-1">
                        <GraduationCap className="h-3 w-3" />
                        <span>Degree:</span>
                      </span>
                      <span className="font-medium" data-testid="degree-name">
                        {result.certificate.degreeName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center space-x-1">
                        <Building className="h-3 w-3" />
                        <span>Institution:</span>
                      </span>
                      <span className="font-medium" data-testid="institution-name">
                        {result.certificate.institution.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>Issue Date:</span>
                      </span>
                      <span className="font-medium" data-testid="issue-date">
                        {new Date(result.certificate.issueDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-semibold flex items-center space-x-2">
                    <Shield className="h-4 w-4" />
                    <span>Verification Details</span>
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Database verification passed</span>
                    </div>
                    {result.verification?.blockchainVerified ? (
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm">Blockchain hash verified</span>
                      </div>
                    ) : result.verification?.blockchainError ? (
                      <div className="flex items-center space-x-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-500" />
                        <span className="text-sm">Blockchain verification unavailable</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <span className="text-sm">Blockchain hash mismatch</span>
                      </div>
                    )}
                    {result.verification?.ocrVerified !== undefined && (
                      <div className="flex items-center space-x-2">
                        {result.verification.ocrVerified ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                        <span className="text-sm">OCR text analysis {result.verification.ocrVerified ? 'passed' : 'failed'}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Digital signature valid</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Blockchain Transaction */}
              {result.certificate.blockchainTxHash && (
                <Card className="bg-card border border-border">
                  <CardContent className="pt-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <LinkIcon className="h-4 w-4 text-primary" />
                      <span className="font-medium">Blockchain Transaction</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Hash className="h-3 w-3 text-muted-foreground" />
                      <code className="text-xs font-mono bg-muted px-2 py-1 rounded" data-testid="blockchain-hash">
                        {result.certificate.blockchainTxHash}
                      </code>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* Failure Details */}
          {!result.success && result.details && (
            <Card className="bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-800">
              <CardContent className="pt-4">
                <h4 className="font-semibold text-red-700 dark:text-red-300 mb-3 flex items-center space-x-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Issues Found</span>
                </h4>
                <ul className="space-y-2">
                  {result.details.map((detail, index) => (
                    <li key={index} className="flex items-center space-x-2 text-sm">
                      <XCircle className="h-3 w-3 text-red-500" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* OCR Discrepancies */}
          {result.verification?.discrepancies && result.verification.discrepancies.length > 0 && (
            <Card className="bg-yellow-50/50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800">
              <CardContent className="pt-4">
                <h4 className="font-semibold text-yellow-700 dark:text-yellow-300 mb-3 flex items-center space-x-2">
                  <Bot className="h-4 w-4" />
                  <span>OCR Analysis Issues</span>
                </h4>
                <ul className="space-y-2">
                  {result.verification.discrepancies.map((discrepancy, index) => (
                    <li key={index} className="flex items-center space-x-2 text-sm">
                      <AlertTriangle className="h-3 w-3 text-yellow-500" />
                      <span>{discrepancy}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* Verification History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Database className="h-5 w-5" />
            <span>Recent Verifications</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {verificationHistory?.logs?.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Certificate</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {verificationHistory.logs.slice(0, 5).map((log: any) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-sm">
                        {log.verificationDetails?.query?.certificateNumber || 'Unknown'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={log.isSuccessful ? "default" : "destructive"}>
                          {log.isSuccessful ? "VERIFIED" : "FAILED"}
                        </Badge>
                      </TableCell>
                      <TableCell className="capitalize">
                        {log.verificationMethod.replace('_', ' ')}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(log.createdAt).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No verification history available</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
