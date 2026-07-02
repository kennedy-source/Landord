# UI/UX Design System
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** UX-DESIGN-001

---

## 1. Design Philosophy

### 1.1 Design Principles

- **Clarity:** Clear visual hierarchy and intuitive navigation
- **Efficiency:** Minimize clicks to complete common tasks
- **Consistency:** Unified design language across all interfaces
- **Accessibility:** WCAG 2.1 AA compliance
- **Mobile-First:** Optimized for mobile devices
- **Professional:** Enterprise-grade aesthetic
- **Trust:** Convey reliability and security

### 1.2 Brand Personality

- **Professional:** Reliable, trustworthy
- **Modern:** Clean, contemporary
- **Approachable:** Friendly, not intimidating
- **Efficient:** Fast, streamlined

---

## 2. Color System

### 2.1 Primary Colors

```css
/* Primary Brand Color */
--color-primary-50: #E3F2FD;
--color-primary-100: #BBDEFB;
--color-primary-200: #90CAF9;
--color-primary-300: #64B5F6;
--color-primary-400: #42A5F5;
--color-primary-500: #2196F3;  /* Main brand color */
--color-primary-600: #1E88E5;
--color-primary-700: #1976D2;
--color-primary-800: #1565C0;
--color-primary-900: #0D47A1;
```

### 2.2 Secondary Colors

```css
/* Secondary Brand Color */
--color-secondary-50: #F3E5F5;
--color-secondary-100: #E1BEE7;
--color-secondary-200: #CE93D8;
--color-secondary-300: #BA68C8;
--color-secondary-400: #AB47BC;
--color-secondary-500: #9C27B0;  /* Secondary brand color */
--color-secondary-600: #8E24AA;
--color-secondary-700: #7B1FA2;
--color-secondary-800: #6A1B9A;
--color-secondary-900: #4A148C;
```

### 2.3 Semantic Colors

```css
/* Success */
--color-success-50: #E8F5E9;
--color-success-100: #C8E6C9;
--color-success-500: #4CAF50;
--color-success-700: #388E3C;

/* Warning */
--color-warning-50: #FFF3E0;
--color-warning-100: #FFE0B2;
--color-warning-500: #FF9800;
--color-warning-700: #F57C00;

/* Error */
--color-error-50: #FFEBEE;
--color-error-100: #FFCDD2;
--color-error-500: #F44336;
--color-error-700: #D32F2F;

/* Info */
--color-info-50: #E3F2FD;
--color-info-100: #BBDEFB;
--color-info-500: #2196F3;
--color-info-700: #1976D2;
```

### 2.4 Neutral Colors

```css
/* Gray Scale */
--color-gray-50: #FAFAFA;
--color-gray-100: #F5F5F5;
--color-gray-200: #EEEEEE;
--color-gray-300: #E0E0E0;
--color-gray-400: #BDBDBD;
--color-gray-500: #9E9E9E;
--color-gray-600: #757575;
--color-gray-700: #616161;
--color-gray-800: #424242;
--color-gray-900: #212121;
```

---

## 3. Typography System

### 3.1 Font Family

```css
/* Primary Font */
--font-family-base: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

/* Monospace Font */
--font-family-mono: 'JetBrains Mono', 'Fira Code', monospace;
```

### 3.2 Font Scale

```css
/* Font Sizes */
--font-size-xs: 0.75rem;    /* 12px */
--font-size-sm: 0.875rem;   /* 14px */
--font-size-base: 1rem;    /* 16px */
--font-size-lg: 1.125rem;  /* 18px */
--font-size-xl: 1.25rem;   /* 20px */
--font-size-2xl: 1.5rem;   /* 24px */
--font-size-3xl: 1.875rem; /* 30px */
--font-size-4xl: 2.25rem;  /* 36px */
--font-size-5xl: 3rem;     /* 48px */

/* Font Weights */
--font-weight-light: 300;
--font-weight-normal: 400;
--font-weight-medium: 500;
--font-weight-semibold: 600;
--font-weight-bold: 700;

/* Line Heights */
--line-height-tight: 1.25;
--line-height-normal: 1.5;
--line-height-relaxed: 1.75;
```

### 3.3 Typography Scale

| Scale | Size | Weight | Line Height | Usage |
|-------|------|--------|-------------|-------|
| H1 | 2.25rem (36px) | Bold (700) | 1.25 | Page titles |
| H2 | 1.875rem (30px) | Semibold (600) | 1.25 | Section titles |
| H3 | 1.5rem (24px) | Semibold (600) | 1.25 | Subsection titles |
| H4 | 1.25rem (20px) | Medium (500) | 1.5 | Card titles |
| H5 | 1.125rem (18px) | Medium (500) | 1.5 | Small titles |
| Body Large | 1.125rem (18px) | Normal (400) | 1.5 | Lead text |
| Body Base | 1rem (16px) | Normal (400) | 1.5 | Body text |
| Body Small | 0.875rem (14px) | Normal (400) | 1.5 | Captions |
| Caption | 0.75rem (12px) | Normal (400) | 1.5 | Labels |

