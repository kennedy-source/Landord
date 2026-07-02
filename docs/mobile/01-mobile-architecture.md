# Mobile Architecture
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** MOBILE-ARCH-001

---

## 1. Mobile Architecture Overview

### 1.1 Mobile Goals

- **Cross-Platform:** Single codebase for iOS and Android
- **Offline Support:** Key features work without internet
- **Performance:** Smooth 60fps animations
- **Security:** Secure token handling and data encryption
- **User Experience:** Intuitive, mobile-first design
- **Push Notifications:** Real-time updates

### 1.2 Technology Stack

**Framework:** Flutter 3.x  
**Language:** Dart  
**State Management:** Provider / Riverpod  
**Local Storage:** Hive / SQLite  
**Networking:** Dio  
**Push Notifications:** Firebase Cloud Messaging (FCM)  
**Authentication:** Secure Storage (flutter_secure_storage)  

---

## 2. Mobile Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              UI LAYER                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  Dashboard   │  │  Payments    │  │ Maintenance  │  │  Profile     │   │
│  │  Screen      │  │  Screen      │  │  Screen      │  │  Screen      │   │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘   │
│         │                 │                 │                 │             │
└─────────┼─────────────────┼─────────────────┼─────────────────┼─────────────┘
          │                 │                 │                 │
          └─────────────────┴─────────────────┴─────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           STATE MANAGEMENT                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    Provider / Riverpod                                 │   │
│  │  - AuthProvider  - PaymentProvider  - MaintenanceProvider              │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          BUSINESS LOGIC                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    Services                                            │   │
│  │  - AuthService  - PaymentService  - MaintenanceService                │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            DATA LAYER                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐           │
│  │   API Client    │  │  Local Storage │  │   Cache        │           │
│  │     (Dio)       │  │    (Hive)      │  │   (Memory)     │           │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘           │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                            │
          ┌─────────────────┼─────────────────┐
          │                 │                 │
          ▼                 ▼                 ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   REST API      │ │  Offline Queue  │ │  Secure Storage│
│   (Backend)     │ │   (SQLite)     │ │  (Keychain)    │
└─────────────────┘ └─────────────────┘ └─────────────────┘
```

---

## 3. Project Structure

```
lib/
├── main.dart
├── app.dart
├── config/
│   ├── api_config.dart
│   ├── app_config.dart
│   └── env_config.dart
├── core/
│   ├── constants/
│   ├── theme/
│   ├── utils/
│   └── widgets/
├── data/
│   ├── models/
│   ├── repositories/
│   ├── datasources/
│   │   ├── local/
│   │   └── remote/
│   └── services/
│       ├── api_service.dart
│       ├── storage_service.dart
│       └── sync_service.dart
├── features/
│   ├── auth/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   ├── payments/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   ├── maintenance/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   └── profile/
│       ├── data/
│       ├── domain/
│       └── presentation/
└── l10n/
    ├── app_en.arb
    ├── app_sw.arb
    └── app_fr.arb
```

---

## 4. Clean Architecture Implementation

### 4.1 Domain Layer

```dart
// features/auth/domain/entities/user.dart
class User {
  final String id;
  final String email;
  final String firstName;
  final String lastName;
  final String phone;
  final String? avatar;

  User({
    required this.id,
    required this.email,
    required this.firstName,
    required this.lastName,
    required this.phone,
    this.avatar,
  });
}

// features/auth/domain/repositories/auth_repository.dart
abstract class AuthRepository {
  Future<Either<Failure, User>> login(String email, String password);
  Future<Either<Failure, void>> logout();
  Future<Either<Failure, User>> getCurrentUser();
}

// features/auth/domain/usecases/login_usecase.dart
class LoginUseCase {
  final AuthRepository repository;

  LoginUseCase(this.repository);

  Future<Either<Failure, User>> call(String email, String password) {
    return repository.login(email, password);
  }
}
```

### 4.2 Data Layer

```dart
// features/auth/data/datasources/auth_remote_datasource.dart
abstract class AuthRemoteDataSource {
  Future<User> login(String email, String password);
  Future<void> logout();
}

// features/auth/data/datasources/auth_local_datasource.dart
abstract class AuthLocalDataSource {
  Future<void> cacheToken(String token);
  Future<String?> getToken();
  Future<void> clearToken();
}

