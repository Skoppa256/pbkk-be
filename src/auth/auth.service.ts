import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { MailService } from '../mail/mail.service';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private mail: MailService
  ) {}

  private generateTokens(id: number, email: string, role: string) {
    const payload = { sub: String(id), email, role };
    
    const accessToken = this.jwtService.sign(payload, { expiresIn: '15m' });

    const refreshPayload = {
      ...payload,
      jti: `${id}-${Date.now()}-${Math.random()}`,
    };

    const refreshToken = this.jwtService.sign(refreshPayload, {
      expiresIn: '7d',
    });

    return { accessToken, refreshToken };
  }


  private async updateRefreshToken(id: number, refreshToken: string) {
    const hashed = await bcrypt.hash(refreshToken, 10);

    await this.prisma.user.update({
      where: { id },
      data: { refreshToken: hashed },
    });
  }

  async getProfile(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        lastLogin: true,
      },
    });

    if (!user) throw new UnauthorizedException('User not found');

    return user;
  }

  // REGISTER
  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (exists) throw new ForbiddenException('Email already registered');

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        password: hashedPassword,
      },
    });

    const { accessToken, refreshToken } = this.generateTokens(
      user.id,
      user.email,
      user.role,
    );

    await this.updateRefreshToken(user.id, refreshToken);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  // LOGIN
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { accessToken, refreshToken } = this.generateTokens(
      user.id,
      user.email,
      user.role,
    );

    await this.updateRefreshToken(user.id, refreshToken);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  // REFRESH TOKEN
  async refreshToken(dto: RefreshTokenDto) {
    const { refreshToken } = dto;

    try {
      const payload = this.jwtService.verify(refreshToken) as {
        username: string;
        sub: string;
        jti: string;
      };

      const user = await this.prisma.user.findUnique({
        where: { id: Number(payload.sub) },
      });

      if (!user || !user.refreshToken)
        throw new UnauthorizedException('Invalid refresh token');

      const matches = await bcrypt.compare(refreshToken, user.refreshToken);

      if (!matches)
        throw new UnauthorizedException('Invalid refresh token');

      const { accessToken, refreshToken: newRefresh } = this.generateTokens(
        user.id,
        user.email,
        user.role,
      );

      await this.updateRefreshToken(user.id, newRefresh);

      return {
        access_token: accessToken,
        refresh_token: newRefresh,
      };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  // LOGOUT
  async logout(id: number) {
    await this.prisma.user.update({
      where: { id },
      data: { refreshToken: null },
    });

    return { message: 'Logged out successfully' };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    // To prevent exposing users' emails, return success even if not found
    if (!user) {
      return { message: "If an account with that email exists, a reset link has been sent." };
    }

    // Create JWT reset token
    const token = this.jwtService.sign(
      { sub: String(user.id), email: user.email } as any,
      {
        secret: process.env.RESET_PASSWORD_SECRET,
        expiresIn: '15m',
      }
    );


    // Build reset link
    const resetLink = `${process.env.FRONTEND_URL}/auth/reset-password?token=${token}`;

    // Send email using MailService
    await this.mail.sendMail(
      user.email,
      'Reset Your Password',
      `
        <h2>Password Reset Request</h2>
        <p>Click the link below to reset your password:</p>
        <a href="${resetLink}">Reset Password</a>
        <p>This link expires in 15 minutes.</p>
      `
    );

    return { message: "Reset password link sent to your email." };
  }

  async resetPassword(dto: ResetPasswordDto) {
    try {
      const payload = this.jwtService.verify(dto.token, {
        secret: process.env.RESET_PASSWORD_SECRET,
      });

      const user = await this.prisma.user.findUnique({
        where: { id: Number(payload.sub) },
      });

      if (!user) throw new UnauthorizedException('Invalid token');

      const hashedPassword = await bcrypt.hash(dto.password, 10);

      await this.prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });

      // optional: force logout everywhere by clearing refresh token
      await this.prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: null },
      });

      return { message: 'Password reset successful.' };
    } catch (err) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }


}
