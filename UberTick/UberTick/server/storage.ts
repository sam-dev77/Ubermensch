import { users, institutions, certificates, verificationLogs, auditLogs, type User, type InsertUser, type Institution, type InsertInstitution, type Certificate, type InsertCertificate, type VerificationLog, type InsertVerificationLog, type AuditLog, type InsertAuditLog } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, ilike, sql, count } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;

  // Institution operations
  getInstitution(id: string): Promise<Institution | undefined>;
  getInstitutionByCode(code: string): Promise<Institution | undefined>;
  getAllInstitutions(): Promise<Institution[]>;
  createInstitution(institution: InsertInstitution): Promise<Institution>;
  updateInstitution(id: string, updates: Partial<Institution>): Promise<Institution>;

  // Certificate operations
  getCertificate(id: string): Promise<Certificate | undefined>;
  getCertificateByNumber(certificateNumber: string): Promise<Certificate | undefined>;
  getCertificatesByInstitution(institutionId: string, page?: number, limit?: number): Promise<{ certificates: Certificate[], total: number }>;
  createCertificate(certificate: InsertCertificate): Promise<Certificate>;
  updateCertificate(id: string, updates: Partial<Certificate>): Promise<Certificate>;
  searchCertificates(query: string, institutionId?: string): Promise<Certificate[]>;

  // Verification operations
  createVerificationLog(log: InsertVerificationLog): Promise<VerificationLog>;
  getVerificationLogs(page?: number, limit?: number): Promise<{ logs: VerificationLog[], total: number }>;
  getVerificationLogsByCertificate(certificateId: string): Promise<VerificationLog[]>;

  // Audit operations
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(page?: number, limit?: number): Promise<{ logs: AuditLog[], total: number }>;

  // Analytics
  getSystemMetrics(): Promise<{
    totalVerifications: number;
    fraudAttempts: number;
    activeInstitutions: number;
    successRate: number;
  }>;

  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByUsername(email: string): Promise<User | undefined> {
    // For this system, username is the email
    return this.getUserByEmail(email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

  async getInstitution(id: string): Promise<Institution | undefined> {
    const [institution] = await db.select().from(institutions).where(eq(institutions.id, id));
    return institution || undefined;
  }

  async getInstitutionByCode(code: string): Promise<Institution | undefined> {
    const [institution] = await db.select().from(institutions).where(eq(institutions.code, code));
    return institution || undefined;
  }

  async getAllInstitutions(): Promise<Institution[]> {
    return await db.select().from(institutions).orderBy(institutions.name);
  }

  async createInstitution(insertInstitution: InsertInstitution): Promise<Institution> {
    const [institution] = await db.insert(institutions).values(insertInstitution).returning();
    return institution;
  }

  async updateInstitution(id: string, updates: Partial<Institution>): Promise<Institution> {
    const [institution] = await db.update(institutions).set(updates).where(eq(institutions.id, id)).returning();
    return institution;
  }

  async getCertificate(id: string): Promise<Certificate | undefined> {
    const [certificate] = await db.select().from(certificates).where(eq(certificates.id, id));
    return certificate || undefined;
  }

  async getCertificateByNumber(certificateNumber: string): Promise<Certificate | undefined> {
    const [certificate] = await db.select().from(certificates).where(eq(certificates.certificateNumber, certificateNumber));
    return certificate || undefined;
  }

  async getCertificatesByInstitution(institutionId: string, page = 1, limit = 10): Promise<{ certificates: Certificate[], total: number }> {
    const offset = (page - 1) * limit;
    
    const [certificatesResult, totalResult] = await Promise.all([
      db.select()
        .from(certificates)
        .where(eq(certificates.institutionId, institutionId))
        .orderBy(desc(certificates.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() })
        .from(certificates)
        .where(eq(certificates.institutionId, institutionId))
    ]);

    return {
      certificates: certificatesResult,
      total: totalResult[0].count
    };
  }

  async createCertificate(insertCertificate: InsertCertificate): Promise<Certificate> {
    // Generate hash value for the certificate
    const hashData = `${insertCertificate.certificateNumber}-${insertCertificate.studentName}-${insertCertificate.degreeName}-${insertCertificate.issueDate}`;
    const crypto = await import('crypto');
    const hashValue = crypto.createHash('sha256').update(hashData).digest('hex');

    const [certificate] = await db.insert(certificates).values({
      ...insertCertificate,
      hashValue
    }).returning();
    
    return certificate;
  }

  async updateCertificate(id: string, updates: Partial<Certificate>): Promise<Certificate> {
    const [certificate] = await db.update(certificates).set(updates).where(eq(certificates.id, id)).returning();
    return certificate;
  }

  async searchCertificates(query: string, institutionId?: string): Promise<Certificate[]> {
    let queryBuilder = db.select().from(certificates);
    
    const conditions = [
      ilike(certificates.studentName, `%${query}%`),
      ilike(certificates.certificateNumber, `%${query}%`),
      ilike(certificates.degreeName, `%${query}%`)
    ];

    if (institutionId) {
      conditions.push(eq(certificates.institutionId, institutionId));
    }

    return await queryBuilder.where(and(...conditions)).limit(20);
  }

  async createVerificationLog(insertLog: InsertVerificationLog): Promise<VerificationLog> {
    const [log] = await db.insert(verificationLogs).values(insertLog).returning();
    return log;
  }

  async getVerificationLogs(page = 1, limit = 10): Promise<{ logs: VerificationLog[], total: number }> {
    const offset = (page - 1) * limit;
    
    const [logsResult, totalResult] = await Promise.all([
      db.select()
        .from(verificationLogs)
        .orderBy(desc(verificationLogs.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() }).from(verificationLogs)
    ]);

    return {
      logs: logsResult,
      total: totalResult[0].count
    };
  }

  async getVerificationLogsByCertificate(certificateId: string): Promise<VerificationLog[]> {
    return await db.select()
      .from(verificationLogs)
      .where(eq(verificationLogs.certificateId, certificateId))
      .orderBy(desc(verificationLogs.createdAt));
  }

  async createAuditLog(insertLog: InsertAuditLog): Promise<AuditLog> {
    const [log] = await db.insert(auditLogs).values(insertLog).returning();
    return log;
  }

  async getAuditLogs(page = 1, limit = 10): Promise<{ logs: AuditLog[], total: number }> {
    const offset = (page - 1) * limit;
    
    const [logsResult, totalResult] = await Promise.all([
      db.select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() }).from(auditLogs)
    ]);

    return {
      logs: logsResult,
      total: totalResult[0].count
    };
  }

  async getSystemMetrics(): Promise<{
    totalVerifications: number;
    fraudAttempts: number;
    activeInstitutions: number;
    successRate: number;
  }> {
    const [
      totalVerifications,
      fraudAttempts,
      activeInstitutions,
      successfulVerifications
    ] = await Promise.all([
      db.select({ count: count() }).from(verificationLogs),
      db.select({ count: count() }).from(verificationLogs).where(eq(verificationLogs.isSuccessful, false)),
      db.select({ count: count() }).from(institutions).where(eq(institutions.isVerified, true)),
      db.select({ count: count() }).from(verificationLogs).where(eq(verificationLogs.isSuccessful, true))
    ]);

    const totalVer = totalVerifications[0].count;
    const successfulVer = successfulVerifications[0].count;
    const successRate = totalVer > 0 ? (successfulVer / totalVer) * 100 : 0;

    return {
      totalVerifications: totalVer,
      fraudAttempts: fraudAttempts[0].count,
      activeInstitutions: activeInstitutions[0].count,
      successRate: Math.round(successRate * 10) / 10
    };
  }
}

export const storage = new DatabaseStorage();
