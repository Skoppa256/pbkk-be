import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { subDays, startOfDay, startOfWeek, startOfMonth } from 'date-fns';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getDashboardData() {
    const today = startOfDay(new Date());
    const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 }); // Monday
    const monthStart = startOfMonth(new Date());
    const last7Days = subDays(new Date(), 6);

    // ============================================================
    // SUMMARY: Revenue + Orders
    // ============================================================
    const [todayData, weekData, monthData] = await Promise.all([
      this.prisma.order.aggregate({
        _sum: { total: true },
        _count: { id: true },
        where: { createdAt: { gte: today } },
      }),
      this.prisma.order.aggregate({
        _sum: { total: true },
        _count: { id: true },
        where: { createdAt: { gte: weekStart } },
      }),
      this.prisma.order.aggregate({
        _sum: { total: true },
        _count: { id: true },
        where: { createdAt: { gte: monthStart } },
      }),
    ]);

    const summary = {
      todayRevenue: todayData._sum.total ?? 0,
      todayOrders: todayData._count.id,

      weekRevenue: weekData._sum.total ?? 0,
      weekOrders: weekData._count.id,

      monthRevenue: monthData._sum.total ?? 0,
      monthOrders: monthData._count.id,
    };

    // ============================================================
    // SALES TREND (Last 7 Days)
    // ============================================================
    const ordersLast7 = await this.prisma.order.findMany({
      where: { createdAt: { gte: last7Days } },
      orderBy: { createdAt: 'asc' },
    });

    const salesTrendMap = new Map<string, number>();

    for (let i = 0; i < 7; i++) {
      const date = startOfDay(subDays(new Date(), 6 - i));
      salesTrendMap.set(date.toISOString().split('T')[0], 0);
    }

    for (const order of ordersLast7) {
      const date = order.createdAt.toISOString().split('T')[0];
      salesTrendMap.set(date, (salesTrendMap.get(date) ?? 0) + order.total);
    }

    const salesTrend = Array.from(salesTrendMap, ([date, revenue]) => ({
      date,
      revenue,
    }));

    // ============================================================
    // TOP PRODUCTS
    // ============================================================
    const topProductsRaw = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    });

    const topProducts = await Promise.all(
      topProductsRaw.map(async (item) => {
        const product = await this.prisma.product.findUnique({
          where: { id: item.productId },
        });
        return {
          name: product?.name ?? 'Unknown Product',
          sold: item._sum.quantity ?? 0,
        };
      }),
    );

    // ============================================================
    // LOW STOCK PRODUCTS
    // ============================================================
    const lowStock = await this.prisma.product.findMany({
      where: { stock: { lt: 5 } },
      select: { name: true, stock: true },
    });

    // ============================================================
    // STATUS COUNTS
    // ============================================================
    const statuses = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;

    const statusCounts: Record<string, number> = {};

    for (const status of statuses) {
      const count = await this.prisma.order.count({ where: { status } });
      statusCounts[status] = count;
    }

    // ============================================================
    // FINAL RESPONSE
    // ============================================================
    return {
      summary,
      salesTrend,
      topProducts,
      lowStock,
      statusCounts,
    };
  }
}
