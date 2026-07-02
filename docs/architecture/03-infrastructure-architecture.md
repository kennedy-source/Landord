# Infrastructure Architecture
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** INFRA-ARCH-001

---

## 1. Infrastructure Overview

### 1.1 Cloud Provider

**Primary Provider:** AWS (Amazon Web Services)

**Rationale:**
- Global presence with regions in Africa (Cape Town)
- Comprehensive service offerings
- Strong reliability and security
- Excellent documentation and support
- Cost-effective at scale
- Mature ecosystem

**Alternative Providers (for multi-cloud strategy):**
- Google Cloud Platform (GCP)
- Microsoft Azure

### 1.2 Infrastructure Goals

- **High Availability:** 99.9% uptime SLA
- **Scalability:** Horizontal and vertical scaling
- **Security:** Defense-in-depth security
- **Cost Efficiency:** Optimize for cost at scale
- **Disaster Recovery:** Multi-region redundancy
- **Compliance:** Data residency requirements

---

## 2. Network Architecture

### 2.1 VPC Design

**VPC Configuration:**
- **CIDR Block:** 10.0.0.0/16
- **Subnets:**
  - Public subnets: 10.0.1.0/24, 10.0.2.0/24
  - Private subnets: 10.0.10.0/24, 10.0.11.0/24
  - Database subnets: 10.0.20.0/24, 10.0.21.0/24

**Subnet Layout:**
```
VPC: 10.0.0.0/16
├── Public Subnets (10.0.1.0/24, 10.0.2.0/24)
│   ├── Load Balancer
│   ├── NAT Gateway
│   └── Bastion Host
├── Private Subnets (10.0.10.0/24, 10.0.11.0/24)
│   ├── Application Servers
│   ├── Redis
│   └── Queue Workers
└── Database Subnets (10.0.20.0/24, 10.0.21.0/24)
    ├── PostgreSQL Primary
    ├── PostgreSQL Replicas
    └── ElastiCache
```

### 2.2 Security Groups

**Load Balancer Security Group:**
- Inbound: HTTPS (443) from 0.0.0.0/0
- Outbound: All traffic to application servers

**Application Server Security Group:**
- Inbound: HTTP (80) from load balancer
- Inbound: SSH (22) from bastion host
- Outbound: All traffic

**Database Security Group:**
- Inbound: PostgreSQL (5432) from application servers
- Outbound: No outbound traffic

**Redis Security Group:**
- Inbound: Redis (6379) from application servers
- Outbound: No outbound traffic

### 2.3 Network ACLs

**Public Subnet ACL:**
- Allow HTTPS (443) from 0.0.0.0/0
- Allow HTTP (80) from 0.0.0.0/0
- Allow ephemeral ports (1024-65535)

**Private Subnet ACL:**
- Allow HTTP (80) from load balancer
- Allow ephemeral ports (1024-65535)

---

## 3. Compute Architecture

### 3.1 Application Servers

**EC2 Instances:**
- **Instance Type:** t3.medium (initial), m5.large (production)
- **AMI:** Amazon Linux 2023
- **Auto Scaling:** Min 2, Max 20
- **Launch Template:** Pre-configured with Docker

**Auto Scaling Configuration:**
```yaml
AutoScalingGroup:
  MinSize: 2
  MaxSize: 20
  DesiredCapacity: 4
  TargetTrackingPolicy:
    TargetValue: 70
    PredefinedMetricType: ASGAverageCPUUtilization
```

### 3.2 Container Orchestration

**Initial Deployment:** Docker Compose  
**Future Deployment:** AWS ECS or Kubernetes

**ECS Configuration:**
```yaml
TaskDefinition:
  Family: rental-platform-api
  NetworkMode: awsvpc
  RequiresCompatibilities:
    - FARGATE
  Cpu: 512
  Memory: 1024
  ContainerDefinitions:
    - Name: api
      Image: rental-platform-api:latest
      PortMappings:
        - ContainerPort: 3000
      Environment:
        - Name: NODE_ENV
          Value: production
      Secrets:
        - Name: DATABASE_URL
          ValueFrom: arn:aws:secretsmanager:...
```

### 3.3 Load Balancing

**Application Load Balancer (ALB):**
- **Type:** Application Load Balancer
- **Scheme:** Internet-facing
- **Listeners:** HTTPS (443)
- **Target Groups:** API servers, Web servers
- **Health Checks:** HTTP /health endpoint

**ALB Configuration:**
```yaml
LoadBalancer:
  Type: application
  Scheme: internet-facing
  Subnets:
    - subnet-public-1a
    - subnet-public-1b
  Listeners:
    - Port: 443
      Protocol: HTTPS
      Certificates:
        - CertificateArn: arn:aws:acm:...
      DefaultActions:
        - Type: forward
          TargetGroupArn: arn:aws:elasticloadbalancing:...
```

---

## 4. Storage Architecture

### 4.1 Database Storage

