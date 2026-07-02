# Monitoring Strategy
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** MONITORING-001

---

## 1. Monitoring Overview

### 1.1 Monitoring Philosophy

- **Observability:** Understand system behavior through metrics, logs, and traces
- **Proactive:** Detect issues before users do
- **Comprehensive:** Monitor all layers of the stack
- **Actionable:** Alerts should be actionable
- **Continuous:** Monitoring is continuous, not periodic

### 1.2 Monitoring Stack

**Metrics:** Prometheus, Grafana  
**Logs:** ELK Stack (Elasticsearch, Logstash, Kibana)  
**Traces:** Jaeger  
**Error Tracking:** Sentry  
**APM:** New Relic / Datadog  
**Uptime:** UptimeRobot / Pingdom

---

## 2. Application Monitoring

### 2.1 Key Metrics

**Application Metrics:**
- Request rate (requests/second)
- Response time (p50, p95, p99)
- Error rate (4xx, 5xx)
- Throughput
- Queue depth
- Cache hit rate

**Business Metrics:**
- Active users
- Payment success rate
- Notification delivery rate
- API usage per tenant

### 2.2 Prometheus Metrics

```typescript
// Custom metrics
import { Counter, Histogram, Gauge } from 'prom-client';

const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
});

const httpRequestTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

const activeUsers = new Gauge({
  name: 'active_users',
  help: 'Number of active users',
  labelNames: ['organization_id'],
});

const paymentSuccessRate = new Gauge({
  name: 'payment_success_rate',
  help: 'Payment success rate',
  labelNames: ['provider'],
});
```

### 2.3 Grafana Dashboards

**Dashboard 1: Application Overview**
- Request rate
- Response time (p95)
- Error rate
- Active users
- Queue depth

**Dashboard 2: Database Performance**
- Connection pool usage
- Query duration (p95)
- Slow queries
- Cache hit rate
- Replication lag

**Dashboard 3: Business Metrics**
- Payment success rate
- Notification delivery rate
- Active tenants
- Revenue (daily, weekly, monthly)

---

## 3. Infrastructure Monitoring

### 3.1 Infrastructure Metrics

**EC2 Metrics:**
- CPU utilization
- Memory utilization
- Disk usage
- Network I/O
- Status checks

**RDS Metrics:**
- CPU utilization
- Memory utilization
- Database connections
- Read/write latency
- Storage usage

**ElastiCache Metrics:**
- CPU utilization
- Memory utilization
- Cache hit rate
- Evictions
- Connections

**ALB Metrics:**
- Request count
- Target response time
- HTTP 4xx/5xx codes
- Healthy/unhealthy hosts

### 3.2 CloudWatch Alarms

```yaml
Alarms:
  - AlarmName: APIHighCPU
    MetricName: CPUUtilization
    Namespace: AWS/EC2
    Statistic: Average
    Period: 300
    EvaluationPeriods: 2
    Threshold: 80
    ComparisonOperator: GreaterThanThreshold
    
  - AlarmName: DatabaseHighConnections
    MetricName: DatabaseConnections
    Namespace: AWS/RDS
    Statistic: Average
    Period: 300
    EvaluationPeriods: 2
    Threshold: 80
    ComparisonOperator: GreaterThanThreshold
    
  - AlarmName: HighErrorRate
    MetricName: HTTPCode_Target_5XX_Count
    Namespace: AWS/ApplicationELB
    Statistic: Sum
    Period: 60
    EvaluationPeriods: 1
    Threshold: 10
    ComparisonOperator: GreaterThanThreshold
```

---

## 4. Log Management

### 4.1 Logging Strategy

**Log Levels:**
- ERROR: Errors that require immediate attention
- WARN: Warning messages
- INFO: Informational messages
- DEBUG: Debug messages (development only)

**Log Format:** JSON structured logs

```typescript
// Structured logging example
logger.info('User login', {
  userId: user.id,
  organizationId: user.organizationId,
  ipAddress: request.ip,
  userAgent: request.headers['user-agent'],
  timestamp: new Date(),
});
```

### 4.2 ELK Stack Configuration

**Logstash Pipeline:**

```conf
input {
  beats {
    port => 5044
  }
}

filter {
  grok {
    match => { "message" => "%{TIMESTAMP_ISO8601:timestamp} %{LOGLEVEL:level} %{GREEDYDATA:message}" }
  }
  
  date {
    match => ["timestamp", "ISO8601"]
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "rental-platform-%{+YYYY.MM.dd}"
  }
}
```

### 4.3 Kibana Dashboards

**Dashboard 1: Error Logs**
- Error rate over time
- Error by type
- Error by service
- Error by tenant

**Dashboard 2: Audit Logs**
- User activity
- Permission denials
- Data access patterns
- Suspicious activity

---

## 5. Distributed Tracing

### 5.1 Tracing Strategy

**Tool:** Jaeger

**Trace Context:**
- Trace ID: Unique identifier for the entire request
- Span ID: Unique identifier for each operation
- Parent Span ID: Parent span for nested operations

### 5.2 OpenTelemetry Integration

```typescript
import { trace } from '@opentelemetry/api';

const tracer = trace.getTracer('rental-platform');

async function handleRequest(request: Request) {
  const span = tracer.startSpan('handleRequest');
  
  try {
    const user = await this.getUser(request.userId, span);
    const property = await this.getProperty(request.propertyId, span);
    return { user, property };
  } finally {
    span.end();
  }
}
```

### 5.3 Jaeger Dashboard

**Views:**
- Service dependency graph
- Trace search
- Trace timeline
- Span analysis

---

## 6. Error Tracking

### 6.1 Error Tracking Strategy

**Tool:** Sentry

