# MVP Scope Definition
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** MVP-SCOPE-001  
**Author:** Staff Software Engineer / Technical Lead

---

## Executive Summary

This document defines the Minimum Viable Product (MVP) scope for the Rental Property Management SaaS Platform. The MVP focuses on features that generate immediate business value and revenue while laying the foundation for future growth.

**MVP Duration:** 6 months  
**Target Launch:** Kenya only  
**Target Users:** 100 landlords, 1,000 tenants

---

## 1. MVP Principles

### 1.1 MVP Definition

**MVP is NOT:**
- A prototype
- A demo
- A proof of concept
- A half-baked product

**MVP IS:**
- A complete, functional product
- Focused on core value proposition
- Ready for paying customers
- Foundation for future growth

### 1.2 MVP Goals

**Business Goals:**
- Generate revenue from day 1
- Validate product-market fit
- Establish customer base
- Gather feedback for iteration

**Technical Goals:**
- Stable, reliable platform
- Secure and compliant
- Scalable foundation
- Maintainable codebase

### 1.3 MVP Constraints

**Time:** 6 months  
**Budget:** $1.6M  
**Team:** 15 developers  
**Scope:** Kenya only  
**Features:** Core features only

---

## 2. MVP Inclusions

### 2.1 Must-Have Features (P0)

#### Authentication & Authorization
- User registration with email verification
- Email/password login
- JWT authentication (access + refresh tokens)
- Password reset via email
- RBAC with 4 roles (Landlord, Property Manager, Accountant, Tenant)
- Permission-based access control
- Multi-tenancy with organization isolation

#### Property Management
- Property CRUD (create, read, update, delete)
- Building management
- Unit management
- Property photo upload
- Occupancy tracking
- Property search and filtering

#### Tenant Management
- Tenant CRUD
- Tenant profile management
- Tenant assignment to units
- Move-in/move-out tracking
- Tenant payment history
- Tenant communication

#### Lease Management
- Lease creation with templates
- Lease terms (duration, rent, deposit)
- Lease document upload
- Lease status tracking
- Lease expiry alerts
- Basic lease renewal

#### Financial Management
- Automated invoice generation
- Manual invoice creation
- Invoice delivery (email, SMS)
- Payment processing (M-Pesa only)
- Payment verification
- Receipt generation
- Payment history
- Basic reporting (income, expenses, cashflow)

#### Maintenance Management
- Maintenance request creation
- Request status tracking
- Technician assignment
- Priority levels
- Photo upload
- Status notifications

