import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Upload, Download, FileSpreadsheet, X, CheckCircle, XCircle, Loader2, AlertTriangle } from "lucide-react";

interface BulkUploadResult {
  success: number;
  errors: Array<{
    certificateNumber: string;
    error: string;
  }>;
}

export function BulkUpload() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<BulkUploadResult | null>(null);

  const bulkUploadMutation = useMutation({
    mutationFn: async (certificates: any[]) => {
      const response = await apiRequest("POST", "/api/certificates/bulk", { certificates });
      return response.json();
    },
    onSuccess: (data: BulkUploadResult) => {
      setUploadResult(data);
      toast({
        title: "Bulk Upload Completed",
        description: `Successfully added ${data.success} certificates. ${data.errors.length} errors.`,
        variant: data.errors.length > 0 ? "destructive" : "default"
      });
      queryClient.invalidateQueries({ queryKey: ['/api/certificates'] });
      setUploadProgress(100);
    },
    onError: (error: any) => {
      toast({
        title: "Bulk Upload Failed",
        description: error.message,
        variant: "destructive"
      });
      setUploadProgress(0);
    }
  });

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    
    // Validate file type
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      toast({
        title: "Invalid File Type",
        description: "Please select a CSV file",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (max 5MB for CSV)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: "File Too Large",
        description: "CSV file size must be less than 5MB",
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);
    setUploadResult(null);
    setUploadProgress(0);
  };

  const parseCSV = (csvText: string): any[] => {
    const lines = csvText.trim().split('\n');
    if (lines.length < 2) {
      throw new Error('CSV file must have at least a header row and one data row');
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const requiredHeaders = ['student_name', 'certificate_number', 'degree_name', 'issue_date', 'institution_code'];
    
    const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
    if (missingHeaders.length > 0) {
      throw new Error(`Missing required columns: ${missingHeaders.join(', ')}`);
    }

    const certificates = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const certificate: any = {};
      
      headers.forEach((header, index) => {
        const value = values[index] || '';
        switch (header) {
          case 'student_name':
            certificate.studentName = value;
            break;
          case 'certificate_number':
            certificate.certificateNumber = value;
            break;
          case 'degree_name':
            certificate.degreeName = value;
            break;
          case 'issue_date':
            certificate.issueDate = value;
            break;
          case 'institution_code':
            certificate.institutionCode = value;
            break;
          case 'graduation_year':
            certificate.graduationYear = value ? parseInt(value) : null;
            break;
          case 'additional_details':
            certificate.additionalDetails = value;
            break;
          case 'cgpa':
          case 'percentage':
          case 'division':
            if (!certificate.grades) certificate.grades = {};
            certificate.grades[header] = value;
            break;
        }
      });

      if (certificate.studentName && certificate.certificateNumber && certificate.degreeName && certificate.issueDate && certificate.institutionCode) {
        certificates.push(certificate);
      }
    }

    if (certificates.length === 0) {
      throw new Error('No valid certificate records found in CSV');
    }

    return certificates;
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        title: "No File Selected",
        description: "Please select a CSV file to upload",
        variant: "destructive"
      });
      return;
    }

    try {
      setUploadProgress(10);
      
      // Read and parse CSV
      const csvText = await selectedFile.text();
      const certificates = parseCSV(csvText);
      
      setUploadProgress(30);

      if (certificates.length > 1000) {
        toast({
          title: "File Too Large",
          description: "Maximum 1000 certificates allowed per upload",
          variant: "destructive"
        });
        setUploadProgress(0);
        return;
      }

      setUploadProgress(50);
      
      // Upload to server
      bulkUploadMutation.mutate(certificates);
      
    } catch (error: any) {
      toast({
        title: "File Processing Error",
        description: error.message,
        variant: "destructive"
      });
      setUploadProgress(0);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setUploadResult(null);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDownloadTemplate = () => {
    const csvContent = `student_name,certificate_number,degree_name,issue_date,institution_code,graduation_year,cgpa,percentage,division,additional_details
Rahul Kumar Singh,CERT-2024-001234,B.Tech Computer Science,2024-06-15,JH001,2024,8.5,85%,First Class,Dean's List
Priya Sharma,CERT-2024-001235,M.Tech Software Engineering,2024-06-14,JH001,2024,9.0,90%,First Class with Distinction,Gold Medal`;
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = 'certificate_template.csv';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Upload className="h-5 w-5" />
            <span>Bulk Certificate Upload</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Instructions */}
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Upload Instructions:</strong>
              <ul className="mt-2 space-y-1 text-sm">
                <li>• Upload CSV file with required columns: student_name, certificate_number, degree_name, issue_date, institution_code</li>
                <li>• Optional columns: graduation_year, cgpa, percentage, division, additional_details</li>
                <li>• Maximum 1000 records per upload</li>
                <li>• All certificates will be automatically added to blockchain</li>
              </ul>
              <Button 
                variant="link" 
                className="p-0 h-auto text-primary hover:text-primary/80 text-sm mt-2"
                onClick={handleDownloadTemplate}
                data-testid="button-download-template"
              >
                <Download className="mr-1 h-3 w-3" />
                Download CSV Template
              </Button>
            </AlertDescription>
          </Alert>

          {/* File Upload Area */}
          <div
            className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
            data-testid="csv-upload-zone"
          >
            <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <FileSpreadsheet className="h-8 w-8 text-muted-foreground" />
            </div>
            <h4 className="text-lg font-medium mb-2">Drop CSV file here</h4>
            <p className="text-muted-foreground mb-4">or click to browse</p>
            <Button 
              className="bg-primary hover:bg-primary/90"
              data-testid="button-select-csv"
            >
              Select CSV File
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".csv"
              onChange={(e) => handleFileSelect(e.target.files)}
            />
          </div>

          {/* Selected File Display */}
          {selectedFile && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium">Selected File</h4>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveFile}
                    className="text-destructive hover:text-destructive"
                    data-testid="button-remove-csv"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                
                <div className="flex items-center space-x-3 p-3 bg-background rounded-lg border">
                  <FileSpreadsheet className="h-6 w-6 text-primary" />
                  <div>
                    <div className="font-medium" data-testid="csv-file-name">
                      {selectedFile.name}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {Math.round(selectedFile.size / 1024)} KB
                    </div>
                  </div>
                </div>

                {/* Upload Progress */}
                {uploadProgress > 0 && uploadProgress < 100 && (
                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Processing certificates...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <Progress value={uploadProgress} className="w-full" />
                  </div>
                )}

                {/* Upload Button */}
                {uploadProgress === 0 && (
                  <Button
                    onClick={handleUpload}
                    disabled={bulkUploadMutation.isPending}
                    className="w-full mt-4 bg-secondary hover:bg-secondary/90"
                    data-testid="button-upload-csv"
                  >
                    {bulkUploadMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload & Process
                      </>
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* Upload Results */}
      {uploadResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Upload Results</span>
              <div className="flex items-center space-x-2">
                <Badge variant="default" className="bg-green-500">
                  <CheckCircle className="mr-1 h-3 w-3" />
                  {uploadResult.success} Success
                </Badge>
                {uploadResult.errors.length > 0 && (
                  <Badge variant="destructive">
                    <XCircle className="mr-1 h-3 w-3" />
                    {uploadResult.errors.length} Errors
                  </Badge>
                )}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {uploadResult.errors.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-medium text-destructive">Errors Found:</h4>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {uploadResult.errors.map((error, index) => (
                    <div key={index} className="flex items-start space-x-2 p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800">
                      <XCircle className="h-4 w-4 text-red-500 mt-0.5" />
                      <div className="text-sm">
                        <div className="font-medium">{error.certificateNumber || 'Unknown Certificate'}</div>
                        <div className="text-red-600 dark:text-red-400">{error.error}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
