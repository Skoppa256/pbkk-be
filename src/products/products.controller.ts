import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Patch,
  Delete,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { handlePrismaError } from '../common/prisma-error.handler';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // Admin create product
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async create(@Body() dto: CreateProductDto, @Request() req) {
    try {
      return await this.productsService.create(dto, req.user.userId);
    } catch (error) {
      handlePrismaError(error, 'create product');
    }
  }

  // Public get all
  @Get()
  async findAll() {
    return this.productsService.findAll();
  }

  // Public get one
  @Get(':id')
  async findOne(@Param('id') id: string) {
    try {
      return await this.productsService.findOne(+id);
    } catch (error) {
      console.error("🔥 REAL PRISMA ERROR:", error);
      throw error; // DO NOT SWALLOW
    }
  }


  // Admin update
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async update(@Param('id') id: string, @Body() dto: UpdateProductDto, @Request() req) {
    try {
      return await this.productsService.update(+id, dto, req.user.userId);
    } catch (error) {
      handlePrismaError(error, 'update product');
    }
  }

  // Admin delete
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async remove(@Param('id') id: string, @Request() req) {
    try {
      return await this.productsService.remove(+id, req.user.userId);
    } catch (error) {
      handlePrismaError(error, 'delete product');
    }
  }

  
  // @Post(':id/upload-image')
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles('ADMIN')
  // @UseInterceptors(FileInterceptor('image'))
  // async uploadImage(
  //   @Param('id') id: string,
  //   @UploadedFile() file: Express.Multer.File
  // ) {
  //   return this.productsService.addImage(+id, file.filename);
  // }
}