// features/auth/data/repositories/auth_repository_impl.dart
class AuthRepositoryImpl implements AuthRepository {
  final AuthRemoteDataSource remoteDataSource;
  final AuthLocalDataSource localDataSource;
  final NetworkInfo networkInfo;

  AuthRepositoryImpl({
    required this.remoteDataSource,
    required this.localDataSource,
    required this.networkInfo,
  });

  @override
  Future<Either<Failure, User>> login(String email, String password) async {
    if (await networkInfo.isConnected) {
      try {
        final user = await remoteDataSource.login(email, password);
        return Right(user);
      } on ServerException {
        return Left(ServerFailure());
      }
    } else {
      return Left(NetworkFailure());
    }
  }
}
```

### 4.3 Presentation Layer

```dart
// features/auth/presentation/providers/auth_provider.dart
class AuthProvider extends ChangeNotifier {
  final LoginUseCase loginUseCase;
  final LogoutUseCase logoutUseCase;

  AuthState _state = AuthInitial();
  AuthState get state => _state;

  AuthProvider({
    required this.loginUseCase,
    required this.logoutUseCase,
  });

  Future<void> login(String email, String password) async {
    _state = AuthLoading();
    notifyListeners();

    final result = await loginUseCase(email, password);

    result.fold(
      (failure) => _state = AuthError(failure.message),
      (user) => _state = AuthLoaded(user),
    );

    notifyListeners();
  }
}

// features/auth/presentation/screens/login_screen.dart
class LoginScreen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Consumer<AuthProvider>(
        builder: (context, provider, child) {
          if (provider.state is AuthLoading) {
            return CircularProgressIndicator();
          } else if (provider.state is AuthLoaded) {
            return HomeScreen();
          } else if (provider.state is AuthError) {
            return ErrorMessage(provider.state.message);
          }
          return LoginForm();
        },
      ),
    );
  }
}
```

---

## 5. API Client

### 5.1 Dio Configuration

```dart
// core/network/dio_client.dart
class DioClient {
  final Dio dio;
  final String baseUrl;

  DioClient({required this.baseUrl}) : dio = Dio(BaseOptions(
    baseUrl: baseUrl,
    connectTimeout: Duration(seconds: 30),
    receiveTimeout: Duration(seconds: 30),
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  )) {
    _setupInterceptors();
  }

  void _setupInterceptors() {
    dio.interceptors.add(AuthInterceptor());
    dio.interceptors.add(LogInterceptor(
      request: true,
      response: true,
      error: true,
    ));
    dio.interceptors.add(RetryInterceptor(
      dio: dio,
      retries: 3,
      retryDelays: [
        Duration(seconds: 1),
        Duration(seconds: 2),
        Duration(seconds: 3),
      ],
    ));
  }
}

// core/network/auth_interceptor.dart
class AuthInterceptor extends Interceptor {
  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    final token = await SecureStorageService().getToken();
    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  @override
  void onError(DioError err, ErrorInterceptorHandler handler) async {
    if (err.response?.statusCode == 401) {
      // Token expired, refresh token
      final newToken = await AuthService().refreshToken();
      if (newToken != null) {
        final opts = err.requestOptions;
        opts.headers['Authorization'] = 'Bearer $newToken';
        handler.resolve(await dio.fetch(opts));
        return;
      }
    }
    handler.next(err);
  }
}
```

---

## 6. Offline Support

### 6.1 Offline Queue

```dart
// data/services/offline_queue_service.dart
class OfflineQueueService {
  final Database _database;

  OfflineQueueService(this._database);

  Future<void> enqueueRequest(OfflineRequest request) async {
    await _database.insert('offline_queue', request.toJson());
  }

  Future<List<OfflineRequest>> getPendingRequests() async {
    final results = await _database.query('offline_queue');
    return results.map((json) => OfflineRequest.fromJson(json)).toList();
  }

  Future<void> markAsCompleted(String id) async {
    await _database.delete('offline_queue', where: 'id = ?', whereArgs: [id]);
  }

  Future<void> sync() async {
    final requests = await getPendingRequests();
    
    for (final request in requests) {
      try {
        await _executeRequest(request);
        await markAsCompleted(request.id);
      } catch (e) {
        // Keep in queue for retry
      }
    }
  }

