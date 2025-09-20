import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Loader2 } from "lucide-react";

interface ManualVerificationProps {
  onResult: (result: any) => void;
  onStart: () => void;
  isLoading: boolean;
}

export function ManualVerification({ onResult, onStart, isLoading }: ManualVerificationProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    institutionCode: "",
    certificateNumber: "",
    studentName: "",
    issueYear: ""
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.institutionCode || !formData.certificateNumber) {
      toast({
        title: "Validation Error",
        description: "Institution code and certificate number are required",
        variant: "destructive"
      });
      return;
    }

    onStart();

    try {
      const response = await apiRequest("POST", "/api/certificates/verify", formData);
      const result = await response.json();
      onResult(result);
      
      if (result.success) {
        toast({
          title: "Certificate Verified",
          description: "The certificate has been successfully verified",
        });
      } else {
        toast({
          title: "Verification Failed",
          description: result.message || "Certificate could not be verified",
          variant: "destructive"
        });
      }
    } catch (error: any) {
      console.error("Verification error:", error);
      const errorMessage = error.message || "An error occurred during verification";
      onResult({
        success: false,
        message: errorMessage,
        details: [errorMessage]
      });
      toast({
        title: "Verification Error",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 20 }, (_, i) => currentYear - i);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Search className="h-5 w-5" />
          <span>Enter Certificate Details</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="institution-code">Institution Code *</Label>
              <Input
                id="institution-code"
                placeholder="e.g., JH001"
                value={formData.institutionCode}
                onChange={(e) => handleInputChange("institutionCode", e.target.value)}
                required
                data-testid="input-institution-code"
              />
              <p className="text-xs text-muted-foreground">
                Official institution code assigned by the system
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="certificate-number">Certificate Number *</Label>
              <Input
                id="certificate-number"
                placeholder="e.g., CERT-2024-001234"
                value={formData.certificateNumber}
                onChange={(e) => handleInputChange("certificateNumber", e.target.value)}
                required
                data-testid="input-certificate-number"
              />
              <p className="text-xs text-muted-foreground">
                Unique certificate identifier from the document
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="student-name">Student Name (Optional)</Label>
              <Input
                id="student-name"
                placeholder="Full name as on certificate"
                value={formData.studentName}
                onChange={(e) => handleInputChange("studentName", e.target.value)}
                data-testid="input-student-name"
              />
              <p className="text-xs text-muted-foreground">
                For additional verification accuracy
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="issue-year">Issue Year (Optional)</Label>
              <Select value={formData.issueYear} onValueChange={(value) => handleInputChange("issueYear", value)}>
                <SelectTrigger data-testid="select-issue-year">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map(year => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Year the certificate was issued
              </p>
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full bg-primary hover:bg-primary/90" 
            disabled={isLoading}
            data-testid="button-verify-certificate"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying Certificate...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Verify Certificate
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
