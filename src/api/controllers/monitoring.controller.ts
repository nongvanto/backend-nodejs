import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ManagerPortalGuard } from '@application/auth/guards/manager-portal.guard';
import { PerformanceMonitoringService } from '@application/services/performance-monitoring.service';
import { ResponseService } from '@application/services/response.service';

@ApiTags('Monitoring')
@ApiBearerAuth()
@Controller('api/monitoring')
@UseGuards(ManagerPortalGuard)
export class MonitoringController {
  constructor(
    private readonly performanceMonitoringService: PerformanceMonitoringService,
    private readonly responseService: ResponseService,
  ) {}

  @ApiOperation({ summary: 'Get system performance metrics (Manager Only)' })
  @ApiResponse({ status: 200, description: 'System metrics retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @Get('system')
  async getSystemMetrics() {
    try {
      const systemMetrics = this.performanceMonitoringService.getSystemMetrics();
      return this.responseService.success('System metrics retrieved', systemMetrics);
    } catch (error) {
      return this.responseService.error('Failed to retrieve system metrics', error.message);
    }
  }

  @ApiOperation({ summary: 'Get performance metrics for operations (Manager Only)' })
  @ApiQuery({ name: 'operation', required: false, description: 'Filter by operation name' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of metrics to return', type: 'number' })
  @ApiResponse({ status: 200, description: 'Performance metrics retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @Get('performance')
  async getPerformanceMetrics(
    @Query('operation') operation?: string,
    @Query('limit') limit?: string,
  ) {
    try {
      const limitNum = limit ? parseInt(limit, 10) : 100;
      const metrics = this.performanceMonitoringService.getMetrics(operation, limitNum);
      return this.responseService.success('Performance metrics retrieved', metrics);
    } catch (error) {
      return this.responseService.error('Failed to retrieve performance metrics', error.message);
    }
  }

  @ApiOperation({ summary: 'Get average performance metrics by operation (Manager Only)' })
  @ApiQuery({ name: 'operation', required: false, description: 'Filter by operation name' })
  @ApiResponse({ status: 200, description: 'Average metrics retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @Get('performance/averages')
  async getAverageMetrics(@Query('operation') operation?: string) {
    try {
      const averages = this.performanceMonitoringService.getAverageMetrics(operation);
      return this.responseService.success('Average metrics retrieved', averages);
    } catch (error) {
      return this.responseService.error('Failed to retrieve average metrics', error.message);
    }
  }

  @ApiOperation({ summary: 'Get application health status (Manager Only)' })
  @ApiResponse({ status: 200, description: 'Health status retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @Get('health')
  async getHealthStatus() {
    try {
      const systemMetrics = this.performanceMonitoringService.getSystemMetrics();
      const recentMetrics = this.performanceMonitoringService.getMetrics(undefined, 10);
      
      const healthStatus = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: `${Math.round(systemMetrics.uptime / 3600)}h`,
        memoryUsage: {
          used: `${Math.round(systemMetrics.memoryUsage.heapUsed / 1024 / 1024)}MB`,
          total: `${Math.round(systemMetrics.memoryUsage.heapTotal / 1024 / 1024)}MB`,
          percentage: Math.round((systemMetrics.memoryUsage.heapUsed / systemMetrics.memoryUsage.heapTotal) * 100),
        },
        recentOperations: recentMetrics.length,
        slowOperations: recentMetrics.filter(m => m.duration > 1000).length,
      };

      // Determine health status based on metrics
      if (systemMetrics.memoryUsage.heapUsed > 500 * 1024 * 1024) {
        healthStatus.status = 'warning';
      }
      
      if (recentMetrics.filter(m => m.duration > 2000).length > 5) {
        healthStatus.status = 'critical';
      }

      return this.responseService.success('Health status retrieved', healthStatus);
    } catch (error) {
      return this.responseService.error('Failed to retrieve health status', error.message);
    }
  }
}