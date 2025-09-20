import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Upload, FileText, X, Loader2, Bot } from "lucide-react";

interface FileUploadProps {
  onResult: (result: any) => void;
  onStart: () => void;
  isLoading: boolean;
}

export function FileUpload({ onResult, onStart, isLoading }: FileUploadProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    const maxSize = 10 * 1024 * 1024; // 10MB

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid File Type",
        description: "Please select a PDF, JPG, or PNG file",
        variant: "destructive"
      });
      return;
    }

    // Validate file size
    if (file.size > maxSize) {
      toast({
        title: "File Too Large",
        description: "File size must be less than 10MB",
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      toast({
        title: "No File Selected",
        description: "Please select a certificate file to upload",
        variant: "destructive"
      });
      return;
    }

    onStart();
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('certificate', selectedFile);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      const response = await fetch('/api/certificates/upload-verify', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Upload failed');
      }

      onResult(result);

      if (result.success) {
        toast({
          title: "File Processed Successfully",
          description: "Certificate has been extracted and verified",
        });
      } else {
        toast({
          title: "Verification Failed",
          description: result.message || "Certificate could not be verified",
          variant: "destructive"
        });
      }

      // Reset after successful upload
      setTimeout(() => {
        setUploadProgress(0);
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }, 2000);

    } catch (error: any) {
      console.error("Upload error:", error);
      const errorMessage = error.message || "An error occurred during file processing";
      
      onResult({
        success: false,
        message: errorMessage,
        details: [errorMessage]
      });

      toast({
        title: "Upload Error",
        description: errorMessage,
        variant: "destructive"
      });

      setUploadProgress(0);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return Math.round(bytes / 1024) + ' KB';
    return Math.round(bytes / 1048576) + ' MB';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Upload className="h-5 w-5" />
          <span>Upload Certificate</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Upload Zone */}
        <div
          className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={() => fileInputRef.current?.click()}
          data-testid="file-upload-zone"
        >
          <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <Upload className="h-8 w-8 text-muted-foreground" />
          </div>
          <h4 className="text-lg font-medium mb-2">Drop certificate files here</h4>
          <p className="text-muted-foreground mb-4">or click to browse</p>
          <p className="text-sm text-muted-foreground">
            Supports PDF, JPG, PNG (Max 10MB)
          </p>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => handleFileSelect(e.target.files)}
            data-testid="file-input"
          />
        </div>

        {/* Selected File Preview */}
        {selectedFile && (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="pt-4">
              <h4 className="font-medium mb-4">Selected File</h4>
              <div className="flex items-center justify-between p-3 bg-background rounded-lg border">
                <div className="flex items-center space-x-3">
                  <FileText className="h-6 w-6 text-primary" />
                  <div>
                    <div className="font-medium" data-testid="selected-file-name">
                      {selectedFile.name}
                    </div>
                    <div className="text-sm text-muted-foreground" data-testid="selected-file-size">
                      {formatFileSize(selectedFile.size)}
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveFile}
                  className="text-destructive hover:text-destructive"
                  data-testid="button-remove-file"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Progress Bar */}
              {uploadProgress > 0 && (
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Processing...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <Progress value={uploadProgress} className="w-full" />
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Submit Button */}
        <Button
          onClick={handleSubmit}
          disabled={!selectedFile || isLoading}
          className="w-full bg-secondary hover:bg-secondary/90"
          data-testid="button-process-file"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing with AI/OCR...
            </>
          ) : (
            <>
              <Bot className="mr-2 h-4 w-4" />
              Process with AI/OCR
            </>
          )}
        </Button>

        {/* Info Section */}
        <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
          <h5 className="font-medium mb-2 text-accent-foreground">AI/OCR Processing</h5>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Text extraction using advanced OCR technology</li>
            <li>• Automatic parsing of certificate details</li>
            <li>• Cross-verification with database records</li>
            <li>• Blockchain integrity validation</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