  Future<void> _executeRequest(OfflineRequest request) async {
    final dio = DioClient(baseUrl: AppConfig.apiBaseUrl).dio;
    
    switch (request.method) {
      case 'POST':
        await dio.post(request.path, data: request.data);
        break;
      case 'PUT':
        await dio.put(request.path, data: request.data);
        break;
      case 'DELETE':
        await dio.delete(request.path);
        break;
    }
  }
}
```

### 6.2 Connectivity Check

```dart
// core/utils/connectivity_util.dart
class ConnectivityUtil {
  final Connectivity _connectivity;

  ConnectivityUtil(this._connectivity);

  Future<bool> isConnected() async {
    final result = await _connectivity.checkConnectivity();
    return result != ConnectivityResult.none;
  }

  Stream<bool> get onConnectivityChanged {
    return _connectivity.onConnectivityChanged.map((result) {
      return result != ConnectivityResult.none;
    });
  }
}
```

---

## 7. Secure Storage

### 7.1 Token Storage

```dart
// data/services/secure_storage_service.dart
class SecureStorageService {
  final FlutterSecureStorage _storage = FlutterSecureStorage();

  Future<void> storeToken(String token) async {
    await _storage.write(key: 'access_token', value: token);
  }

  Future<String?> getToken() async {
    return await _storage.read(key: 'access_token');
  }

  Future<void> deleteToken() async {
    await _storage.delete(key: 'access_token');
  }

  Future<void> storeRefreshToken(String token) async {
    await _storage.write(key: 'refresh_token', value: token);
  }

  Future<String?> getRefreshToken() async {
    return await _storage.read(key: 'refresh_token');
  }
}
```

---

## 8. Push Notifications

### 8.1 FCM Integration

```dart
// data/services/push_notification_service.dart
class PushNotificationService {
  final FirebaseMessaging _messaging = FirebaseMessaging.instance;

  Future<void> initialize() async {
    await _messaging.requestPermission();
    
    final token = await _messaging.getToken();
    print('FCM Token: $token');

    FirebaseMessaging.onMessage.listen((RemoteMessage message) {
      _handleForegroundMessage(message);
    });

    FirebaseMessaging.onMessageOpenedApp.listen((RemoteMessage message) {
      _handleBackgroundMessage(message);
    });
  }

  void _handleForegroundMessage(RemoteMessage message) {
    // Show in-app notification
    LocalNotificationsService().showNotification(
      title: message.notification?.title,
      body: message.notification?.body,
    );
  }

  void _handleBackgroundMessage(RemoteMessage message) {
    // Navigate to appropriate screen
    NavigationService().navigateToRoute(message.data['route']);
  }
}
```

---

## 9. Biometric Authentication

### 9.1 Biometric Implementation

```dart
// data/services/biometric_service.dart
class BiometricService {
  final LocalAuthentication _auth = LocalAuthentication();

  Future<bool> canCheckBiometrics() async {
    return await _auth.canCheckBiometrics;
  }

  Future<bool> authenticate() async {
    try {
      return await _auth.authenticate(
        localizedReason: 'Please authenticate to continue',
        options: const AuthenticationOptions(
          stickyAuth: true,
          biometricOnly: false,
        ),
      );
    } catch (e) {
      return false;
    }
  }

  Future<List<BiometricType>> getAvailableBiometrics() async {
    return await _auth.getAvailableBiometrics();
  }
}
```

---

## 10. Payment Integration

### 10.1 M-Pesa Integration

```dart
// features/payments/data/services/mpesa_service.dart
class MpesaService {
  final DioClient _dioClient;

  MpesaService(this._dioClient);

  Future<Either<Failure, String>> initiateStkPush({
    required String phoneNumber,
    required double amount,
    required String invoiceNumber,
  }) async {
    try {
      final response = await _dioClient.dio.post('/payments/mpesa/stkpush', data: {
        'phoneNumber': phoneNumber,
        'amount': amount,
        'invoiceNumber': invoiceNumber,
      });

      return Right(response.data['merchantRequestID']);
    } on DioError catch (e) {
      return Left(ServerFailure(message: e.message));
    }
  }

  Future<Either<Failure, PaymentStatus>> checkPaymentStatus(String merchantRequestID) async {
    try {
      final response = await _dioClient.dio.get('/payments/mpesa/status/$merchantRequestID');
      return Right(PaymentStatus.fromJson(response.data));
    } on DioError catch (e) {
      return Left(ServerFailure(message: e.message));
    }
  }
}
```

---

## 11. Maintenance Feature

### 11.1 Maintenance Request

```dart
// features/maintenance/presentation/screens/maintenance_request_screen.dart
class MaintenanceRequestScreen extends StatefulWidget {
  @override
  _MaintenanceRequestScreenState createState() => _MaintenanceRequestScreenState();
}