**Amazon RDS for PostgreSQL:**
- **Instance Class:** db.r6g.large (initial), db.r6g.xlarge (production)
- **Storage:** 100 GB GP3 SSD (auto-scaling to 1 TB)
- **IOPS:** 3,000 baseline, 12,000 max
- **Multi-AZ:** Yes
- **Read Replicas:** 2
- **Backup Retention:** 30 days
- **Maintenance Window:** Sunday 3:00 AM UTC

**RDS Configuration:**
```yaml
DBInstance:
  Engine: postgres
  EngineVersion: 15.4
  DBInstanceClass: db.r6g.large
  AllocatedStorage: 100
  StorageType: gp3
  Iops: 3000
  StorageEncrypted: true
  MultiAZ: true
  BackupRetentionPeriod: 30
  PreferredMaintenanceWindow: sun:03:00-sun:04:00
```

### 4.2 Object Storage

**Amazon S3:**
- **Buckets:**
  - `rental-platform-documents` (documents, images)
  - `rental-platform-reports` (generated reports)
  - `rental-platform-backups` (database backups)
- **Storage Class:** Standard (frequently accessed)
- **Lifecycle Policy:** Transition to Intelligent-Tiering after 90 days
- **Versioning:** Enabled
- **Encryption:** Server-side encryption (SSE-S3)

**S3 Configuration:**
```yaml
S3Bucket:
  BucketName: rental-platform-documents
  VersioningConfiguration:
    Status: Enabled
  ServerSideEncryptionConfiguration:
    - ServerSideEncryptionByDefault:
        SSEAlgorithm: AES256
  LifecycleConfiguration:
    Rules:
      - Id: TransitionToIntelligentTiering
        Status: Enabled
        Transitions:
          - TransitionInDays: 90
            StorageClass: INTELLIGENT_TIERING
```

### 4.3 Cache Storage

**Amazon ElastiCache for Redis:**
- **Node Type:** cache.r6g.large
- **Number of Nodes:** 3 (cluster mode disabled)
- **Multi-AZ:** Yes
- **Replication:** Yes (1 replica)
- **Engine Version:** 7.0
- **Automatic Failover:** Yes
- **Snapshot Retention:** 7 days

**Redis Configuration:**
```yaml
RedisCluster:
  CacheNodeType: cache.r6g.large
  NumCacheNodes: 3
  Engine: redis
  EngineVersion: 7.0
  ReplicationGroupDescription: Rental Platform Cache
  AutomaticFailoverEnabled: true
  SnapshotRetentionLimit: 7
  SnapshotWindow: 03:00-05:00
```

---

## 5. CDN Architecture

### 5.1 CloudFront Distribution

**Configuration:**
- **Origin:** S3 buckets + ALB
- **Cache Behavior:**
  - Static assets: Cache for 1 year
  - API responses: No cache
  - Images: Cache for 30 days
- **Geo Restriction:** None (global access)
- **Price Class:** Price Class 100 (US, Europe, Israel)

**CloudFront Configuration:**
```yaml
CloudFrontDistribution:
  Enabled: true
  Origins:
    - Id: S3Origin
      DomainName: rental-platform-documents.s3.amazonaws.com
      S3OriginConfig:
        OriginAccessIdentity: origin-access-identity/cloudfront/...
    - Id: APIOrigin
      DomainName: api.rentalplatform.com
      CustomOriginConfig:
        OriginProtocolPolicy: https-only
  DefaultCacheBehavior:
    TargetOriginId: S3Origin
    ViewerProtocolPolicy: redirect-to-https
    AllowedMethods:
      - GET
      - HEAD
      - OPTIONS
    CachedMethods:
      - GET
      - HEAD
    ForwardedValues:
      QueryString: false
      Cookies:
        Forward: none
    MinTTL: 0
    DefaultTTL: 86400
    MaxTTL: 31536000
```

---

## 6. DNS Architecture

### 6.1 Route 53 Configuration

**Hosted Zone:** `rentalplatform.com`

**Records:**
```
A Record: api.rentalplatform.com → ALB DNS name
A Record: app.rentalplatform.com → ALB DNS name
A Record: www.rentalplatform.com → ALB DNS name
CNAME: docs.rentalplatform.com → CloudFront distribution
MX Record: rentalplatform.com → SES endpoint
TXT Record: _dmarc.rentalplatform.com → v=DMARC1;p=quarantine;rua=mailto:dmarc@rentalplatform.com
```

### 6.2 SSL/TLS Certificates

**Certificate Manager (ACM):**
- **Domain:** *.rentalplatform.com
- **Validation:** DNS validation
- **Auto-renewal:** Enabled

---

## 7. Monitoring & Logging

### 7.1 CloudWatch

**Metrics:**
- EC2 CPU utilization
- ALB request count, latency, error rate
- RDS CPU, connections, storage
- ElastiCache CPU, memory, connections
- Lambda invocations, errors, duration