---

## 4. Spacing System

### 4.1 Spacing Scale

```css
/* Spacing Units (4px base) */
--spacing-0: 0;
--spacing-1: 0.25rem;  /* 4px */
--spacing-2: 0.5rem;   /* 8px */
--spacing-3: 0.75rem;  /* 12px */
--spacing-4: 1rem;     /* 16px */
--spacing-5: 1.25rem;  /* 20px */
--spacing-6: 1.5rem;   /* 24px */
--spacing-8: 2rem;     /* 32px */
--spacing-10: 2.5rem;  /* 40px */
--spacing-12: 3rem;     /* 48px */
--spacing-16: 4rem;     /* 64px */
--spacing-20: 5rem;     /* 80px */
--spacing-24: 6rem;     /* 96px */
```

### 4.2 Spacing Usage

| Purpose | Spacing |
|---------|---------|
| Component padding (small) | spacing-2 (8px) |
| Component padding (medium) | spacing-4 (16px) |
| Component padding (large) | spacing-6 (24px) |
| Section spacing | spacing-8 (32px) |
| Page margins | spacing-6 (24px) |
| Gap between elements | spacing-4 (16px) |

---

## 5. Component Library

### 5.1 Buttons

**Primary Button:**
```css
.btn-primary {
  background-color: var(--color-primary-500);
  color: white;
  padding: var(--spacing-3) var(--spacing-6);
  border-radius: 8px;
  font-weight: var(--font-weight-medium);
  font-size: var(--font-size-base);
  transition: all 0.2s ease;
}

.btn-primary:hover {
  background-color: var(--color-primary-600);
  transform: translateY(-1px);
}

.btn-primary:active {
  transform: translateY(0);
}
```

**Secondary Button:**
```css
.btn-secondary {
  background-color: transparent;
  color: var(--color-primary-500);
  border: 2px solid var(--color-primary-500);
  padding: var(--spacing-3) var(--spacing-6);
  border-radius: 8px;
  font-weight: var(--font-weight-medium);
  font-size: var(--font-size-base);
  transition: all 0.2s ease;
}
```

**Ghost Button:**
```css
.btn-ghost {
  background-color: transparent;
  color: var(--color-gray-700);
  padding: var(--spacing-3) var(--spacing-6);
  border-radius: 8px;
  font-weight: var(--font-weight-medium);
  font-size: var(--font-size-base);
  transition: all 0.2s ease;
}

.btn-ghost:hover {
  background-color: var(--color-gray-100);
}
```

### 5.2 Cards

```css
.card {
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  padding: var(--spacing-6);
  border: 1px solid var(--color-gray-200);
}

.card-header {
  padding-bottom: var(--spacing-4);
  border-bottom: 1px solid var(--color-gray-200);
  margin-bottom: var(--spacing-4);
}

.card-body {
  padding: var(--spacing-4) 0;
}

.card-footer {
  padding-top: var(--spacing-4);
  border-top: 1px solid var(--color-gray-200);
  margin-top: var(--spacing-4);
}
```

### 5.3 Inputs

```css
.input {
  width: 100%;
  padding: var(--spacing-3) var(--spacing-4);
  border: 1px solid var(--color-gray-300);
  border-radius: 8px;
  font-size: var(--font-size-base);
  transition: border-color 0.2s ease;
}

.input:focus {
  outline: none;
  border-color: var(--color-primary-500);
  box-shadow: 0 0 0 3px rgba(33, 150, 243, 0.1);
}

.input-error {
  border-color: var(--color-error-500);
}

.input-error:focus {
  box-shadow: 0 0 0 3px rgba(244, 67, 54, 0.1);
}
```

### 5.4 Tables

```css
.table {
  width: 100%;
  border-collapse: collapse;
}

.table th {
  background-color: var(--color-gray-50);
  padding: var(--spacing-3) var(--spacing-4);
  text-align: left;
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-sm);
  color: var(--color-gray-600);
  border-bottom: 1px solid var(--color-gray-200);
}

.table td {
  padding: var(--spacing-3) var(--spacing-4);
  border-bottom: 1px solid var(--color-gray-200);
}

.table tr:hover {
  background-color: var(--color-gray-50);
}
```

---

## 6. Dashboard Design

### 6.1 Landlord Dashboard

**Layout:**
- **Sidebar Navigation:** Properties, Tenants, Leases, Payments, Maintenance, Reports
- **Top Bar:** Search, Notifications, User Profile
- **Main Content:** Dashboard widgets and data

**Widgets:**
1. **Total Properties:** Count with trend indicator
2. **Occupancy Rate:** Percentage with visual indicator
3. **Monthly Revenue:** Amount with trend
4. **Outstanding Balance:** Amount with trend
5. **Recent Payments:** List of recent payments
6. **Maintenance Requests:** Pending requests count
7. **Lease Expiry:** Upcoming lease expirations
8. **Revenue Chart:** Monthly revenue trend

