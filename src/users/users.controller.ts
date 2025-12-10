import {
  Controller,
  Get,
  Param,
  Patch,
  Delete,
  Body,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Admin: Get all users
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  // Admin: Get one user
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(+id);
  }

  // Admin: Get orders of user
  @Get(':id/orders')
  findOrders(@Param('id') id: string) {
    return this.usersService.findUserOrders(+id);
  }

  // Admin: Update user role
  @Patch(':id/role')
  updateRole(
    @Param('id') id: string,
    @Body() body: { role: 'CUSTOMER' | 'ADMIN' },
  ) {
    return this.usersService.updateRole(+id, body.role);
  }

  // Admin: Delete user
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.remove(+id);
  }
}