class _MaintenanceRequestScreenState extends State<MaintenanceRequestScreen> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _category = MaintenanceCategory.PLUMBING.obs;
  final _priority = MaintenancePriority.MEDIUM.obs;
  final _photos = <File>[].obs;

  Future<void> _submitRequest() async {
    if (_formKey.currentState!.validate()) {
      final provider = context.read<MaintenanceProvider>();
      
      final result = await provider.submitMaintenanceRequest(
        MaintenanceRequestDto(
          title: _titleController.text,
          description: _descriptionController.text,
          category: _category.value,
          priority: _priority.value,
          photos: _photos,
        ),
      );

      result.fold(
        (failure) => Get.snackbar('Error', failure.message),
        (success) => Get.back(),
      );
    }
  }

  Future<void> _pickPhotos() async {
    final picker = ImagePicker();
    final images = await picker.pickMultiImage();
    if (images != null) {
      _photos.addAll(images.map((image) => File(image.path)));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Submit Maintenance Request')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: EdgeInsets.all(16),
          children: [
            TextFormField(
              controller: _titleController,
              decoration: InputDecoration(labelText: 'Title'),
              validator: (value) => value?.isEmpty ?? true ? 'Required' : null,
            ),
            SizedBox(height: 16),
            TextFormField(
              controller: _descriptionController,
              decoration: InputDecoration(labelText: 'Description'),
              maxLines: 5,
              validator: (value) => value?.isEmpty ?? true ? 'Required' : null,
            ),
            SizedBox(height: 16),
            Obx(() => DropdownButtonFormField<MaintenanceCategory>(
              value: _category.value,
              items: MaintenanceCategory.values.map((category) {
                return DropdownMenuItem(
                  value: category,
                  child: Text(category.toString().split('.').last),
                );
              }).toList(),
              onChanged: (value) => _category.value = value!,
              decoration: InputDecoration(labelText: 'Category'),
            )),
            SizedBox(height: 16),
            Obx(() => DropdownButtonFormField<MaintenancePriority>(
              value: _priority.value,
              items: MaintenancePriority.values.map((priority) {
                return DropdownMenuItem(
                  value: priority,
                  child: Text(priority.toString().split('.').last),
                );
              }).toList(),
              onChanged: (value) => _priority.value = value!,
              decoration: InputDecoration(labelText: 'Priority'),
            )),
            SizedBox(height: 16),
            ElevatedButton.icon(
              onPressed: _pickPhotos,
              icon: Icon(Icons.camera_alt),
              label: Text('Add Photos'),
            ),
            SizedBox(height: 16),
            Obx(() => Wrap(
              spacing: 8,
              runSpacing: 8,
              children: _photos.map((photo) {
                return Stack(
                  children: [
                    Image.file(photo, width: 100, height: 100, fit: BoxFit.cover),
                    Positioned(
                      right: 0,
                      top: 0,
                      child: IconButton(
                        icon: Icon(Icons.close),
                        onPressed: () => _photos.remove(photo),
                      ),
                    ),
                  ],
                );
              }).toList(),
            )),
            SizedBox(height: 24),
            ElevatedButton(
              onPressed: _submitRequest,
              child: Text('Submit Request'),
            ),
          ],
        ),
      ),
    );
  }
}
```

---

## 12. Dashboard Screen

### 12.1 Tenant Dashboard

```dart
// features/dashboard/presentation/screens/dashboard_screen.dart
class DashboardScreen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Consumer<DashboardProvider>(
        builder: (context, provider, child) {
          if (provider.state is DashboardLoading) {
            return Center(child: CircularProgressIndicator());
          } else if (provider.state is DashboardLoaded) {
            final data = provider.state.data;
            return RefreshIndicator(
              onRefresh: () => provider.refresh(),
              child: ListView(
                padding: EdgeInsets.all(16),
                children: [
                  _RentCard(
                    amount: data.currentRent,
                    dueDate: data.dueDate,
                    status: data.paymentStatus,
                  ),
                  SizedBox(height: 16),
                  _BalanceCard(balance: data.balance),
                  SizedBox(height: 16),
                  _QuickActions(),
                  SizedBox(height: 16),
                  _RecentPayments(payments: data.recentPayments),
                  SizedBox(height: 16),
                  _MaintenanceRequests(requests: data.maintenanceRequests),
                ],
              ),
            );
          }
          return Center(child: Text('Error loading dashboard'));
        },
      ),
    );
  }
}
```

---

## 13. Localization

### 13.1 Multi-Language Support

```dart
// l10n/app_en.arb
{
  "@@locale": "en",
  "appTitle": "Rental Platform",
  "dashboard": "Dashboard",
  "payments": "Payments",
  "maintenance": "Maintenance",
  "profile": "Profile",
  "rentDue": "Rent Due",
  "balance": "Balance",
  "payRent": "Pay Rent",
  "submitRequest": "Submit Request",
}