#### Notifications
- Email notifications
- SMS notifications (via Africa's Talking)
- Push notifications (mobile)
- Notification templates
- Notification history

#### Mobile App (Tenant Only)
- Login/logout
- View rent amount and due date
- Pay rent via M-Pesa
- View payment history
- Submit maintenance request
- View maintenance status
- View notices
- Profile management

#### Reporting
- Occupancy report
- Income report
- Expense report
- Cashflow report
- Payment report
- Export to PDF/Excel

#### Admin Features
- Organization management
- User management
- Subscription management
- Basic analytics dashboard

### 2.2 Should-Have Features (P1)

#### Enhanced Financial Management
- Late fee calculation
- Late fee automation
- Payment reminders
- Proration for mid-month move-ins
- Recurring billing automation

#### Enhanced Maintenance
- Maintenance cost tracking
- Vendor management
- Preventive maintenance scheduling
- Maintenance analytics

#### Enhanced Reporting
- Custom report builder
- Advanced analytics
- Property performance metrics
- Trend analysis

#### Web App Enhancements
- Bulk operations
- Advanced search
- Custom fields
- Document templates
- Calendar integration

#### Mobile App Enhancements
- Offline support
- Biometric authentication
- Dark mode
- Multi-language support

---

## 3. MVP Exclusions

### 3.1 Out of Scope for MVP

**Features Deferred to MVP+1:**
- Multi-country support (Kenya only in MVP)
- Multiple payment providers (M-Pesa only in MVP)
- Landlord mobile app (tenant app only in MVP)
- Double-entry accounting
- Tax management
- Multi-currency support
- Bank reconciliation
- Financial statements (balance sheet, income statement)
- Lease e-signature
- Advanced lease renewal workflow
- Deposit management
- Lead management
- Tenant application workflow
- Move-in/out checklists
- Property inspections
- Roommate management
- Utility tracking
- Notice board
- Emergency contact system
- Feedback system
- Payment plans
- Credit/debit notes
- Dunning management
- Collection agency integration
- API for third-party integrations
- White-label branding
- Custom integrations
- On-premise deployment
- Advanced security features (enterprise)
- Multi-region deployment

---

## 4. MVP Technical Scope

### 4.1 Technical Stack

**Backend:**
- NestJS
- TypeScript
- PostgreSQL 15
- Prisma ORM
- Redis
- BullMQ
- S3-compatible storage

**Frontend:**
- Next.js 14
- React 18
- TypeScript
- TailwindCSS
- ShadCN UI

**Mobile:**
- Flutter 3.x
- Dart

**Infrastructure:**
- AWS (eu-central-1)
- Docker
- Kubernetes (optional)
- Terraform

**Monitoring:**
- Prometheus
- Grafana
- Sentry
- ELK Stack

### 4.2 Infrastructure Scope

**AWS Services:**
- EC2 (application servers)
- RDS PostgreSQL (database)
- ElastiCache Redis (cache)
- S3 (file storage)
- ALB (load balancer)
- CloudFront (CDN)
- Route 53 (DNS)
- CloudWatch (monitoring)
- Secrets Manager (secrets)

**High Availability:**
- Multi-AZ deployment
- Read replicas (1)
- Auto-scaling groups
- Load balancing

**Disaster Recovery:**
- Daily backups
- Point-in-time recovery
- Cross-region snapshot replication

---

## 5. MVP Success Criteria

### 5.1 Technical Success Criteria

**Performance:**
- API response time < 200ms (p95)
- Page load time < 2 seconds
- Mobile app load time < 3 seconds
- 99.9% uptime

**Security:**
- No critical vulnerabilities
- All security tests passing
- Penetration test passed
- Security audit passed

**Quality:**
- Code coverage > 80%
- All tests passing
- No critical bugs
- Linter passing

### 5.2 Business Success Criteria

**User Acquisition:**
- 100 active landlords
- 1,000 tenant users
- 50% conversion from free to paid

**Revenue:**
- $5,925 MRR
- $71,100 ARR
- < 5% churn rate

**Customer Satisfaction:**
- NPS > 40
- Customer satisfaction > 4.5/5
- Support response time < 4 hours

---

## 6. MVP Phasing

 Phase 1 (Months 1-2): Foundation
- Authentication system
- Multi-tenancy architecture
- Database schema
- Basic property management

**Phase 2 (Months 3-4): Core Features**
- Tenant management
- Lease management
- Financial management
- Payment processing (M-Pesa)

**Phase 3 (Months 5-6): Polish & Launch**
- Maintenance management
- Notifications
- Reporting
- Mobile app
- Testing and QA
- Launch preparation

---

## 7. MVP Risk Mitigation

### 7.1 Technical Risks

**Risk:** Payment provider integration fails  
**Mitigation:** Manual payment recording as fallback

**Risk:** Database performance issues  
**Mitigation:** Read replicas, connection pooling, monitoring

**Risk:** Multi-tenancy data leak  
**Mitigation:** RLS + application-level checks, security testing

### 7.2 Business Risks

**Risk:** Low market adoption  
**Mitigation:** Free tier, aggressive marketing, partnerships

**Risk:** Churn rate too high  
**Mitigation:** Excellent onboarding, customer success

**Risk:** Payment provider regulatory issues  
**Mitigation:** Monitor regulatory environment, legal counsel

---

## 8. MVP Post-Launch Roadmap

### 8.1 MVP+1 (Months 7-9)

**Features:**
- Multi-country support (Uganda, Tanzania)
- Multiple payment providers (MTN, Airtel)
- Landlord mobile app
- Double-entry accounting
- Tax management
- Multi-currency support

**Target:**
- 500 landlords
- 10,000 tenants
- $27,680 MRR

### 8.2 MVP+2 (Months 10-12)

**Features:**
- Bank reconciliation
- Financial statements
- Advanced lease management
- Deposit management
- Lead management
- Tenant application workflow

**Target:**
- 2,000 landlords
- 50,000 tenants
- $84,150 MRR

---

## 9. MVP Budget

### 9.1 Development Budget

**Team:** 15 developers × 6 months × $10,000/month = $900,000

**Infrastructure:** $100,000 (6 months)

**Tools & Services:** $50,000 (6 months

**Total Development:** $1,050,000

### 9.2 Launch Budget

**Marketing:** $50,000

**Support:** $20,000

**Legal:** $30,000

**Contingency:** $50,000

**Total Launch:** $150,000

### 9.3 Total MVP Budget

**Total:** $1,200,000

**Runway:** 18 months with current funding

---

## 10. Conclusion

This MVP scope definition provides a clear, focused scope for the initial product launch. The MVP includes:

- **Core Features:** Features that generate immediate revenue
- **Technical Foundation:** Scalable, secure, maintainable architecture
- **Market Validation:** Proof of product-market fit
- **Growth Foundation:** Foundation for future expansion

The MVP is designed to launch in 6 months with a focus on the Kenyan market, then expand to other East African countries based on learnings and feedback.

---

## Approval

**Product Manager:** _________________  
**CTO:** _________________  
**CEO:** _________________  
**Date:** _________________
