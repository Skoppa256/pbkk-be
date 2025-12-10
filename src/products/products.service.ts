import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { generateSKU } from './utils/generate-sku';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  // ============================
  // CREATE PRODUCT (ADMIN ONLY)
  // ============================
  async create(dto: CreateProductDto, sellerId: number) {
    const { image, ...productData } = dto;

    // Stock must never be negative
    if (productData.stock < 0) {
      throw new BadRequestException('Stock cannot be negative');
    }

    const sku = generateSKU(dto.name);

    return this.prisma.product.create({
      data: {
        ...productData,
        sku,
        sellerId,

        images: image
          ? {
              create: [
                {
                  imageUrl: `/uploads/${image}`,
                },
              ],
            }
          : undefined,
      },
      include: {
        images: true,
      },
    });
  }

  // ============================
  // GET ALL PRODUCTS (PUBLIC)
  // ============================
  async findAll() {
    return this.prisma.product.findMany({
      include: {
        images: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // ============================
  // GET ONE PRODUCT (PUBLIC)
  // ============================
  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { images: true },
    });

    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  // ============================
  // UPDATE PRODUCT (ADMIN ONLY)
  // ============================
  async update(id: number, dto: UpdateProductDto, sellerId: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) throw new NotFoundException('Product not found');
    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('You cannot edit this product');
    }

    // Prevent setting stock < 0
    if (dto.stock !== undefined && dto.stock < 0) {
      throw new BadRequestException('Stock cannot be negative');
    }

    return this.prisma.product.update({
      where: { id },
      data: dto,
      include: {
        images: true,
      },
    });
  }

  // ============================
  // DELETE PRODUCT (ADMIN ONLY)
  // ============================
  async remove(id: number, sellerId: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) throw new NotFoundException('Product not found');
    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('You cannot delete this product');
    }

    // Delete product and cascade images
    await this.prisma.productImage.deleteMany({
      where: { productId: id },
    });

    return this.prisma.product.delete({
      where: { id },
    });
  }

  // ============================
  // ADD IMAGE TO A PRODUCT
  // ============================
  async addImage(productId: number, filename: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) throw new NotFoundException('Product not found');

    return this.prisma.productImage.create({
      data: {
        productId,
        imageUrl: `/uploads/${filename}`,
      },
    });
  }

  // ============================
  // SAFELY REDUCE STOCK
  // (Used by OrdersService)
  // ============================
  async reduceStock(productId: number, quantity: number) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) throw new NotFoundException('Product not found');

    if (product.stock < quantity) {
      throw new BadRequestException(
        `Not enough stock for ${product.name}. Available: ${product.stock}`,
      );
    }

    return this.prisma.product.update({
      where: { id: productId },
      data: {
        stock: product.stock - quantity,
      },
    });
  }
}
