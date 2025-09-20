import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { z } from "zod";
import { insertCertificateSchema, insertInstitutionSchema, insertVerificationLogSchema } from "@shared/schema";
import { blockchainService } from "./services/blockchainService";
import { ocrService } from "./services/ocrService";
import multer from "multer";

const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, JPG, and PNG files are allowed.'));
    }
  }
});

// Validation schemas
const manualVerificationSchema = z.object({
  institutionCode: z.string().min(1, "Institution code is required"),
  certificateNumber: z.string().min(1, "Certificate number is required"),
  studentName: z.string().optional(),
  issueYear: z.string().optional()
});

const bulkUploadSchema = z.object({
  certificates: z.array(insertCertificateSchema.extend({
    institutionCode: z.string()
  }))
});

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  // Public verification endpoints
  app.post("/api/certificates/verify", async (req: Request, res: Response) => {
    try {
      const validation = manualVerificationSchema.parse(req.body);
      const { institutionCode, certificateNumber, studentName } = validation;

      // Get institution by code
      const institution = await storage.getInstitutionByCode(institutionCode);
      if (!institution) {
        return res.status(404).json({ 
          success: false, 
          message: "Institution not found",
          details: ["Invalid institution code"]
        });
      }

      // Get certificate by number
      const certificate = await storage.getCertificateByNumber(certificateNumber);
      if (!certificate || certificate.institutionId !== institution.id) {
        // Log failed verification
        await storage.createVerificationLog({
          certificateId: null,
          verifierId: req.user?.id || null,
          verificationMethod: "manual",
          isSuccessful: false,
          verificationDetails: { reason: "Certificate not found", query: validation },
          ipAddress: req.ip
        });

        return res.status(404).json({
          success: false,
          message: "Certificate not found",
          details: ["Certificate number does not exist for this institution"]
        });
      }

      // Additional validation if student name provided
      if (studentName && certificate.studentName.toLowerCase() !== studentName.toLowerCase()) {
        await storage.createVerificationLog({
          certificateId: certificate.id,
          verifierId: req.user?.id || null,
          verificationMethod: "manual",
          isSuccessful: false,
          verificationDetails: { reason: "Name mismatch", query: validation },
          ipAddress: req.ip
        });

        return res.status(400).json({
          success: false,
          message: "Certificate details do not match",
          details: ["Student name does not match certificate records"]
        });
      }

      // Blockchain verification
      let blockchainVerified = false;
      let blockchainError = null;
      try {
        if (certificate.blockchainTxHash) {
          blockchainVerified = await blockchainService.verifyCertificateHash(
            certificate.hashValue, 
            certificate.blockchainTxHash
          );
        }
      } catch (error: any) {
        blockchainError = error.message;
      }

      // Log successful verification
      await storage.createVerificationLog({
        certificateId: certificate.id,
        verifierId: req.user?.id || null,
        verificationMethod: "manual",
        isSuccessful: true,
        verificationDetails: { 
          blockchainVerified,
          blockchainError,
          query: validation 
        },
        ipAddress: req.ip
      });

      res.json({
        success: true,
        certificate: {
          ...certificate,
          institution: institution
        },
        verification: {
          databaseVerified: true,
          blockchainVerified,
          blockchainError,
          ocrVerified: null // Not applicable for manual verification
        }
      });

    } catch (error: any) {
      console.error("Verification error:", error);
      res.status(400).json({ 
        success: false, 
        message: error.message || "Verification failed",
        details: [error.message]
      });
    }
  });

  app.post("/api/certificates/upload-verify", upload.single('certificate'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ 
          success: false, 
          message: "No file uploaded",
          details: ["Please select a certificate file to upload"]
        });
      }

      // Extract text using OCR
      const extractedText = await ocrService.extractTextFromFile(req.file.path);
      const extractedData = ocrService.parseExtractedText(extractedText);

      if (!extractedData.certificateNumber) {
        return res.status(400).json({
          success: false,
          message: "Could not extract certificate details from file",
          details: ["Certificate number not found in the document"]
        });
      }

      // Find certificate in database
      const certificate = await storage.getCertificateByNumber(extractedData.certificateNumber);
      if (!certificate) {
        await storage.createVerificationLog({
          certificateId: null,
          verifierId: req.user?.id || null,
          verificationMethod: "file_upload",
          isSuccessful: false,
          verificationDetails: { 
            reason: "Certificate not found", 
            extractedData,
            extractedText 
          },
          ipAddress: req.ip
        });

        return res.status(404).json({
          success: false,
          message: "Certificate not found in database",
          details: ["The certificate number extracted from the file does not exist in our records"]
        });
      }

      // Get institution details
      const institution = await storage.getInstitution(certificate.institutionId);

      // Verify extracted data against database
      const discrepancies = [];
      if (extractedData.studentName && 
          !extractedData.studentName.toLowerCase().includes(certificate.studentName.toLowerCase())) {
        discrepancies.push("Student name mismatch");
      }
      if (extractedData.degreeName && 
          !extractedData.degreeName.toLowerCase().includes(certificate.degreeName.toLowerCase())) {
        discrepancies.push("Degree name mismatch");
      }

      // Blockchain verification
      let blockchainVerified = false;
      let blockchainError = null;
      try {
        if (certificate.blockchainTxHash) {
          blockchainVerified = await blockchainService.verifyCertificateHash(
            certificate.hashValue, 
            certificate.blockchainTxHash
          );
        }
      } catch (error: any) {
        blockchainError = error.message;
      }

      const isSuccessful = discrepancies.length === 0;

      // Log verification attempt
      await storage.createVerificationLog({
        certificateId: certificate.id,
        verifierId: req.user?.id || null,
        verificationMethod: "file_upload",
        isSuccessful,
        verificationDetails: { 
          extractedData,
          discrepancies,
          blockchainVerified,
          blockchainError 
        },
        ipAddress: req.ip
      });

      res.json({
        success: isSuccessful,
        message: isSuccessful ? "Certificate verified successfully" : "Certificate verification failed",
        certificate: isSuccessful ? { ...certificate, institution } : null,
        verification: {
          databaseVerified: true,
          blockchainVerified,
          blockchainError,
          ocrVerified: isSuccessful,
          extractedData,
          discrepancies
        }
      });

    } catch (error: any) {
      console.error("Upload verification error:", error);
      res.status(500).json({ 
        success: false, 
        message: "File processing failed",
        details: [error.message]
      });
    }
  });

  // Institution admin endpoints (protected)
  app.post("/api/certificates", async (req: Request, res: Response) => {
    if (!req.isAuthenticated() || (req.user?.role !== 'institution_admin' && req.user?.role !== 'admin')) {
      return res.status(403).json({ message: "Access denied" });
    }

    try {
      const validation = insertCertificateSchema.parse(req.body);
      
      // For institution admin, ensure they can only add certificates for their institution
      let institutionId = validation.institutionId;
      if (req.user?.role === 'institution_admin') {
        if (!req.user.institutionId) {
          return res.status(400).json({ message: "Institution admin not associated with any institution" });
        }
        institutionId = req.user.institutionId;
      }

      const certificate = await storage.createCertificate({
        ...validation,
        institutionId
      });

      // Add to blockchain
      try {
        const txHash = await blockchainService.addCertificateHash(certificate.hashValue);
        await storage.updateCertificate(certificate.id, { blockchainTxHash: txHash });
        certificate.blockchainTxHash = txHash;
      } catch (error: any) {
        console.error("Blockchain error:", error);
        // Continue without blockchain - certificate is still valid
      }

      // Log audit
      await storage.createAuditLog({
        userId: req.user.id,
        action: "CREATE",
        resourceType: "certificate",
        resourceId: certificate.id,
        details: { certificateNumber: certificate.certificateNumber }
      });

      res.status(201).json(certificate);
    } catch (error: any) {
      console.error("Certificate creation error:", error);
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/certificates/bulk", async (req: Request, res: Response) => {
    if (!req.isAuthenticated() || (req.user?.role !== 'institution_admin' && req.user?.role !== 'admin')) {
      return res.status(403).json({ message: "Access denied" });
    }

    try {
      const validation = bulkUploadSchema.parse(req.body);
      const results = { success: 0, errors: [] as any[] };
      
      for (const certData of validation.certificates) {
        try {
          // Get institution by code
          const institution = await storage.getInstitutionByCode(certData.institutionCode);
          if (!institution) {
            results.errors.push({
              certificateNumber: certData.certificateNumber,
              error: `Institution with code ${certData.institutionCode} not found`
            });
            continue;
          }

          // For institution admin, verify they can only add to their institution
          if (req.user?.role === 'institution_admin' && req.user.institutionId !== institution.id) {
            results.errors.push({
              certificateNumber: certData.certificateNumber,
              error: "Cannot add certificate for different institution"
            });
            continue;
          }

          const { institutionCode, ...certificateData } = certData;
          const certificate = await storage.createCertificate({
            ...certificateData,
            institutionId: institution.id
          });

          // Add to blockchain
          try {
            const txHash = await blockchainService.addCertificateHash(certificate.hashValue);
            await storage.updateCertificate(certificate.id, { blockchainTxHash: txHash });
          } catch (error) {
            console.error("Blockchain error for certificate:", certificate.id, error);
          }

          results.success++;
        } catch (error: any) {
          results.errors.push({
            certificateNumber: certData.certificateNumber,
            error: error.message
          });
        }
      }

      // Log audit
      await storage.createAuditLog({
        userId: req.user.id,
        action: "BULK_CREATE",
        resourceType: "certificate",
        resourceId: null,
        details: { total: validation.certificates.length, success: results.success, errors: results.errors.length }
      });

      res.json(results);
    } catch (error: any) {
      console.error("Bulk upload error:", error);
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/certificates", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      
      let institutionId: string | undefined;
      if (req.user?.role === 'institution_admin') {
        if (!req.user.institutionId) {
          return res.status(400).json({ message: "Institution admin not associated with any institution" });
        }
        institutionId = req.user.institutionId;
      }

      const result = institutionId 
        ? await storage.getCertificatesByInstitution(institutionId, page, limit)
        : { certificates: [], total: 0 }; // Super admin would need different implementation

      res.json(result);
    } catch (error: any) {
      console.error("Get certificates error:", error);
      res.status(500).json({ message: "Failed to fetch certificates" });
    }
  });

  // Super admin endpoints
  app.get("/api/admin/analytics", async (req: Request, res: Response) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') {
      return res.status(403).json({ message: "Access denied" });
    }

    try {
      const metrics = await storage.getSystemMetrics();
      const institutions = await storage.getAllInstitutions();
      const { logs: recentLogs } = await storage.getAuditLogs(1, 10);

      res.json({
        metrics,
        institutions: institutions.length,
        institutionsByType: {
          universities: institutions.filter(i => i.name.toLowerCase().includes('university')).length,
          colleges: institutions.filter(i => i.name.toLowerCase().includes('college')).length,
          technical: institutions.filter(i => i.name.toLowerCase().includes('institute')).length
        },
        recentActivity: recentLogs
      });
    } catch (error: any) {
      console.error("Analytics error:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.get("/api/admin/institutions", async (req: Request, res: Response) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') {
      return res.status(403).json({ message: "Access denied" });
    }

    try {
      const institutions = await storage.getAllInstitutions();
      res.json(institutions);
    } catch (error: any) {
      console.error("Get institutions error:", error);
      res.status(500).json({ message: "Failed to fetch institutions" });
    }
  });

  app.post("/api/admin/institutions", async (req: Request, res: Response) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') {
      return res.status(403).json({ message: "Access denied" });
    }

    try {
      const validation = insertInstitutionSchema.parse(req.body);
      const institution = await storage.createInstitution(validation);

      await storage.createAuditLog({
        userId: req.user.id,
        action: "CREATE",
        resourceType: "institution",
        resourceId: institution.id,
        details: { institutionName: institution.name, code: institution.code }
      });

      res.status(201).json(institution);
    } catch (error: any) {
      console.error("Create institution error:", error);
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/verification-history", async (req: Request, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      
      const result = await storage.getVerificationLogs(page, limit);
      res.json(result);
    } catch (error: any) {
      console.error("Get verification history error:", error);
      res.status(500).json({ message: "Failed to fetch verification history" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
