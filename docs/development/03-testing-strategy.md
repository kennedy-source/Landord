# Testing Strategy
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** TESTING-001

---

## 1. Testing Overview

### 1.1 Testing Philosophy

- **Test-Driven Development (TDD):** Write tests before code when possible
- **Shift-Left:** Test early and often
- **Automation:** Automate all tests
- **Coverage:** Aim for >80% code coverage
- **Quality:** Quality is everyone's responsibility

### 1.2 Testing Pyramid

```
        /\
       /E2E\        10% - End-to-end tests
      /------\
     /Integration\   20% - Integration tests
    /------------\
   /   Unit Tests  \   70% - Unit tests
  /----------------\
```

---

## 2. Unit Testing

### 2.1 Unit Testing Strategy

**Tools:**
- Jest (TypeScript/JavaScript)
- Mockito (mocking)
- Sinon (spies/stubs)

**Coverage Target:** >80%

### 2.2 Unit Test Examples

```typescript
// users.service.spec.ts
describe('UsersService', () => {
  let service: UsersService;
  let repository: MockUserRepository;
  let cacheService: MockCacheService;

  beforeEach(() => {
    repository = new MockUserRepository();
    cacheService = new MockCacheService();
    service = new UsersService(repository, cacheService);
  });

  describe('create', () => {
    it('should create a user successfully', async () => {
      const dto = new CreateUserDto();
      dto.email = 'test@example.com';
      dto.firstName = 'John';
      dto.lastName = 'Doe';

      repository.findByEmail.mockResolvedValueOnce(null);
      repository.create.mockResolvedValueOnce({ id: '1', ...dto } as User);

      const result = await service.create(dto);

      expect(result).toBeDefined();
      expect(result.email).toBe(dto.email);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: dto.email }),
      );
    });

    it('should throw ConflictException if user already exists', async () => {
      const dto = new CreateUserDto();
      dto.email = 'test@example.com';

      repository.findByEmail.mockResolvedValueOnce({} as User);

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });

    it('should hash password before creating user', async () => {
      const dto = new CreateUserDto();
      dto.email = 'test@example.com';
      dto.password = 'Password123';

      repository.findByEmail.mockResolvedValueOnce(null);
      repository.create.mockResolvedValueOnce({ id: '1' } as User);

      await service.create(dto);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          passwordHash: expect.any(String),
        }),
      );
    });
  });
});
```

### 2.3 Unit Test Best Practices

- Test one thing per test
- Use descriptive test names
- Arrange-Act-Assert pattern
- Mock external dependencies
- Test edge cases and error cases
- Keep tests fast (<100ms per test)

---

## 3. Integration Testing

### 3.1 Integration Testing Strategy

**Tools:**
- Jest with Supertest (API testing)
- Testcontainers (database testing)
- Prisma Test Client

**Coverage Target:** Critical paths

### 3.2 Integration Test Examples

```typescript
// users.controller.spec.ts
describe('UsersController (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get(PrismaService);
    await app.init();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  describe('/users (POST)', () => {
    it('should create a user', () => {
      return request(app.getHttpServer())
        .post('/users')
        .send({
          email: 'test@example.com',
          firstName: 'John',
          lastName: 'Doe',
          password: 'Password123',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.email).toBe('test@example.com');
          expect(res.body.id).toBeDefined();
        });
    });

    it('should return 400 for invalid email', () => {
      return request(app.getHttpServer())
        .post('/users')
        .send({
          email: 'invalid-email',
          firstName: 'John',
          lastName: 'Doe',
          password: 'Password123',
        })
        .expect(400);
    });
  });
});
```

### 3.3 Integration Test Best Practices

- Use test database (not production)
- Clean up after each test
- Test API contracts
- Test database transactions
- Test external integrations with mocks

---

## 4. End-to-End Testing

### 4.1 E2E Testing Strategy

**Tools:**
- Playwright (web E2E)
- Detox (mobile E2E)

**Coverage Target:** Critical user journeys

### 4.2 E2E Test Examples

```typescript
// login.spec.ts (Playwright)
import { test, expect } from '@playwright/test';

test.describe('Login', () => {
  test('should login successfully with valid credentials', async ({ page }) => {
    await page.goto('/login');
    
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'Password123');
    await page.click('button[type="submit"]');
    
    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('h1')).toContainText('Dashboard');
  });

  test('should show error with invalid credentials', async ({ page }) => {
    await page.goto('/login');
    
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'WrongPassword');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('.error')).toContainText('Invalid credentials');
  });
});
```

### 4.3 E2E Test Best Practices

- Test critical user journeys only
- Use page object model
- Run in CI/CD pipeline
- Use real browser (not headless for debugging)
- Test mobile responsiveness

---

## 5. Mobile Testing

### 5.1 Mobile Testing Strategy

**Tools:**
- Flutter Test (unit/widget tests)
- Detox (E2E tests)
- Firebase Test Lab (device farm)

### 5.2 Flutter Test Examples

