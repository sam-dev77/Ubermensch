# Academic Certificate Verification System

## Overview

This is a comprehensive academic certificate verification system designed specifically for Jharkhand educational institutions. The platform combines blockchain technology, AI-powered OCR, and modern web technologies to provide secure, tamper-proof certificate verification. The system supports multiple verification methods including manual verification via institution codes and certificate numbers, as well as AI-powered document upload verification using OCR technology.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client-side is built with **React** and **TypeScript**, utilizing modern component patterns and state management. The UI framework is **shadcn/ui** with **Tailwind CSS** for styling, providing a consistent design system with proper theming support (light/dark modes). The application uses **Wouter** for client-side routing and **TanStack Query** for server state management and API caching.

**Key Frontend Decisions:**
- **Component Library**: shadcn/ui provides pre-built, accessible components that can be customized
- **Routing**: Wouter offers a lightweight alternative to React Router for simple routing needs
- **State Management**: TanStack Query handles server state, reducing complexity compared to global state solutions
- **Styling**: Tailwind CSS with CSS variables enables consistent theming and responsive design

### Backend Architecture
The server runs on **Express.js** with **TypeScript**, following a RESTful API design. Authentication is handled through **Passport.js** with local strategy and session-based authentication using **PostgreSQL** session storage. The architecture separates concerns into distinct service layers for blockchain operations and OCR processing.

**Key Backend Decisions:**
- **Framework**: Express.js provides flexibility and extensive middleware ecosystem
- **Authentication**: Session-based auth with Passport.js offers security without JWT complexity
- **API Design**: RESTful endpoints provide clear, predictable interfaces for frontend consumption
- **Service Layer**: Separated blockchain and OCR services enable independent scaling and testing

### Database Design
The system uses **PostgreSQL** as the primary database with **Drizzle ORM** for type-safe database operations. The schema includes entities for users, institutions, certificates, verification logs, and audit trails with proper relationships and constraints.

**Key Database Decisions:**
- **PostgreSQL**: Provides ACID compliance, JSON support, and excellent performance for complex queries
- **Drizzle ORM**: Offers type safety and better performance compared to heavier ORMs like Prisma
- **Schema Design**: Normalized structure with proper foreign key relationships ensures data integrity
- **Audit Logging**: Comprehensive logging enables compliance and forensic analysis

### Blockchain Integration
The system integrates with **Ethereum-compatible blockchains** using **Web3.js** for certificate hash storage and verification. Smart contracts handle certificate registration and verification, providing immutable proof of authenticity.

**Key Blockchain Decisions:**
- **Web3.js**: Standard library for Ethereum interaction with broad compatibility
- **Hash Storage**: Only certificate hashes are stored on-chain, maintaining privacy while ensuring integrity
- **Smart Contracts**: Custom contracts provide specific functionality for academic credentials
- **Network Flexibility**: Configuration supports various Ethereum-compatible networks

### AI/OCR Integration
**Tesseract.js** powers the OCR functionality, enabling automatic text extraction from uploaded certificate documents. The service includes intelligent parsing to extract relevant certificate information automatically.

**Key OCR Decisions:**
- **Tesseract.js**: Open-source solution provides good accuracy without external API dependencies
- **File Processing**: Supports multiple formats (PDF, JPG, PNG) with size and type validation
- **Data Extraction**: Pattern matching extracts structured data from unstructured OCR text
- **Error Handling**: Robust error handling ensures graceful degradation when OCR fails

### Security Architecture
The system implements multiple security layers including input validation using **Zod**, file upload restrictions, session management, and role-based access control. Password hashing uses Node.js crypto with salt for security.

**Key Security Decisions:**
- **Input Validation**: Zod provides runtime type checking and validation
- **Password Security**: Crypto module with salt provides secure password storage
- **File Upload Security**: Multer with type and size restrictions prevents malicious uploads
- **Session Security**: Secure session configuration with proper cookie settings

### Development and Build System
The project uses **Vite** for fast development and building, with **TypeScript** for type safety across the entire codebase. The monorepo structure separates client, server, and shared code with proper path mapping.

**Key Development Decisions:**
- **Vite**: Fast development server and optimized production builds
- **TypeScript**: Type safety reduces runtime errors and improves developer experience
- **Monorepo Structure**: Shared types and utilities between client and server reduce duplication
- **Path Mapping**: Clean import paths improve code organization and readability

## External Dependencies

### Core Runtime Dependencies
- **@neondatabase/serverless**: PostgreSQL database connection and query execution
- **drizzle-orm**: Type-safe ORM for database operations with PostgreSQL dialect
- **express**: Web framework for REST API server implementation
- **passport**: Authentication middleware with local strategy support
- **react**: Frontend framework for building the user interface
- **@tanstack/react-query**: Server state management and API caching

### UI and Styling
- **@radix-ui/react-***: Headless UI primitives for accessible component foundation
- **tailwindcss**: Utility-first CSS framework for responsive design
- **class-variance-authority**: Type-safe variant handling for component styling
- **lucide-react**: Consistent icon library with extensive icon collection

### Blockchain and Crypto
- **web3**: Ethereum blockchain interaction and smart contract communication
- **crypto**: Node.js built-in module for password hashing and security operations

### File Processing and AI
- **tesseract.js**: OCR text extraction from document images and PDFs
- **multer**: File upload handling with validation and security features

### Development Tools
- **vite**: Fast development server and optimized production build system
- **typescript**: Static type checking for enhanced developer experience
- **drizzle-kit**: Database migration and schema management tools
- **zod**: Runtime type validation and schema definition

### Session and Storage
- **connect-pg-simple**: PostgreSQL session store for persistent authentication
- **express-session**: Session management middleware for user authentication

### Routing and Navigation
- **wouter**: Lightweight client-side routing library for React applications