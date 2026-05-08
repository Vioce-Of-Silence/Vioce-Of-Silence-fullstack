import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';

@ApiTags('Health')
@Controller()
export class HealthController {
  constructor(private readonly config: ConfigService) {}

  @Get('health')
  @ApiOperation({ summary: 'Server health check' })
  getHealth() {
    return {
      success: true,
      message: 'Server is running',
      timestamp: new Date().toISOString(),
      environment: this.config.get('NODE_ENV', 'development'),
    };
  }
}
