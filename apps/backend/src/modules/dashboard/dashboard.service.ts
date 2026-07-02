import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(organizationId: string) {
    const [
      totalProperties,
      totalUnits,
      occupiedUnits,
      vacantUnits,
      monthlyRevenue,
      outstandingRent,
      overduePayments,
      activeLeases,
    ] = await Promise.all([
      this.prisma.property.count({ where: { organizationId } }),
      this.prisma.unit.count({ where: { property: { organizationId } } }),
      this.prisma.unit.count({ 
        where: { 
          property: { organizationId },
          status: 'OCCUPIED'
        } 
      }),
      this.prisma.unit.count({ 
        where: { 
          property: { organizationId },
          status: 'VACANT'
        } 
      }),
      this.getMonthlyRevenue(organizationId),
      this.getOutstandingRent(organizationId),
      this.getOverduePayments(organizationId),
      this.prisma.lease.count({ 
        where: { 
          tenant: { organizationId },
          status: 'ACTIVE'
        } 
      }),
    ]);

    return {
      totalProperties,
      totalUnits,
      occupiedUnits,
      vacantUnits,
      monthlyRevenue,
      outstandingRent,
      overduePayments,
      activeLeases,
    };
  }

  async getRevenue(organizationId: string) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();
    
    const revenueData = [];
    for (let i = 0; i < 12; i++) {
      const month = i + 1;
      const startDate = new Date(currentYear, month - 1, 1);
      const endDate = new Date(currentYear, month, 0);
      
      const payments = await this.prisma.payment.findMany({
        where: {
          invoice: {
            lease: {
              tenant: { organizationId }
            }
          },
          status: 'COMPLETED',
          paidAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      });
      
      const totalRevenue = payments.reduce((sum: number, payment: any) => sum + payment.amount, 0);
      
      revenueData.push({
        month: months[i],
        revenue: totalRevenue,
      });
    }
    
    return revenueData;
  }

  async getOccupancy(organizationId: string) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();
    
    const occupancyData = [];
    for (let i = 0; i < 12; i++) {
      const month = i + 1;
      const endDate = new Date(currentYear, month, 0);
      
      const totalUnits = await this.prisma.unit.count({ 
        where: { property: { organizationId } } 
      });
      
      const occupiedUnits = await this.prisma.unit.count({ 
        where: { 
          property: { organizationId },
          status: 'OCCUPIED'
        } 
      });
      
      const occupancyRate = totalUnits > 0 ? (occupiedUnits / totalUnits) * 100 : 0;
      
      occupancyData.push({
        month: months[i],
        occupancyRate: Math.round(occupancyRate * 10) / 10,
      });
    }
    
    return occupancyData;
  }

  private async getMonthlyRevenue(organizationId: string): Promise<number> {
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    const payments = await this.prisma.payment.findMany({
      where: {
        invoice: {
          lease: {
            tenant: { organizationId }
          }
        },
        status: 'COMPLETED',
        paidAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });
    
    return payments.reduce((sum: number, payment: any) => sum + payment.amount, 0);
  }

  private async getOutstandingRent(organizationId: string): Promise<number> {
    const invoices = await this.prisma.invoice.findMany({
      where: {
        lease: {
          tenant: { organizationId }
        },
        status: {
          in: ['PENDING', 'PARTIALLY_PAID']
        },
      },
    });
    
    return invoices.reduce((sum: number, invoice: any) => sum + (invoice.amount - invoice.paidAmount), 0);
  }

  private async getOverduePayments(organizationId: string): Promise<number> {
    const now = new Date();
    const invoices = await this.prisma.invoice.findMany({
      where: {
        lease: {
          tenant: { organizationId }
        },
        status: {
          in: ['PENDING', 'PARTIALLY_PAID']
        },
        dueDate: {
          lt: now,
        },
      },
    });
    
    return invoices.length;
  }
}