### 6.2 Tenant Dashboard (Mobile)

**Layout:**
- **Header:** App logo, notifications
- **Main Card:** Current rent amount, due date, payment status
- **Quick Actions:** Pay rent, View history, Submit maintenance
- **Recent Activity:** Recent payments and maintenance requests
- **Notices:** Property notices and announcements

---

## 7. Screen Designs

### 7.1 Login Screen

**Elements:**
- Logo centered
- Email input
- Password input
- "Forgot password" link
- Login button
- "Don't have an account? Sign up" link
- Social login buttons (Google, Facebook)

### 7.2 Property List Screen

**Elements:**
- Page title "Properties"
- Search bar
- Filter dropdown (Type, Status, City)
- "Add Property" button
- Property cards with:
  - Property name
  - Address
  - Type badge
  - Status badge
  - Units count
  - Occupancy rate
  - Action menu (Edit, Delete, View)

### 7.3 Payment Screen (Mobile)

**Elements:**
- Current rent amount
- Due date
- Payment status badge
- "Pay Now" button
- Payment method selector (M-Pesa, Bank Transfer, Card)
- Amount input
- "Pay" button
- Payment history list

### 7.4 Maintenance Request Screen (Mobile)

**Elements:**
- Title input
- Category dropdown
- Priority selector
- Description textarea
- Photo upload
- "Submit" button
- Request history list with status badges

---

## 8. Icon System

### 8.1 Icon Library

**Library:** Lucide Icons (React) / Heroicons (Flutter)

**Key Icons:**
- Home, Building, Users, Dollar Sign, Wrench, FileText, Bell, Settings, Search, Plus, Edit, Trash, ChevronRight, ChevronDown, Menu, X, Check, Alert, Info

### 8.2 Icon Usage

**Size Scale:**
- xsicon: 16px
- sm: 20px
- md: 24px
- lg: 32px
- xl: 48px

---

## 9. Responsive Design

### 9.1 Breakpoints

```css
/* Breakpoints */
--breakpoint-sm: 640px;
--breakpoint-md: 768px;
--breakpoint-lg: 1024px;
--breakpoint-xl: 1280px;
--breakpoint-2xl: 1536px;
```

### 9.2 Responsive Behavior

**Mobile (< 768px):**
- Single column layout
- Bottom navigation (mobile app)
- Simplified tables
- Touch-friendly targets (44px minimum)

**Tablet (768px - 1024px):**
- Two column layout
- Side navigation
- Full tables

**Desktop (> 1024px):**
- Multi-column layout
- Side navigation
- Full tables
- Hover effects

---

## 10. Accessibility

### 10.1 WCAG 2.1 AA Compliance

**Color Contrast:**
- Normal text: 4.5:1 minimum
- Large text: 3:1 minimum
- UI components: 3:1 minimum

**Keyboard Navigation:**
- All interactive elements keyboard accessible
- Focus indicators visible
- Skip navigation link

**Screen Readers:**
- ARIA labels for icons
- Alt text for images
- Semantic HTML

**Focus Management:**
- Visible focus indicators
- Logical tab order
- No keyboard traps

---

## 11. Animation

### 11.1 Animation Principles

- **Purposeful:** Animations should have a purpose
- **Subtle:** Avoid distracting animations
- **Fast:** 200-300ms duration
- **Easing:** Ease-in-out for natural feel

### 11.2 Common Animations

**Fade In:**
```css
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
```

**Slide Up:**
```css
@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
```

**Scale:**
```css
@keyframes scale {
  from {
    transform: scale(0.95);
  }
  to {
    transform: scale(1);
  }
}
```

---

## 12. Dark Mode

### 12.1 Dark Mode Colors

```css
/* Dark Mode Colors */
--color-bg-primary: #121212;
--color-bg-secondary: #1E1E1E;
--color-bg-tertiary: #2C2C2C;
--color-text-primary: #FFFFFF;
--color-text-secondary: #B3B3B3;
--color-border: #333333;
```

### 12.2 Dark Mode Implementation

```css
@media (prefers-color-scheme: dark) {
  :root {
    --color-bg-primary: var(--color-bg-primary-dark);
    --color-text-primary: var(--color-text-primary-dark);
  }
}
```

---

## 13. Conclusion

This design system provides a comprehensive foundation for the Rental Property Management SaaS Platform. The design ensures:

- **Consistency:** Unified design language across all interfaces
- **Accessibility:** WCAG 2.1 AA compliance
- **Responsiveness:** Mobile-first responsive design
- **Professionalism:** Enterprise-grade aesthetic
- **Usability:** Intuitive and efficient user experience

The design system is designed to scale as the platform grows, maintaining consistency and quality across all user interfaces.

---

## Approval

**UX Designer:** _________________  
**Product Manager:** _________________  
**Date:** _________________
