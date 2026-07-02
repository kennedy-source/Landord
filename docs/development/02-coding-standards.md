# Coding Standards
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** CODING-001

---

## 1. General Principles

### 1.1 Code Quality Principles

- **Readability:** Code should be easy to read and understand
- **Simplicity:** Keep it simple, avoid over-engineering
- **Consistency:** Follow established patterns and conventions
- **Maintainability:** Code should be easy to modify and extend
- **Testability:** Code should be easy to test
- **Performance:** Optimize for performance without sacrificing readability

### 1.2 DRY (Don't Repeat Yourself)

Avoid code duplication. Extract common functionality into reusable functions, classes, or modules.

### 1.3 KISS (Keep It Simple, Stupid)

Avoid unnecessary complexity. Simple solutions are better than complex ones.

### 1.4 YAGNI (You Aren't Gonna Need It)

Don't implement features or abstractions that aren't needed now. Build for current requirements, not hypothetical future ones.

---

## 2. TypeScript Standards

### 2.1 Naming Conventions

```typescript
// Classes: PascalCase
class UserService {}
class PropertyRepository {}

// Interfaces: PascalCase with 'I' prefix
interface IUserRepository {}
interface IAuthService {}

// Types: PascalCase
type UserRole = 'LANDLORD' | 'TENANT';
type PropertyStatus = 'ACTIVE' | 'INACTIVE';

// Variables/Functions: camelCase
const userName = 'John';
const getPropertyById = (id: string) => {};

// Constants: UPPER_SNAKE_CASE
const MAX_RETRY_COUNT = 3;
const API_BASE_URL = 'https://api.example.com';

// Private members: underscore prefix
class UserService {
  private _userRepository: IUserRepository;
  private _cacheService: CacheService;
}

// Enums: PascalCase
enum UserRole {
  LANDLORD = 'LANDLORD',
  TENANT = 'TENANT',
}
```

### 2.2 Type Definitions

```typescript
// Use interfaces for object shapes
interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

// Use type aliases for unions, primitives, or utility types
type UserId = string;
type UserRole = 'LANDLORD' | 'TENANT' | 'PROPERTY_MANAGER';

// Use readonly for immutable data
interface ImmutableUser {
  readonly id: string;
  readonly email: string;
}

// Use Pick, Omit, Partial for type transformations
type CreateUserDto = Omit<User, 'id'>;
type UpdateUserDto = Partial<CreateUserDto>;
```

### 2.3 Function Definitions

```typescript
// Use explicit return types
function getUserById(id: string): Promise<User> {
  return this.userRepository.findById(id);
}

// Use arrow functions for callbacks
const users = data.map((item) => ({
  id: item.id,
  name: item.name,
}));

// Use default parameters
function greet(name: string, greeting: string = 'Hello') {
  return `${greeting}, ${name}`;
}

// Use rest parameters for variadic functions
function sum(...numbers: number[]): number {
  return numbers.reduce((a, b) => a + b, 0);
}
```

### 2.4 Async/Await

```typescript
// Always use async/await instead of Promises
async function getUser(id: string): Promise<User> {
  const user = await this.userRepository.findById(id);
  return user;
}

// Handle errors with try-catch
async function updateUser(id: string, data: UpdateUserDto): Promise<User> {
  try {
    const user = await this.userRepository.update(id, data);
    return user;
  } catch (error) {
    throw new BadRequestException('Failed to update user');
  }
}

// Use Promise.all for parallel operations
async function getUsers(ids: string[]): Promise<User[]> {
  const users = await Promise.all(
    ids.map((id) => this.userRepository.findById(id)),
  );
  return users;
}
```

### 2.5 Error Handling

```typescript
// Use custom error classes
class UserNotFoundException extends NotFoundException {
  constructor(id: string) {
    super(`User not found: ${id}`);
  }
}

// Throw specific errors
function getUser(id: string): User {
  const user = this.userRepository.findById(id);
  if (!user) {
    throw new UserNotFoundException(id);
  }
  return user;
}

// Use Either pattern for operations that can fail
type Either<Error, T> = [Error, null] | [null, T];

async function safeGetUser(id: string): Promise<Either<Error, User>> {
  try {
    const user = await this.userRepository.findById(id);
    return [null, user];
  } catch (error) {
    return [error, null];
  }
}
```

---

## 3. NestJS Standards

### 3.1 Module Structure

```typescript
// Each feature should have its own module
@Module({
  imports: [DatabaseModule, CacheModule],
  controllers: [UsersController],
  providers: [UsersService, UserRepository],
  exports: [UsersService],
})
export class UsersModule {}
```

### 3.2 Controller Standards

