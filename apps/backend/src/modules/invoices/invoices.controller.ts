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
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { InvoiceStatus } from '@prisma/client';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Tenant } from '../../common/decorators/tenant.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('invoices')
@ApiBearerAuth()
@Controller('invoices')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Post()
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @ApiOperation({ summary: 'Create a new invoice' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  create(@Body() createInvoiceDto: CreateInvoiceDto, @Request() req: any) {
    return this.invoicesService.create(createInvoiceDto, req.user.organizationId, req.user.id);
  }

  @Get()
  @Tenant()
  @ApiOperation({ summary: 'Get all invoices with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Invoices retrieved successfully' })
  findAll(@Query() query: PaginationDto & { leaseId?: string; status?: InvoiceStatus }, @Request() req: any) {
    return this.invoicesService.findAll(query, req.user.organizationId);
  }

  @Get(':id')
  @Tenant()
  @ApiOperation({ summary: 'Get a specific invoice by ID' })
  @ApiResponse({ status: 200, description: 'Invoice retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.invoicesService.findOne(id, req.user.organizationId);
  }

  @Patch(':id')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @ApiOperation({ summary: 'Update an invoice' })
  @ApiResponse({ status: 200, description: 'Invoice updated successfully' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  update(@Param('id') id: string, @Body() updateInvoiceDto: UpdateInvoiceDto, @Request() req: any) {
    return this.invoicesService.update(id, updateInvoiceDto, req.user.organizationId, req.user.id);
  }

  @Post('generate-monthly/:leaseId')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate monthly invoice for a lease' })
  @ApiResponse({ status: 200, description: 'Monthly invoice generated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - lease not active' })
  generateMonthly(
    @Param('leaseId') leaseId: string,
    @Body() body: { billingDate: Date },
    @Request() req: any,
  ) {
    return this.invoicesService.generateMonthlyInvoice(leaseId, body.billingDate, req.user.organizationId, req.user.id);
  }

  @Post(':id/apply-late-fee')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Apply late fee to an invoice' })
  @ApiResponse({ status: 200, description: 'Late fee applied successfully' })
  applyLateFee(@Param('id') id: string, @Request() req: any) {
    return this.invoicesService.applyLateFee(id, req.user.organizationId);
  }

  @Post('process-overdue')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process all overdue invoices and apply late fees' })
  @ApiResponse({ status: 200, description: 'Overdue invoices processed successfully' })
  processOverdue(@Request() req: any) {
    return this.invoicesService.processOverdueInvoices(req.user.organizationId);
  }

  @Post(':id/mark-paid')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark an invoice as paid' })
  @ApiResponse({ status: 200, description: 'Invoice marked as paid successfully' })
  markAsPaid(
    @Param('id') id: string,
    @Body() paymentData: { amount: number; paymentDate: Date },
    @Request() req: any,
  ) {
    return this.invoicesService.markAsPaid(id, paymentData, req.user.organizationId, req.user.id);
  }

  @Post(':id/void')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD, UserRole.PROPERTY_MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Void an invoice' })
  @ApiResponse({ status: 200, description: 'Invoice voided successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - cannot void paid invoice' })
  voidInvoice(@Param('id') id: string, @Body() body: { reason: string }, @Request() req: any) {
    return this.invoicesService.voidInvoice(id, body.reason, req.user.organizationId, req.user.id);
  }

  @Delete(':id')
  @Tenant()
  @Roles(UserRole.SUPER_ADMIN, UserRole.LANDLORD)
  @ApiOperation({ summary: 'Soft delete an invoice' })
  @ApiResponse({ status: 200, description: 'Invoice deleted successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - cannot delete paid invoice' })
  remove(@Param('id') id: string, @Request() req: any) {
    return this.invoicesService.remove(id, req.user.organizationId, req.user.id);
  }
}
