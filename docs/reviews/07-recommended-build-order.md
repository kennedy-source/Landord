# Recommended Build Order
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** BUILD-ORDER-001  
**Author:** Staff Software Engineer / Technical Lead

---

## Executive Summary

This document defines the recommended build order for the Rental Property Management SaaS Platform. The build order prioritizes features that generate immediate business value and revenue while establishing the technical foundation for future growth.

**Build Philosophy:** Revenue-First, Foundation-Second, Polish-Third

---

## 1. Build Order Principles

### 1.1 Revenue-First Principle

**Definition:** Build features that generate revenue first

**Rationale:**
- Validates product-market fit
- Generates cash flow
- Provides feedback loop
- Motivates team
- Attracts investors

**Revenue-Generating Features:**
1. Property management (enables onboarding)
2. Tenant management (enables onboarding)
3. Lease management (enables revenue)
4. Payment processing (generates revenue)
5. Subscription management (generates revenue)

### 1.2 Foundation-Second Principle

**Definition:** Build technical foundation after revenue features

**Rationale:**
- Foundation doesn't generate immediate revenue
- Foundation can be built incrementally
- Foundation can be refactored later
- Foundation should support revenue features

**Foundation Features:**
1. Authentication (required for everything)
2. Multi-tenancy (required for SaaS)
3. RBAC (required for security)
4. Monitoring (required for operations)
5. CI/CD (required for development)

### 1.3 Polish-Third Principle

**Definition:** Polish features after core functionality

**Rationale:**
- Polish doesn't generate revenue
- Polish can be added incrementally
- Polish should be based on user feedback
- Polish should be data-driven

**Polish Features:**
1. UI/UX improvements
2. Performance optimization
3. Advanced features
4. Nice-to-have features
5. Customizations

---

## 2. Critical Path Analysis

### 2.1 Critical Path

**Definition:** The sequence of features that must be built in order

**Critical Path:**
1. Infrastructure → Authentication → Multi-tenancy → RBAC → Property Management → Tenant Management → Lease Management → Invoice Generation → Payment Processing → Receipt Generation → Revenue

**Rationale:**
- Each feature depends on the previous
- Cannot skip any step
- Any delay delays revenue

### 2.2 Parallel Paths

**Definition:** Features that can be built in parallel

**Parallel Paths:**
1. **Path A:** Property Management → Building Management → Unit Management
2. **Path B:** Tenant Management → Lease Management → Invoice Management
3. **Path C:** Notification System → Email → SMS → Push
4. **Path D:** Mobile App → Authentication → Dashboard → Payment

**Rationale:**
- Independent features
- Can be built by different teams
- Reduces overall timeline

---

## 3. Recommended Build Order

### 3.1 Phase 1: Foundation (Weeks 1-4)

**Priority:** P0 (Critical)  
**Business Value:** None (Technical)  
**Revenue Impact:** None

**Build Order:**
1. **Infrastructure Setup** (Week 1)
   - Monorepo setup
   - CI/CD pipeline
   - AWS infrastructure
   - Development environment

2. **Database Schema** (Week 1-2)
   - Prisma schema
   - Database migrations
   - Seed data
   - Database testing

3. **Authentication System** (Week 2)
   - User registration
   - Email verification
   - Login with JWT
   - Refresh tokens
   - Password reset

4. **Multi-Tenancy Architecture** (Week 3)
   - Organization management
   - Tenant context
   - RLS policies
   - Tenant isolation testing

5. **RBAC System** (Week 3-4)
   - Role management
   - Permission management
   - Permission guards
   - RBAC testing

**Success Criteria:**
- All tests passing
- Authentication working
- Multi-tenancy verified
- RBAC working

### 3.2 Phase 2: Core Revenue Features (Weeks 5-12)

**Priority:** P0 (Critical)  
**Business Value:** High  
**Revenue Impact:** High

**Build Order:**
1. **Property Management** (Week 5-6)
   - Property CRUD
   - Building management
   - Unit management
   - Property photo upload
   - Property search

2. **Tenant Management** (Week 7-8)
   - Tenant CRUD
   - Tenant profile
   - Tenant assignment
   - Move-in/out tracking
   - Tenant communication

3. **Lease Management** (Week 9-10)
   - Lease creation
   - Lease templates
   - Lease terms
   - Lease status tracking
   - Lease expiry alerts

4. **Invoice Management** (Week 11)
   - Invoice generation
   - Manual invoices
   - Invoice templates
   - Invoice delivery
   - Invoice history

