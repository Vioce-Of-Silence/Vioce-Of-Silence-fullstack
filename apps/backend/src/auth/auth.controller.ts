import { Controller, Post, Body, Get, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UsersService } from '../users/users.service';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Post('register')
  @ApiOperation({
    summary: 'Register a new user',
    description: 'Creates a new user account and returns a JWT token for immediate authentication.',
  })
  @ApiResponse({ status: 201, description: 'User registered successfully, JWT returned' })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  @ApiResponse({ status: 400, description: 'Validation error (missing fields, invalid email, etc.)' })
  async register(@Body() dto: RegisterDto) {
    const result = await this.authService.register(dto.name, dto.email, dto.password);
    return { success: true, data: result, message: 'Registration successful' };
  }

  @Post('login')
  @ApiOperation({
    summary: 'Login with email and password',
    description: 'Authenticates the user and returns a JWT token. Token expires according to JWT_EXPIRE env variable (default: 7d).',
  })
  @ApiResponse({ status: 201, description: 'Login successful, JWT returned' })
  @ApiResponse({ status: 401, description: 'Invalid email or password' })
  async login(@Body() dto: LoginDto) {
    const result = await this.authService.login(dto.email, dto.password);
    return { success: true, data: result, message: 'Login successful' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get current authenticated user',
    description: 'Returns the full user profile for the currently authenticated JWT bearer.',
  })
  @ApiResponse({ status: 200, description: 'Current user profile' })
  @ApiResponse({ status: 401, description: 'Invalid or expired JWT token' })
  async me(@Req() req: any) {
    const user = await this.usersService.findById(req.user.id);
    return { success: true, data: { user } };
  }
}
