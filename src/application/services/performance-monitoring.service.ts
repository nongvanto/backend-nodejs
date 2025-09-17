import { Injectable } from '@nestjs/common';
import { LoggerService } from '@application/services/logger.service';

export interface PerformanceMetric {
  operation: string;
  duration: number;
  metadata?: Record<string, any>;
  timestamp: Date;
}

export interface SystemMetrics {
  memoryUsage: NodeJS.MemoryUsage;
  uptime: number;
  timestamp: Date;
}

@Injectable()
export class PerformanceMonitoringService {
  private metrics: PerformanceMetric[] = [];
  private readonly MAX_METRICS = 1000; // Keep only last 1000 metrics

  constructor(private readonly logger: LoggerService) {
    // Start periodic system monitoring
    this.startSystemMonitoring();
  }

  /**
   * Track the performance of an operation
   */
  trackOperation<T>(
    operationName: string,
    operation: () => Promise<T> | T,
    metadata?: Record<string, any>
  ): Promise<T> | T {
    const startTime = Date.now();

    const logMetric = (duration: number) => {
      const metric: PerformanceMetric = {
        operation: operationName,
        duration,
        metadata,
        timestamp: new Date(),
      };

      this.addMetric(metric);

      // Log slow operations (over 500ms)
      if (duration > 500) {
        this.logger.warning(
          `Slow operation detected: ${operationName} - ${duration}ms`,
          {
            module: 'PerformanceMonitoringService',
            method: 'trackOperation',
          }
        );
      }
    };

    const operationResult = operation();
    
    if (operationResult instanceof Promise || typeof (operationResult as any)?.then === 'function') {
      return Promise.resolve(operationResult).then((result) => {
        logMetric(Date.now() - startTime);
        return result;
      }) as Promise<T>;
    } else {
      const result = operationResult as T;
      logMetric(Date.now() - startTime);
      return result;
    }
  }

  /**
   * Track database query performance
   */
  trackDatabaseQuery<T>(
    queryType: string,
    collection: string,
    query: () => Promise<T>,
    queryDetails?: Record<string, any>
  ): Promise<T> {
    return this.trackOperation(
      `db:${queryType}:${collection}`,
      query,
      queryDetails
    ) as Promise<T>;
  }

  /**
   * Get performance metrics for analysis
   */
  getMetrics(operation?: string, limit: number = 100): PerformanceMetric[] {
    let filteredMetrics = this.metrics;

    if (operation) {
      filteredMetrics = this.metrics.filter(m => m.operation.includes(operation));
    }

    return filteredMetrics
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  /**
   * Get average performance metrics
   */
  getAverageMetrics(operation?: string): {
    operation: string;
    averageDuration: number;
    minDuration: number;
    maxDuration: number;
    count: number;
  }[] {
    const metrics = operation 
      ? this.metrics.filter(m => m.operation.includes(operation))
      : this.metrics;

    const groupedMetrics = metrics.reduce((acc, metric) => {
      if (!acc[metric.operation]) {
        acc[metric.operation] = [];
      }
      acc[metric.operation].push(metric.duration);
      return acc;
    }, {} as Record<string, number[]>);

    return Object.entries(groupedMetrics).map(([op, durations]) => ({
      operation: op,
      averageDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
      minDuration: Math.min(...durations),
      maxDuration: Math.max(...durations),
      count: durations.length,
    }));
  }

  /**
   * Get system performance metrics
   */
  getSystemMetrics(): SystemMetrics {
    return {
      memoryUsage: process.memoryUsage(),
      uptime: process.uptime(),
      timestamp: new Date(),
    };
  }

  /**
   * Clear old metrics to prevent memory leaks
   */
  clearOldMetrics(): void {
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics = this.metrics
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, this.MAX_METRICS);
    }
  }

  private addMetric(metric: PerformanceMetric): void {
    this.metrics.push(metric);
    this.clearOldMetrics();
  }

  private startSystemMonitoring(): void {
    // Log system metrics every 5 minutes
    setInterval(() => {
      const systemMetrics = this.getSystemMetrics();
      
      this.logger.logger(
        `System metrics - Memory: ${Math.round(systemMetrics.memoryUsage.heapUsed / 1024 / 1024)}MB/${Math.round(systemMetrics.memoryUsage.heapTotal / 1024 / 1024)}MB, Uptime: ${Math.round(systemMetrics.uptime / 3600)}h`,
        {
          module: 'PerformanceMonitoringService',
          method: 'startSystemMonitoring',
        }
      );

      // Alert on high memory usage (over 500MB)
      if (systemMetrics.memoryUsage.heapUsed > 500 * 1024 * 1024) {
        this.logger.warning(
          `High memory usage detected: ${Math.round(systemMetrics.memoryUsage.heapUsed / 1024 / 1024)}MB/${Math.round(systemMetrics.memoryUsage.heapTotal / 1024 / 1024)}MB`,
          {
            module: 'PerformanceMonitoringService',
            method: 'startSystemMonitoring',
          }
        );
      }
    }, 5 * 60 * 1000); // 5 minutes
  }
}