5. **Payment Processing** (Week 12)
   - M-Pesa integration
   - STK Push
   - Callback handling
   - Payment verification
   - Payment history

**Success Criteria:**
- Property management working
- Tenant management working
- Lease management working
- Invoice generation working
- Payment processing working

### 3.3 Phase 3: Revenue Supporting Features (Weeks 13-16)

**Priority:** P1 (High)  
**Business Value:** Medium  
**Revenue Impact:** Medium

**Build Order:**
1. **Receipt Generation** (Week 13)
   - Receipt generation
   - Receipt delivery
   - Receipt templates
   - Receipt history

2. **Payment Reconciliation** (Week 13-14)
   - Payment reconciliation
   - Payment allocation
   - Refund processing
   - Reconciliation reports

3. **Financial Reporting** (Week 15)
   - Income report
   - Expense report
   - Cashflow report
   - Payment report
   - Export functionality

4. **Subscription Management** (Week 16)
   - Subscription plans
   - Plan limits
   - Billing system
   - Payment processing for subscriptions

**Success Criteria:**
- Receipt generation working
- Reconciliation working
- Reports generating
- Subscriptions working

### 3.4 Phase 4: User Experience Features (Weeks 17-20)

**Priority:** P1 (High)  
**Business Value:** Medium  
**Revenue Impact:** Medium

**Build Order:**
1. **Maintenance Management** (Week 17-18)
   - Maintenance requests
   - Technician assignment
   - Status tracking
   - Photo upload
   - Cost tracking

2. **Notification System** (Week 18-19)
   - Email notifications
   - SMS notifications
   - Notification templates
   - Notification history
   - Notification preferences

3. **Admin Portal** (Week 19-20)
   - Organization management UI
   - User management UI
   - Subscription management UI
   - Analytics dashboard
   - Admin reports

**Success Criteria:**
- Maintenance working
- Notifications working
- Admin portal functional

### 3.5 Phase 5: Mobile App (Weeks 21-24)

**Priority:** P1 (High)  
**Business Value:** High  
**Revenue Impact:** High

**Build Order:**
1. **Mobile Foundation** (Week 21)
   - Flutter setup
   - Authentication
   - API client
   - State management
   - Navigation

2. **Mobile Core Features** (Week 22-23)
   - Dashboard
   - Payment screen
   - Payment history
   - Maintenance request
   - Maintenance status
   - Profile management

3. **Mobile Polish** (Week 24)
   - Push notifications
   - Offline support
   - Performance optimization
   - Testing
   - Deployment

**Success Criteria:**
- Mobile app functional
- Payment working
- Maintenance working
- Tests passing

### 3.6 Phase 6: Polish & Launch (Weeks 25-26)

**Priority:** P2 (Medium)  
**Business Value:** Low  
**Revenue Impact:** Low

**Build Order:**
1. **Testing & QA** (Week 25)
   - E2E testing
   - Load testing
   - Security testing
   - Bug fixes
   - Performance optimization

2. **Launch Preparation** (Week 26)
   - Production deployment
   - Monitoring setup
   - Alerting setup
   - Documentation
   - Support setup
   - Launch

**Success Criteria:**
- All tests passing
- Production deployed
- Monitoring working
- MVP launched

---

## 4. Feature Dependencies

### 4.1 Dependency Graph

```
Infrastructure
    ↓
Authentication
    ↓
Multi-Tenancy
    ↓
RBAC
    ↓
├─→ Property Management
│       ↓
│   Tenant Management
│       ↓
│   Lease Management
│       ↓
│   Invoice Management
│       ↓
│   Payment Processing
│       ↓
│   Receipt Generation
│       ↓
│   Revenue
│
├─→ Notification System (parallel)
│       ↓
│   User Experience
│
├─→ Maintenance Management (parallel)
│       ↓
│   User Experience
│
└─→ Mobile App (parallel)
        ↓
    User Experience
```

### 4.2 Dependency Table

| Feature | Depends On | Blocks |
|---------|------------|--------|
| Infrastructure | None | Authentication, Database |
| Authentication | Infrastructure | Multi-Tenancy, RBAC |
| Multi-Tenancy | Authentication | Property, Tenant, Lease |
| RBAC | Authentication | All features |
| Property Management | Multi-Tenancy, RBAC | Tenant, Lease |
| Tenant Management | Property Management | Lease |
| Lease Management | Tenant Management | Invoice |
| Invoice Management | Lease Management | Payment |
| Payment Processing | Invoice Management | Receipt |
| Receipt Generation | Payment Processing | Revenue |
| Notification System | Authentication | User Experience |
| Maintenance Management | Property Management | User Experience |
| Mobile App | Authentication | User Experience |

