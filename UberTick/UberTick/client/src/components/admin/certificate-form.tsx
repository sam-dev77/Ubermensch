import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Save, Eye, Loader2, Link } from "lucide-react";

export function CertificateForm() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    studentName: "",
    certificateNumber: "",
    degreeName: "",
    issueDate: "",
    graduationYear: "",
    grades: {
      cgpa: "",
      percentage: "",
      division: ""
    },
    additionalDetails: ""
  });

  const addCertificateMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/certificates", {
        ...data,
        graduationYear: data.graduationYear ? parseInt(data.graduationYear) : null,
        grades: data.grades.cgpa || data.grades.percentage || data.grades.division ? data.grades : null
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Certificate Added Successfully",
        description: `Certificate ${data.certificateNumber} has been added to the blockchain.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/certificates'] });
      // Reset form
      setFormData({
        studentName: "",
        certificateNumber: "",
        degreeName: "",
        issueDate: "",
        graduationYear: "",
        grades: { cgpa: "", percentage: "", division: "" },
        additionalDetails: ""
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Add Certificate",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleInputChange = (field: string, value: string) => {
    if (field.startsWith('grades.')) {
      const gradeField = field.split('.')[1];
      setFormData(prev => ({
        ...prev,
        grades: { ...prev.grades, [gradeField]: value }
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.studentName || !formData.certificateNumber || !formData.degreeName || !formData.issueDate) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    addCertificateMutation.mutate(formData);
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 50 }, (_, i) => currentYear - i);

  const degreeOptions = [
    "B.Tech Computer Science",
    "B.Tech Mechanical Engineering", 
    "B.Tech Civil Engineering",
    "B.Tech Electrical Engineering",
    "B.Tech Electronics Engineering",
    "M.Tech Software Engineering",
    "M.Tech Data Science",
    "MBA",
    "MCA",
    "B.Sc Computer Science",
    "M.Sc Computer Science",
    "B.A",
    "M.A",
    "B.Com",
    "M.Com"
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Save className="h-5 w-5" />
          <span>Add New Certificate</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="student-name">Student Name *</Label>
              <Input
                id="student-name"
                placeholder="Full name of the student"
                value={formData.studentName}
                onChange={(e) => handleInputChange("studentName", e.target.value)}
                required
                data-testid="input-student-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="certificate-number">Certificate Number *</Label>
              <Input
                id="certificate-number"
                placeholder="Unique certificate identifier"
                value={formData.certificateNumber}
                onChange={(e) => handleInputChange("certificateNumber", e.target.value)}
                required
                data-testid="input-certificate-number"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="degree-name">Degree/Program *</Label>
              <Select value={formData.degreeName} onValueChange={(value) => handleInputChange("degreeName", value)}>
                <SelectTrigger data-testid="select-degree-name">
                  <SelectValue placeholder="Select degree program" />
                </SelectTrigger>
                <SelectContent>
                  {degreeOptions.map((degree) => (
                    <SelectItem key={degree} value={degree}>
                      {degree}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="issue-date">Issue Date *</Label>
              <Input
                id="issue-date"
                type="date"
                value={formData.issueDate}
                onChange={(e) => handleInputChange("issueDate", e.target.value)}
                required
                data-testid="input-issue-date"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label htmlFor="cgpa">CGPA</Label>
              <Input
                id="cgpa"
                placeholder="e.g., 8.5"
                value={formData.grades.cgpa}
                onChange={(e) => handleInputChange("grades.cgpa", e.target.value)}
                data-testid="input-cgpa"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="percentage">Percentage</Label>
              <Input
                id="percentage"
                placeholder="e.g., 85%"
                value={formData.grades.percentage}
                onChange={(e) => handleInputChange("grades.percentage", e.target.value)}
                data-testid="input-percentage"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="division">Class/Division</Label>
              <Select value={formData.grades.division} onValueChange={(value) => handleInputChange("grades.division", value)}>
                <SelectTrigger data-testid="select-division">
                  <SelectValue placeholder="Select division" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="First Class with Distinction">First Class with Distinction</SelectItem>
                  <SelectItem value="First Class">First Class</SelectItem>
                  <SelectItem value="Second Class">Second Class</SelectItem>
                  <SelectItem value="Third Class">Third Class</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="graduation-year">Graduation Year</Label>
            <Select value={formData.graduationYear} onValueChange={(value) => handleInputChange("graduationYear", value)}>
              <SelectTrigger data-testid="select-graduation-year">
                <SelectValue placeholder="Select graduation year" />
              </SelectTrigger>
              <SelectContent>
                {years.map(year => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="additional-details">Additional Details</Label>
            <Textarea
              id="additional-details"
              placeholder="Any special mentions, honors, or additional information"
              rows={3}
              value={formData.additionalDetails}
              onChange={(e) => handleInputChange("additionalDetails", e.target.value)}
              data-testid="textarea-additional-details"
            />
          </div>

          <div className="flex items-center space-x-4">
            <Button 
              type="submit" 
              className="bg-primary hover:bg-primary/90" 
              disabled={addCertificateMutation.isPending}
              data-testid="button-add-certificate"
            >
              {addCertificateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adding to Blockchain...
                </>
              ) : (
                <>
                  <Link className="mr-2 h-4 w-4" />
                  Add to Blockchain
                </>
              )}
            </Button>
            <Button 
              type="button" 
              variant="outline"
              className="border-muted-foreground text-muted-foreground hover:bg-muted/80"
              data-testid="button-preview-certificate"
            >
              <Eye className="mr-2 h-4 w-4" />
              Preview
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
