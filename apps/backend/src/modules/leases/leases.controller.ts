import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Request,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { LeasesService } from './leases.service';
import { CreateLeaseDto } from './dto/create-lease.dto';
import { UpdateLeaseDto } from './dto/update-lease.dto';
import { CreateLeaseAmendmentDto } from './dto/create-lease-amendment.dto';
import { CreateMeterReadingDto } from './dto/create-meter-reading.dto';
import { QueryLeaseDto } from './dto/query-lease.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Tenant } from '../../common/decorators/tenant.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('leases')
@ApiBearerAuth()
@Controller('leases')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class LeasesController {
  constructor(private readonly leasesService: LeasesService) {}

  @Post()
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @ApiOperation({ summary: 'Create a new lease' })
  @ApiResponse({ status: 201, description: 'Lease created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  @ApiResponse({ status: 409, description: 'Conflict - unit not available or overlapping lease' })
  create(@Body() createLeaseDto: CreateLeaseDto, @Request() req: any) {
    return this.leasesService.create(createLeaseDto, req.user.organizationId, req.user.id);
  }

  @Get()
  @Tenant()
  @ApiOperation({ summary: 'Get all leases with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Leases retrieved successfully' })
  findAll(@Query() query: QueryLeaseDto, @Request() req: any) {
    return this.leasesService.findAll(query, req.user.organizationId);
  }

  @Get(':id')
  @Tenant()
  @ApiOperation({ summary: 'Get a specific lease by ID' })
  @ApiResponse({ status: 200, description: 'Lease retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Lease not found' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.leasesService.findOne(id, req.user.organizationId);
  }

  @Patch(':id')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @ApiOperation({ summary: 'Update a lease' })
  @ApiResponse({ status: 200, description: 'Lease updated successfully' })
  @ApiResponse({ status: 404, description: 'Lease not found' })
  update(@Param('id') id: string, @Body() updateLeaseDto: UpdateLeaseDto, @Request() req: any) {
    return this.leasesService.update(id, updateLeaseDto, req.user.organizationId, req.user.id);
  }

  @Post(':id/activate')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate a draft lease' })
  @ApiResponse({ status: 200, description: 'Lease activated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - lease not in draft status' })
  activate(@Param('id') id: string, @Request() req: any) {
    return this.leasesService.activate(id, req.user.organizationId, req.user.id);
  }

  @Post(':id/terminate')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Terminate an active lease' })
  @ApiResponse({ status: 200, description: 'Lease terminated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - notice period not met' })
  terminate(@Param('id') id: string, @Body() body: { reason: string }, @Request() req: any) {
    return this.leasesService.terminate(id, body.reason, req.user.organizationId, req.user.id);
  }

  @Post(':id/renew')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renew a lease' })
  @ApiResponse({ status: 200, description: 'Lease renewed successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - invalid renewal data' })
  renew(
    @Param('id') id: string,
    @Body() renewalData: { endDate: Date; rentAmount?: number },
    @Request() req: any,
  ) {
    return this.leasesService.renew(id, renewalData, req.user.organizationId, req.user.id);
  }

  @Post(':id/amendments')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @ApiOperation({ summary: 'Create a lease amendment' })
  @ApiResponse({ status: 201, description: 'Amendment created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - lease not active' })
  createAmendment(@Param('id') id: string, @Body() amendmentDto: CreateLeaseAmendmentDto, @Request() req: any) {
    return this.leasesService.createAmendment(id, amendmentDto, req.user.organizationId, req.user.id);
  }

  @Post(':id/meter-readings')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @ApiOperation({ summary: 'Create a meter reading' })
  @ApiResponse({ status: 201, description: 'Meter reading created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - lease not active' })
  createMeterReading(@Param('id') id: string, @Body() readingDto: CreateMeterReadingDto, @Request() req: any) {
    return this.leasesService.createMeterReading(id, readingDto, req.user.organizationId, req.user.id);
  }

  @Get(':id/escalation')
  @Tenant()
  @ApiOperation({ summary: 'Calculate rent escalation for a lease' })
  @ApiResponse({ status: 200, description: 'Escalation calculated successfully' })
  calculateEscalation(@Param('id') id: string) {
    return this.leasesService.calculateEscalation(id);
  }

  @Get('expiring/check')
  @Tenant()
  @ApiOperation({ summary: 'Check for leases expiring soon' })
  @ApiResponse({ status: 200, description: 'Expiring leases retrieved successfully' })
  checkExpiring(@Query('days') days: number, @Request() req: any) {
    return this.leasesService.checkExpiringLeases(req.user.organizationId, days);
  }

  @Post('auto-renew/process')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process auto-renewals for eligible leases' })
  @ApiResponse({ status: 200, description: 'Auto-renewals processed successfully' })
  processAutoRenewals(@Request() req: any) {
    return this.leasesService.processAutoRenewals(req.user.organizationId);
  }

  @Delete(':id')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD)
  @ApiOperation({ summary: 'Soft delete a lease' })
  @ApiResponse({ status: 200, description: 'Lease deleted successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - cannot delete active lease' })
  remove(@Param('id') id: string, @Request() req: any) {
    return this.leasesService.remove(id, req.user.organizationId, req.user.id);
  }
}