---

## 5. Build Order Justification

### 5.1 Why This Order?

**Revenue Generation:**
- Payment processing is the revenue engine
- Cannot process payments without invoices
- Cannot generate invoices without leases
- Cannot create leases without tenants
- Cannot assign tenants without properties

**Technical Foundation:**
- Authentication is required for everything
- Multi-tenancy is required for SaaS
- RBAC is required for security
- Cannot build features without foundation

**User Experience:**
- Notifications improve user experience
- Maintenance improves user experience
- Mobile app improves user experience
- Can be built in parallel with revenue features

### 5.2 Alternative Orders Considered

**Alternative 1: Mobile-First**
- **Rejected:** Mobile app doesn't generate revenue without backend
- **Risk:** Building mobile app before backend wastes time

**Alternative 2: Reporting-First**
- **Rejected:** Reporting doesn't generate revenue
- **Risk:** Building reporting before core features wastes time

**Alternative 3: Maintenance-First**
- **Rejected:** Maintenance doesn't generate revenue
- **Risk:** Building maintenance before core features wastes time

**Selected Order:** Revenue-First, Foundation-Second, Polish-Third

---

## 6. Build Order Risks

### 6.1 Risks

**Risk 1: Payment Integration Delays**
- **Impact:** Delays revenue generation
- **Mitigation:** Manual payment recording as fallback

**Risk 2: Mobile App Delays**
- **Impact:** Poor user experience
- **Mitigation:** Web app fully functional without mobile app

**Risk 3: Multi-Tenancy Complexity**
- **Impact:** Delays all features
- **Mitigation:** Start with single-tenant, add multi-tenancy later

**Risk 4: Scope Creep**
- **Impact:** Delays launch
- **Mitigation:** Strict scope management, MVP definition

### 6.2 Risk Mitigation

**Mitigation Strategies:**
1. **Buffer Time:** 20% buffer in estimates
2. **Parallel Development:** Build independent features in parallel
3. **Fallback Options:** Have fallbacks for critical features
4. **Regular Reviews:** Weekly reviews to identify risks
5. **Agile Approach:** Adjust plan based on learnings

---

## 7. Build Order Metrics

### 7.1 Progress Metrics

**Metrics to Track:**
- Features completed
- Features remaining
- Revenue-generating features completed
- Foundation features completed
- Polish features completed

**Progress Calculation:**
- % Complete = Features Completed / Total Features
- Revenue Progress = Revenue Features Completed / Total Revenue Features

### 7.2 Milestone Metrics

**Milestones:**
- **Milestone 1:** Foundation Complete (Week 4)
- **Milestone 2:** Core Revenue Features Complete (Week 12)
- **Milestone 3:** Revenue Supporting Features Complete (Week 16)
- **Milestone 4:** User Experience Features Complete (Week 20)
- **Milestone 5:** Mobile App Complete (Week 24)
- **Milestone 6:** MVP Launch (Week 26)

**Milestone Criteria:**
- All features in phase complete
- All tests passing
- Quality gates met

---

## 8. Build Order Adjustments

### 8.1 Adjustment Triggers

**Triggers for Adjustment:**
- Feature takes longer than estimated
- Feature is more complex than expected
- Team member unavailable
- External dependency delay
- Market change

### 8.2 Adjustment Process

**Process:**
1. Identify trigger
2. Assess impact
3. Propose adjustment
4. Get approval
5. Update plan
6. Communicate to team

**Adjustment Options:**
- Reorder features
- Add/remove features
- Extend timeline
- Add resources
- Reduce scope

---

## 9. Conclusion

This recommended build order provides a clear, revenue-focused approach to building the MVP. The order ensures:

- **Revenue First:** Features that generate revenue are built first
- **Foundation Second:** Technical foundation is built after revenue features
- **Polish Third:** Polish is added after core functionality
- **Parallel Development:** Independent features are built in parallel
- **Risk Mitigation:** Fallback options and buffer time

The build order is designed to launch a functional, revenue-generating MVP in 6 months, with a focus on validating product-market fit and generating cash flow as early as possible.

---

## Approval

**Tech Lead:** _________________  
**Product Owner:** _________________  
**CTO:** _________________  
**Date:** _________________
