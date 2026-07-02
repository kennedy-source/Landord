import { Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private readonly client: Redis;

  constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0'),
    });

    this.client.on('connect', () => {
      this.logger.log('Redis connected successfully');
    });

    this.client.on('error', (err) => {
      this.logger.error(`Redis error: ${err.message}`);
    });
  }

  async get(key: string): Promise<string | null> {
    try {
      return await this.client.get(key);
    } catch (error) {
      this.logger.error(`Cache get error for key ${key}: ${(error as Error).message}`);
      return null;
    }
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    try {
      if (ttl) {
        await this.client.setex(key, ttl, value);
      } else {
        await this.client.set(key, value);
      }
    } catch (error) {
      this.logger.error(`Cache set error for key ${key}: ${(error as Error).message}`);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (error) {
      this.logger.error(`Cache delete error for key ${key}: ${(error as Error).message}`);
    }
  }

  async delPattern(pattern: string): Promise<void> {
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } catch (error) {
      this.logger.error(`Cache delete pattern error for ${pattern}: ${(error as Error).message}`);
    }
  }

  async invalidatePattern(pattern: string): Promise<void> {
    await this.delPattern(pattern);
  }

  async setWithTenant(tenantId: string, key: string, value: string, ttl?: number): Promise<void> {
    const tenantKey = `tenant:${tenantId}:${key}`;
    await this.set(tenantKey, value, ttl);
  }

  async getWithTenant(tenantId: string, key: string): Promise<string | null> {
    const tenantKey = `tenant:${tenantId}:${key}`;
    return await this.get(tenantKey);
  }

  async delWithTenant(tenantId: string, key: string): Promise<void> {
    const tenantKey = `tenant:${tenantId}:${key}`;
    await this.del(tenantKey);
  }

  async invalidateTenant(tenantId: string): Promise<void> {
    await this.delPattern(`tenant:${tenantId}:*`);
  }

  async disconnect(): Promise<void> {
    await this.client.quit();
  }
}
