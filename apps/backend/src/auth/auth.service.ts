import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(name: string, email: string, password: string) {
    const existing = await this.usersService.findByEmail(email);
    if (existing) throw new ConflictException('Email already registered');

    const user = await this.usersService.create({ name, email, password });
    const token = this.generateToken(user);

    return {
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      token,
    };
  }

  async login(email: string, password: string) {
    const user = await this.usersService.findByEmailWithPassword(email);
    if (!user) throw new UnauthorizedException('Invalid email or password');

    const isMatch = await user.comparePassword(password);
    if (!isMatch) throw new UnauthorizedException('Invalid email or password');

    await this.usersService.updateLastLogin(String(user._id));
    const token = this.generateToken(user);

    return {
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      token,
    };
  }

  private generateToken(user: any): string {
    return this.jwtService.sign({
      id: user._id,
      email: user.email,
      role: user.role,
    });
  }
}