```typescript
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('user:read')
  async findAll(@Query() query: UserQueryDto): Promise<PaginatedResponse<User>> {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('user:read')
  async findOne(@Param('id') id: string): Promise<User> {
    return this.usersService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('user:create')
  async create(@Body() createUserDto: CreateUserDto): Promise<User> {
    return this.usersService.create(createUserDto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('user:update')
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<User> {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('user:delete')
  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    return this.usersService.remove(id);
  }
}
```

### 3.3 Service Standards

```typescript
@Injectable()
export class UsersService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly cacheService: CacheService,
  ) {}

  async findAll(query: UserQueryDto): Promise<PaginatedResponse<User>> {
    const cacheKey = `users:${JSON.stringify(query)}`;
    
    // Try cache first
    const cached = await this.cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }

    const users = await this.userRepository.findAll(query);
    
    // Cache for 5 minutes
    await this.cacheService.set(cacheKey, users, 300);
    
    return users;
  }

  async create(createUserDto: CreateUserDto): Promise<User> {
    // Validate input
    await this.validateUser(createUserDto);

    // Check for duplicates
    const existing = await this.userRepository.findByEmail(createUserDto.email);
    if (existing) {
      throw new ConflictException('User already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(createUserDto.password, 12);

    // Create user
    const user = await this.userRepository.create({
      ...createUserDto,
      passwordHash,
    });

    // Invalidate cache
    await this.cacheService.invalidatePattern('users:*');

    return user;
  }
}
```

### 3.4 DTO Standards

```typescript
// Use class-validator for validation
export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  password: string;

  @IsString()
  @MinLength(2)
  @MaxLength(50)
  firstName: string;

  @IsString()
  @MinLength(2)
  @MaxLength(50)
  lastName: string;

  @IsEnum(UserRole)
  role: UserRole;
}

// Use class-transformer for transformation
export class UserResponseDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  createdAt: Date;

  @Exclude()
  passwordHash: string;
}
```

---

## 4. React/Next.js Standards

### 4.1 Component Structure

```typescript
// Use functional components with hooks
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  disabled = false,
  onClick,
  children,
}) => {
  const baseStyles = 'rounded-lg font-medium transition-all';
  const variantStyles = {
    primary: 'bg-blue-500 text-white hover:bg-blue-600',
    secondary: 'border-2 border-blue-500 text-blue-500',
    ghost: 'text-gray-700 hover:bg-gray-100',
  };
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg',
  };

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]}`}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
};
```

### 4.2 Custom Hooks

```typescript
// Custom hooks should start with 'use'
function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await fetch('/api/auth/me');
        const data = await response.json();
        setUser(data);
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  return { user, loading };
}
```

### 4.3 State Management

```typescript
// Use Zustand for global state
import { create } from 'zustand';

interface AuthStore {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  logout: () => set({ user: null }),
}));
```

---

## 5. Flutter/Dart Standards

### 5.1 Naming Conventions

```dart
// Classes: PascalCase
class UserService {}
class PropertyModel {}

// Variables: camelCase
final userName = 'John';
final getPropertyById = (String id) {};

// Constants: lowerCamelCase or UPPER_SNAKE_CASE
const maxRetryCount = 3;
const API_BASE_URL = 'https://api.example.com';

// Private members: underscore prefix
class UserService {
  final UserRepository _userRepository;
  final CacheService _cacheService;
}

// Enums: PascalCase
enum UserRole {
  landlord,
  tenant,
}
```

### 5.2 Widget Structure

```dart
class PropertyCard extends StatelessWidget {
  final Property property;
  final VoidCallback onTap;

  const PropertyCard({
    super.key,
    required this.property,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                property.name,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 8),
              Text(property.address),
              const SizedBox(height: 8),
              Row(
                children: [
                  Chip(label: Text(property.type)),
                  const SizedBox(width: 8),
                  Chip(label: Text(property.status)),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
```

---

## 6. Database Standards

### 6.1 Prisma Schema

```prisma
// Use PascalCase for models
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  firstName String
  lastName  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("users")
}

// Use descriptive field names
model Property {
  id          String   @id @default(cuid())
  name        String
  address     String
  city        String
  country     String
  totalUnits  Int      @default(0)
  status      PropertyStatus @default(ACTIVE)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([city])
  @@index([country])
  @@map("properties")
}
```

### 6.2 Query Patterns

```typescript
// Use transactions for multi-table operations
await this.prisma.$transaction(async (tx) => {
  const user = await tx.user.create({ data: userData });
  await tx.profile.create({ data: profileData });
  return user;
});

// Use select to limit returned fields
const user = await this.prisma.user.findUnique({
  where: { id },
  select: { id: true, email: true, firstName: true },
});

// Use include for relations
const user = await this.prisma.user.findUnique({
  where: { id },
  include: { profile: true, organization: true },
});

// Use where for filtering
const users = await this.prisma.user.findMany({
  where: {
    email: { contains: '@example.com' },
    role: { in: ['LANDLORD', 'PROPERTY_MANAGER'] },
  },
});
```

---

## 7. Testing Standards

### 7.1 Unit Tests

```typescript
describe('UserService', () => {
  let service: UserService;
  let repository: MockUserRepository;

  beforeEach(() => {
    repository = new MockUserRepository();
    service = new UserService(repository);
  });

  it('should create a user', async () => {
    const dto = new CreateUserDto();
    dto.email = 'test@example.com';
    dto.firstName = 'John';
    dto.lastName = 'Doe';

    const user = await service.create(dto);

    expect(user.email).toBe(dto.email);
    expect(repository.create).toHaveBeenCalledWith(dto);
  });

  it('should throw error if email already exists', async () => {
    repository.findByEmail.mockResolvedValueOnce({} as User);

    await expect(service.create(dto)).rejects.toThrow(ConflictException);
  });
});
```

### 7.2 Integration Tests

```typescript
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
    await app.close();
  });