**CloudWatch Alarms:**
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
```

### 7.2 CloudWatch Logs

**Log Groups:**
- `/aws/lambda/*` (Lambda functions)
- `/aws/ec2/*` (EC2 instances)
- `/aws/rds/*` (RDS instances)
- `/aws/elasticache/*` (ElastiCache)
- `/aws/elasticbeanstalk/*` (Elastic Beanstalk)

**Log Retention:** 30 days

### 7.3 X-Ray

**Distributed Tracing:**
- Enable X-Ray for API services
- Trace requests across services
- Identify performance bottlenecks

---

## 8. Security Infrastructure

### 8.1 AWS WAF

**Web Application Firewall Rules:**
- Block SQL injection attempts
- Block XSS attempts
- Rate limiting per IP
- Geo-blocking (if needed)

**WAF Configuration:**
```yaml
WebACL:
  Name: RentalPlatformWAF
  DefaultAction:
    Allow: {}
  Rules:
    - Name: AWSManagedRulesCommonRuleSet
      Priority: 1
      Statement:
        ManagedRuleGroupStatement:
          VendorName: AWS
          Name: AWSManagedRulesCommonRuleSet
    - Name: RateLimitRule
      Priority: 2
      Statement:
        RateBasedStatement:
          Limit: 1000
          AggregateKeyType: IP
```

### 8.2 AWS Shield

**DDoS Protection:**
- AWS Shield Standard (included)
- AWS Shield Advanced (optional for production)

### 8.3 Secrets Manager

**Secrets Storage:**
- Database credentials
- API keys (payment providers, SMS gateway)
- JWT signing keys
- Encryption keys

**Secrets Manager Configuration:**
```yaml
Secret:
  Name: rental-platform/database
  Description: Database credentials
  SecretString:
    username: dbadmin
    password: ${password}
    host: db.example.com
    port: 5432
    dbname: rental_platform
  RotationRules:
    AutomaticallyAfterDays: 90
```

---

## 9. Disaster Recovery

### 9.1 Backup Strategy

**Database Backups:**
- Automated daily backups
- Point-in-time recovery (PITR) - 30 days
- Cross-region snapshot replication

**S3 Backups:**
- Versioning enabled
- Cross-region replication
- Lifecycle policies

### 9.2 Multi-Region Deployment

**Primary Region:** eu-central-1 (Frankfurt)  
**DR Region:** eu-west-1 (Ireland)

**Failover Strategy:**
- DNS failover with Route 53
- Read replicas in DR region
- Warm standby infrastructure

---

## 10. Cost Optimization

### 10.1 Cost Saving Strategies

**Compute:**
- Use Reserved Instances for baseline load
- Use Spot Instances for non-critical workloads
- Auto-scaling to match demand

**Storage:**
- S3 Intelligent-Tiering for infrequent access
- Lifecycle policies to move old data
- Delete old snapshots

**Database:**
- Right-size instances
- Use read replicas for read-heavy workloads
- Enable compression

### 10.2 Cost Monitoring

**AWS Cost Explorer:**
- Track costs by service
- Set budget alerts
- Analyze cost trends

**AWS Budgets:**
```yaml
Budget:
  Name: MonthlyBudget
  Limit: 5000
  TimeUnit: MONTHLY
  NotificationWithSubscribers:
    - Subscribers:
        - emailAddress: finance@rentalplatform.com
      Notification:
        ComparisonOperator: GREATER_THAN
        NotificationType: ACTUAL
        Threshold: 90
```

---

## 11. Infrastructure as Code

### 11.1 Terraform

**Terraform Structure:**
```
terraform/
├── modules/
│   ├── vpc/
│   ├── ec2/
│   ├── rds/
│   ├── s3/
│   └── alb/
├── environments/
│   ├── dev/
│   ├── staging/
│   └── production/
└── main.tf
```

**Terraform Example:**
```hcl
# modules/vpc/main.tf
resource "aws_vpc" "main" {
  cidr_block           = var.vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name        = "${var.project_name}-vpc"
    Environment = var.environment
  }
}

resource "aws_subnet" "public" {
  count             = length(var.availability_zones)
  vpc_id            = aws_vpc.main.id
  cidr_block        = cidrsubnet(var.vpc_cidr, 8, count.index)
  availability_zone = var.availability_zones[count.index]

  tags = {
    Name = "${var.project_name}-public-${count.index}"
  }
}
```

### 11.2 CI/CD Integration

**Terraform in CI/CD:**
- Terraform plan on pull requests
- Terraform apply on merge to main
- Automated testing of infrastructure changes

---

## 12. Conclusion

This infrastructure architecture provides a solid foundation for the Rental Property Management SaaS Platform. The design prioritizes:

- **High Availability:** Multi-AZ deployment with auto-scaling
- **Security:** Defense-in-depth with WAF, security groups, and encryption
- **Scalability:** Horizontal scaling with auto-scaling groups
- **Cost Efficiency:** Right-sized resources with cost optimization
- **Disaster Recovery:** Multi-region deployment with backups

The infrastructure is designed to grow with the platform, supporting the journey from 10 landlords to 100,000+ landlords.

---

## Approval

**Infrastructure Architect:** _________________  
**CTO:** _________________  
**Date:** _________________
