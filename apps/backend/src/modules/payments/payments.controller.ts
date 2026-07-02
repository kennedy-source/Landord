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
  UseGuards,
  HttpCode,
  HttpStatus,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { QueryPaymentDto } from './dto/query-payment.dto';
import { AuditLoggingInterceptor } from './audit-logging.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Tenant } from '../../common/decorators/tenant.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('payments')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@UseInterceptors(AuditLoggingInterceptor)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @ApiOperation({ summary: 'Create a new payment' })
  @ApiResponse({ status: 201, description: 'Payment created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 409, description: 'Duplicate payment' })
  create(@Body() createPaymentDto: CreatePaymentDto, @Request() req: any) {
    return this.paymentsService.create(req.user.organizationId, createPaymentDto);
  }

  @Get()
  @Tenant()
  @ApiOperation({ summary: 'Get all payments with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Payments retrieved successfully' })
  findAll(@Query() query: QueryPaymentDto, @Request() req: any) {
    return this.paymentsService.findAll(req.user.organizationId, query);
  }

  @Get(':id')
  @Tenant()
  @ApiOperation({ summary: 'Get a specific payment by ID' })
  @ApiResponse({ status: 200, description: 'Payment retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.paymentsService.findOne(id, req.user.organizationId);
  }

  @Patch(':id')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @ApiOperation({ summary: 'Update a payment' })
  @ApiResponse({ status: 200, description: 'Payment updated successfully' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  update(@Param('id') id: string, @Body() updatePaymentDto: UpdatePaymentDto, @Request() req: any) {
    return this.paymentsService.update(id, req.user.organizationId, updatePaymentDto);
  }

  @Post(':id/reverse')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reverse a completed payment' })
  @ApiResponse({ status: 200, description: 'Payment reversed successfully' })
  @ApiResponse({ status: 400, description: 'Payment cannot be reversed' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  reverse(@Param('id') id: string, @Body('reason') reason: string, @Request() req: any) {
    return this.paymentsService.reverse(id, req.user.organizationId, reason);
  }

  @Delete(':id')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete a payment' })
  @ApiResponse({ status: 200, description: 'Payment deleted successfully' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  remove(@Param('id') id: string, @Request() req: any) {
    return this.paymentsService.softDelete(id, req.user.organizationId);
  }
}