**Error Context:**
- User information
- Request information
- Stack trace
- Environment information
- Custom tags

### 6.2 Sentry Integration

```typescript
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
});

// Capture errors
try {
  await this.processPayment(payment);
} catch (error) {
  Sentry.captureException(error, {
    tags: {
      paymentId: payment.id,
      provider: payment.provider,
    },
  });
  throw error;
}
```

### 6.3 Error Alerts

**Alert Conditions:**
- Error rate >1% (5 minutes)
- New error type detected
- Error rate increase >50% (1 hour)
- Critical error (payment failure, auth failure)

---

## 7. Uptime Monitoring

### 7.1 Uptime Monitoring Strategy

**Tools:**
- UptimeRobot (external monitoring)
- Pingdom (external monitoring)
- Internal health checks

**Endpoints to Monitor:**
- API health check: `https://api.rentalplatform.com/health`
- Web app: `https://app.rentalplatform.com`
- Mobile API: `https://api.rentalplatform.com/api/v1`

### 7.2 Health Check Endpoint

```typescript
@Get('health')
async healthCheck() {
  const health = {
    status: 'ok',
    timestamp: new Date(),
    services: {
      database: await this.checkDatabase(),
      redis: await this.checkRedis(),
      queue: await this.checkQueue(),
    },
  };

  const isHealthy = Object.values(health.services).every(s => s.status === 'ok');
  
  return isHealthy ? health : new ServiceUnavailableException(health);
}
```

---

## 8. Alerting Strategy

### 8.1 Alert Levels

**Critical:**
- Service down
- Payment processing failure
- Database down
- Security breach

**Warning:**
- High error rate
- Slow response time
- High CPU/memory usage
- Disk space low

**Info:**
- Deployment completed
- Backup completed
- Scheduled maintenance

### 8.2 Alert Channels

**Critical:** PagerDuty, SMS, Phone call  
**Warning:** Slack, Email  
**Info:** Slack, Email

### 8.3 Alert Escalation

**Level 1 (5 minutes):** Slack notification  
**Level 2 (15 minutes):** Email notification  
**Level 3 (30 minutes):** SMS notification  
**Level 4 (60 minutes):** Phone call

---

## 9. Performance Monitoring

### 9.1 Performance Metrics

**Web Performance:**
- First Contentful Paint (FCP)
- Largest Contentful Paint (LCP)
- Time to Interactive (TTI)
- Cumulative Layout Shift (CLS)
- First Input Delay (FID)

**API Performance:**
- Response time (p50, p95, p99)
- Throughput
- Error rate

**Database Performance:**
- Query duration (p95)
- Slow queries
- Connection pool usage

### 9.2 Performance Budgets

**Web Performance:**
- FCP < 1.8s
- LCP < 2.5s
- TTI < 3.8s
- CLS < 0.1
- FID < 100ms

**API Performance:**
- p50 < 100ms
- p95 < 500ms
- p99 < 1s

---

## 10. Security Monitoring

### 10.1 Security Metrics

**Security Events:**
- Failed authentication attempts
- Permission denials
- SQL injection attempts
- XSS attempts
- Rate limit violations
- Suspicious IP addresses

### 10.2 Security Alerts

**Alert Conditions:**
- >10 failed auth attempts per minute per IP
- >100 permission denials per hour per tenant
- SQL injection attempt detected
- XSS attempt detected
- Suspicious IP address detected

---

## 11. Business Monitoring

### 11.1 Business Metrics

**User Metrics:**
- Daily active users (DAU)
- Monthly active users (MAU)
- User retention rate
- Churn rate

**Revenue Metrics:**
- Monthly recurring revenue (MRR)
- Annual recurring revenue (ARR)
- Average revenue per user (ARPU)
- Customer lifetime value (LTV)

**Feature Metrics:**
- Feature usage rate
- Time to first value
- User engagement score

### 11.2 Business Dashboards

**Dashboard 1: User Metrics**
- DAU/MAU
- User retention
- Churn rate
- User growth

**Dashboard 2: Revenue Metrics**
- MRR/ARR
- Revenue by plan
- Revenue by country
- Revenue trend

---

## 12. Monitoring Best Practices

### 12.1 Best Practices

- **Monitor everything:** Don't assume something is working
- **Set meaningful thresholds:** Avoid alert fatigue
- **Use structured logs:** Easy to parse and analyze
- **Correlate metrics:** Understand relationships between metrics
- **Review alerts regularly:** Adjust thresholds as needed
- **Document runbooks:** Have procedures for common issues

### 12.2 Runbook Template

```markdown
# Alert: High Error Rate

## Severity: Critical

## Trigger:
Error rate >1% for 5 minutes

## Impact:
Users may experience errors when using the platform

## Investigation Steps:
1. Check Grafana dashboard for error rate
2. Check Sentry for recent errors
3. Check application logs
4. Check infrastructure metrics

## Resolution Steps:
1. Identify root cause
2. Implement fix
3. Deploy fix
4. Verify error rate returns to normal

## Escalation:
If not resolved in 30 minutes, escalate to on-call engineer
```

---

## 13. Conclusion

This monitoring strategy provides a comprehensive approach to observability for the Rental Property Management SaaS Platform. The strategy ensures:

- **Visibility:** Complete visibility into system behavior
- **Proactivity:** Detect issues before users do
- **Actionability:** Alerts are actionable with clear procedures
- **Comprehensiveness:** Monitor all layers of the stack
- **Continuity:** Continuous monitoring and improvement

All team members are expected to follow this strategy and contribute to maintaining a robust monitoring system.

---

## Approval

**DevOps Lead:** _________________  
**CTO:** _________________  
**Date:** _________________