```dart
// login_screen_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/material.dart';
import 'package:rental_platform/screens/login_screen.dart';

void main() {
  testWidgets('Login screen should show login form', (WidgetTester tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: LoginScreen(),
      ),
    );

    expect(find.text('Email'), findsOneWidget);
    expect(find.text('Password'), findsOneWidget);
    expect(find.text('Login'), findsOneWidget);
  });

  testWidgets('Should show error for invalid email', (WidgetTester tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: LoginScreen(),
      ),
    );

    await tester.enterText(find.byKey(Key('emailField')), 'invalid-email');
    await tester.tap(find.byKey(Key('loginButton')));
    await tester.pump();

    expect(find.text('Invalid email'), findsOneWidget);
  });
}
```

---

## 6. Performance Testing

### 6.1 Performance Testing Strategy

**Tools:**
- k6 (load testing)
- Lighthouse (web performance)
- Android Profiler (mobile performance)

### 6.2 Load Test Examples

```javascript
// load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  stages: [
    { duration: '2m', target: 100 }, // Ramp up to 100 users
    { duration: '5m', target: 100 }, // Stay at 100 users
    { duration: '2m', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests < 500ms
    http_req_failed: ['rate<0.01'],    // Error rate < 1%
  },
};

export default function () {
  const response = http.get('https://api.rentalplatform.com/properties');
  check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
  });
  sleep(1);
}
```

---

## 7. Security Testing

### 7.1 Security Testing Strategy

**Tools:**
- OWASP ZAP (vulnerability scanning)
- Snyk (dependency scanning)
- SonarQube (code security analysis)

### 7.2 Security Test Checklist

- [ ] SQL injection prevention
- [ ] XSS prevention
- [ ] CSRF protection
- [ ] Authentication bypass
- [ ] Authorization bypass
- [ ] Sensitive data exposure
- [ ] Dependency vulnerabilities
- [ ] API rate limiting
- [ ] Input validation
- [ ] Output encoding

---

## 8. API Testing

### 8.1 API Testing Strategy

**Tools:**
- Postman (manual API testing)
- Newman (automated API testing)
- Jest Supertest (API integration testing)

### 8.2 API Test Examples

```typescript
// api.test.ts
describe('API Tests', () => {
  let authToken: string;

  beforeAll(async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'Password123' });
    authToken = response.body.accessToken;
  });

  describe('GET /properties', () => {
    it('should return 401 without auth token', async () => {
      const response = await request(app).get('/properties');
      expect(response.status).toBe(401);
    });

    it('should return properties with auth token', async () => {
      const response = await request(app)
        .get('/properties')
        .set('Authorization', `Bearer ${authToken}`);
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });
  });
});
```

---

## 9. Database Testing

### 9.1 Database Testing Strategy

**Tools:**
- Prisma Test Client
- Testcontainers (PostgreSQL)

### 9.2 Database Test Examples

```typescript
// repository.test.ts
describe('UserRepository', () => {
  let prisma: PrismaClient;
  let repository: UserRepository;

  beforeAll(async () => {
    prisma = new PrismaClient({
      datasources: {
        db: { url: process.env.TEST_DATABASE_URL },
      },
    });
    repository = new UserRepository(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  it('should create user', async () => {
    const user = await repository.create({
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
    });

    expect(user).toBeDefined();
    expect(user.email).toBe('test@example.com');
  });

  it('should find user by email', async () => {
    await repository.create({
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
    });

    const user = await repository.findByEmail('test@example.com');

    expect(user).toBeDefined();
    expect(user.email).toBe('test@example.com');
  });
});
```

---

## 10. Test Automation

### 10.1 CI/CD Integration

**GitHub Actions Workflow:**

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Run unit tests
        run: npm run test:unit
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test
        
      - name: Run integration tests
        run: npm run test:integration
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test
        
      - name: Run E2E tests
        run: npm run test:e2e
        
      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

---

## 11. Test Coverage

### 11.1 Coverage Targets

- **Unit Tests:** >80%
- **Integration Tests:** >60%
- **E2E Tests:** Critical paths only
- **Overall:** >70%

### 11.2 Coverage Tools

- Jest (TypeScript/JavaScript)
- Flutter Test (Dart)
- SonarQube (code quality)

---

## 12. Test Data Management

### 12.1 Test Data Strategy

- Use factories for test data
- Use seed data for consistent tests
- Clean up after each test
- Use realistic test data

### 12.2 Test Data Example

```typescript
// test/factories/user.factory.ts
export class UserFactory {
  static create(overrides: Partial<User> = {}): User {
    return {
      id: '1',
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
      ...overrides,
    };
  }

  static createMany(count: number): User[] {
    return Array.from({ length: count }, (_, i) => this.create({ id: `${i}` }));
  }
}
```

---

## 13. Conclusion

This testing strategy provides a comprehensive approach to ensuring quality across the Rental Property Management SaaS Platform. The strategy ensures:

- **Quality:** High code quality through comprehensive testing
- **Automation:** Automated tests in CI/CD pipeline
- **Coverage:** High test coverage across all layers
- **Performance:** Performance testing to ensure scalability
- **Security:** Security testing to prevent vulnerabilities
- **Reliability:** Reliable software through thorough testing

All team members are expected to follow this strategy and contribute to maintaining high test coverage and quality standards.

---

## Approval

**QA Lead:** _________________  
**Tech Lead:** _________________  
**Date:** _________________
