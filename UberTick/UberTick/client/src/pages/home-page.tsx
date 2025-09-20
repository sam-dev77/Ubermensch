import { useState } from "react";
import { Navbar } from "@/components/layout/navbar";
import { ManualVerification } from "@/components/verification/manual-verification";
import { FileUpload } from "@/components/verification/file-upload";
import { ResultPanel } from "@/components/verification/result-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, Link as LinkIcon, Edit, Upload } from "lucide-react";

interface VerificationResult {
  success: boolean;
  certificate?: any;
  verification?: any;
  message?: string;
  details?: string[];
}

export default function HomePage() {
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleVerificationResult = (result: VerificationResult) => {
    setVerificationResult(result);
    setIsLoading(false);
  };

  const handleVerificationStart = () => {
    setIsLoading(true);
    setVerificationResult(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Hero Section */}
      <section className="py-16" style={{background: 'linear-gradient(135deg, hsl(var(--primary) / 0.1), hsl(var(--secondary) / 0.05), hsl(var(--accent) / 0.1))'}}>
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-4">
            Academic Certificate Verification
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            Secure, AI-powered verification system for academic credentials from Jharkhand institutions. 
            Powered by blockchain technology for ultimate authenticity.
          </p>
          <div className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-gradient-to-r from-primary to-secondary text-white">
            <LinkIcon className="mr-2 h-4 w-4" />
            Blockchain Secured
          </div>
        </div>
      </section>

      {/* Verification Interface */}
      <section className="container mx-auto px-6 py-12">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardContent className="p-8">
              <Tabs defaultValue="manual" className="space-y-8">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="manual" className="flex items-center space-x-2" data-testid="tab-manual">
                    <Edit className="h-4 w-4" />
                    <span>Manual Verification</span>
                  </TabsTrigger>
                  <TabsTrigger value="upload" className="flex items-center space-x-2" data-testid="tab-upload">
                    <Upload className="h-4 w-4" />
                    <span>File Upload</span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="manual">
                  <ManualVerification 
                    onResult={handleVerificationResult}
                    onStart={handleVerificationStart}
                    isLoading={isLoading}
                  />
                </TabsContent>

                <TabsContent value="upload">
                  <FileUpload 
                    onResult={handleVerificationResult}
                    onStart={handleVerificationStart}
                    isLoading={isLoading}
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Results Panel */}
          {(verificationResult || isLoading) && (
            <div className="mt-8">
              <ResultPanel 
                result={verificationResult}
                isLoading={isLoading}
              />
            </div>
          )}
        </div>
      </section>

      {/* Blockchain Status Indicator */}
      <div className="fixed bottom-6 right-6 z-50">
        <div className="bg-gradient-to-r from-primary to-secondary px-4 py-2 rounded-full shadow-lg flex items-center space-x-2 text-white">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          <span className="text-sm font-medium">Blockchain Connected</span>
        </div>
      </div>
    </div>
  );
}