  it('/users (POST)', () => {
    return request(app.getHttpServer())
      .post('/users')
      .send({ email: 'test@example.com', firstName: 'John', lastName: 'Doe' })
      .expect(201);
  });
});
```

---

## 8. Git Standards

### 8.1 Commit Message Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks
- `perf`: Performance improvements

**Examples:**
```
feat(auth): add JWT authentication

Add JWT-based authentication with refresh tokens.
Implements login, logout, and token refresh endpoints.

Closes #123
```

### 8.2 Branch Naming

```
feature/<feature-name>
bugfix/<bug-description>
hotfix/<hotfix-description>
release/<version>
```

**Examples:**
```
feature/add-payment-processing
bugfix/fix-login-validation
hotfix/security-patch
release/v1.0.0
```

---

## 9. Code Review Standards

### 9.1 Review Checklist

- [ ] Code follows coding standards
- [ ] Code is readable and well-documented
- [ ] Tests are included and passing
- [ ] No console.log or debug statements
- [ ] No commented-out code
- [ ] Error handling is appropriate
- [ ] Security best practices are followed
- [ ] Performance considerations are addressed
- [ ] No hardcoded values (use environment variables)
- [ ] Dependencies are up to date

### 9.2 Review Guidelines

- Be constructive and specific
- Explain why changes are needed
- Suggest improvements, don't just point out problems
- Approve only when you're confident in the code
- Ask questions if something is unclear

---

## 10. Documentation Standards

### 10.1 Code Comments

```typescript
// Use JSDoc for function documentation
/**
 * Creates a new user in the system
 * @param createUserDto - User data to create
 * @returns Created user with ID
 * @throws ConflictException if user already exists
 */
async create(createUserDto: CreateUserDto): Promise<User> {
  // Implementation
}

// Use inline comments for complex logic
// Calculate the discount based on user tier and subscription plan
const discount = this.calculateDiscount(user.tier, user.subscriptionPlan);
```

### 10.2 README Standards

Each module should have a README.md with:
- Purpose of the module
- How to use it
- Examples
- Dependencies
- Configuration options

---

## 11. Security Standards

### 11.1 Security Best Practices

- Never commit secrets to git
- Use environment variables for sensitive data
- Validate all input
- Sanitize output to prevent XSS
- Use parameterized queries (Prisma handles this)
- Implement rate limiting
- Use HTTPS everywhere
- Keep dependencies updated
- Run security scans regularly

### 11.2 Sensitive Data Handling

```typescript
// Never log sensitive data
logger.info('User created', { userId: user.id }); // Good
logger.info('User created', { user }); // Bad - logs password

// Use secure storage for tokens
await this.secureStorage.set('access_token', token);

// Validate and sanitize input
const sanitized = this.sanitizeInput(userInput);
```

---

## 12. Performance Standards

### 12.1 Performance Best Practices

- Use caching for frequently accessed data
- Optimize database queries (use indexes, select only needed fields)
- Use pagination for large datasets
- Lazy load images
- Minimize bundle size
- Use code splitting
- Optimize images and assets
- Use CDN for static assets

### 12.2 Database Optimization

```typescript
// Use indexes for frequently queried fields
@@index([email])
@@index([organizationId, status])

// Use select to limit returned fields
const users = await this.prisma.user.findMany({
  select: { id: true, email: true },
});

// Use pagination
const users = await this.prisma.user.findMany({
  skip: 0,
  take: 20,
});
```

---

## 13. Conclusion

These coding standards provide a comprehensive guide for maintaining code quality across the Rental Property Management SaaS Platform. Following these standards ensures:

- **Consistency:** Uniform code style across the codebase
- **Quality:** High-quality, maintainable code
- **Collaboration:** Easy collaboration between team members
- **Security:** Secure coding practices
- **Performance:** Optimized code

All team members are expected to follow these standards and contribute to their continuous improvement.

---

## Approval

**Tech Lead:** _________________  
**CTO:** _________________  
**Date:** _________________
