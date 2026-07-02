import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Request,
  HttpCode,
  HttpStatus,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ReceiptsService } from './receipts.service';
import { CreateReceiptDto } from './dto/create-receipt.dto';
import { AuditLoggingInterceptor } from '../payments/audit-logging.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Tenant } from '../../common/decorators/tenant.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Receipts')
@ApiBearerAuth()
@Controller('receipts')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@UseInterceptors(AuditLoggingInterceptor)
export class ReceiptsController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @Post()
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @ApiOperation({ summary: 'Create a new receipt' })
  @ApiResponse({ status: 201, description: 'Receipt created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  create(@Body() createReceiptDto: CreateReceiptDto, @Request() req: any) {
    return this.receiptsService.create(createReceiptDto, req.user.organizationId);
  }

  @Get()
  @Tenant()
  @ApiOperation({ summary: 'Get all receipts' })
  @ApiResponse({ status: 200, description: 'Receipts retrieved successfully' })
  findAll(@Query('paymentId') paymentId?: string, @Request() req?: any) {
    return this.receiptsService.findAll(paymentId, req?.user?.organizationId);
  }

  @Get(':id')
  @Tenant()
  @ApiOperation({ summary: 'Get a specific receipt by ID' })
  @ApiResponse({ status: 200, description: 'Receipt retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Receipt not found' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.receiptsService.findOne(id, req.user.organizationId);
  }

  @Get('number/:receiptNumber')
  @Tenant()
  @ApiOperation({ summary: 'Get a receipt by receipt number' })
  @ApiResponse({ status: 200, description: 'Receipt retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Receipt not found' })
  findByReceiptNumber(@Param('receiptNumber') receiptNumber: string, @Request() req: any) {
    return this.receiptsService.findByReceiptNumber(receiptNumber, req.user.organizationId);
  }

  @Post(':id/cancel')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a receipt' })
  @ApiResponse({ status: 200, description: 'Receipt cancelled successfully' })
  @ApiResponse({ status: 400, description: 'Receipt cannot be cancelled' })
  @ApiResponse({ status: 404, description: 'Receipt not found' })
  cancel(@Param('id') id: string, @Body('reason') reason: string, @Request() req: any) {
    return this.receiptsService.cancel(id, reason, req.user.organizationId);
  }

  @Post(':id/reissue')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reissue a cancelled receipt' })
  @ApiResponse({ status: 200, description: 'Receipt reissued successfully' })
  @ApiResponse({ status: 400, description: 'Receipt cannot be reissued' })
  @ApiResponse({ status: 404, description: 'Receipt not found' })
  reissue(@Param('id') id: string, @Request() req: any) {
    return this.receiptsService.reissue(id, req.user.organizationId);
  }
}
