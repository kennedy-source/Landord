import { Controller, Get, Request, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Dashboard statistics retrieved successfully' })
  async getStats(@Request() req: any) {
    return this.dashboardService.getStats(req.user.organizationId);
  }

  @Get('revenue')
  @ApiOperation({ summary: 'Get monthly revenue data' })
  @ApiResponse({ status: 200, description: 'Revenue data retrieved successfully' })
  async getRevenue(@Request() req: any) {
    return this.dashboardService.getRevenue(req.user.organizationId);
  }

  @Get('occupancy')
  @ApiOperation({ summary: 'Get occupancy rate data' })
  @ApiResponse({ status: 200, description: 'Occupancy data retrieved successfully' })
  async getOccupancy(@Request() req: any) {
    return this.dashboardService.getOccupancy(req.user.organizationId);
  }
}