// l10n/app_sw.arb
{
  "@@locale": "sw",
  "appTitle": "Jukwaa la Upatishaji",
  "dashboard": "Dashibodi",
  "payments": "Malipo",
  "maintenance": "Matengenezo",
  "profile": "Wasifu",
  "rentDue": "Kodi Inayolipwa",
  "balance": "Salio",
  "payRent": "Lipa Kodi",
  "submitRequest": "Tuma Ombi",
}
```

---

## 14. Testing Strategy

### 14.1 Unit Tests

```dart
// test/features/auth/domain/usecases/login_usecase_test.dart
void main() {
  late LoginUseCase useCase;
  late MockAuthRepository mockRepository;

  setUp(() {
    mockRepository = MockAuthRepository();
    useCase = LoginUseCase(mockRepository);
  });

  test('should login user with valid credentials', () async {
    // Arrange
    const email = 'test@example.com';
    const password = 'password123';
    const user = User(id: '1', email: email, firstName: 'Test', lastName: 'User', phone: '1234567890');
    
    when(mockRepository.login(email, password))
        .thenAnswer((_) async => Right(user));

    // Act
    final result = await useCase(email, password);

    // Assert
    expect(result, Right(user));
    verify(mockRepository.login(email, password));
  });
}
```

### 14.2 Widget Tests

```dart
// test/features/auth/presentation/screens/login_screen_test.dart
void main() {
  testWidgets('Login screen should show login form', (WidgetTester tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: ChangeNotifierProvider(
          create: (_) => MockAuthProvider(),
          child: LoginScreen(),
        ),
      ),
    );

    expect(find.text('Email'), findsOneWidget);
    expect(find.text('Password'), findsOneWidget);
    expect(find.text('Login'), findsOneWidget);
  });
}
```

---

## 15. Performance Optimization

### 15.1 Image Caching

```dart
// core/utils/image_cache.dart
class ImageCacheUtil {
  static final ImageCache _cache = ImageCache();

  static void preloadImages(List<String> urls) {
    for (final url in urls) {
      _cache.putIfAbsent(
        url,
        () => NetworkImage(url),
      );
    }
  }

  static void clearCache() {
    _cache.clear();
    _cache.clearLiveImages();
  }
}
```

### 15.2 Lazy Loading

```dart
// core/widgets/lazy_list_view.dart
class LazyListView<T> extends StatelessWidget {
  final List<T> items;
  final Widget Function(BuildContext, T) itemBuilder;
  final Future<void> Function()? onEndReached;

  const LazyListView({
    required this.items,
    required this.itemBuilder,
    this.onEndReached,
  });

  @override
  Widget build(BuildContext context) {
    return ListView.builder(
      itemCount: items.length + 1,
      itemBuilder: (context, index) {
        if (index == items.length) {
          onEndReached?.call();
          return CircularProgressIndicator();
        }
        return itemBuilder(context, items[index]);
      },
    );
  }
}
```

---

## 16. Conclusion

This mobile architecture provides a robust, scalable, and maintainable foundation for the Rental Property Management mobile application. The design ensures:

- **Cross-Platform:** Single codebase for iOS and Android
- **Clean Architecture:** Separation of concerns with layers
- **Offline Support:** Queue-based offline operations
- **Security:** Secure token storage and biometric authentication
- **Performance:** Efficient caching and lazy loading
- **User Experience:** Intuitive, mobile-first design

The architecture is designed to scale as the platform grows, supporting millions of tenants with a smooth, responsive mobile experience.

---

## Approval

**Mobile Architect:** _________________  
**CTO:** _________________  
**Date:** _________________
