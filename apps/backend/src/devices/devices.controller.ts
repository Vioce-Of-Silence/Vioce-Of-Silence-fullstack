import { Controller, Get, Post, Put, Delete, Body, Param, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { DevicesService } from './devices.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('Devices')
@Controller('devices')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Post()
  @ApiOperation({ summary: 'Register a new device' })
  async register(@Req() req: any, @Body() body: { deviceName: string; deviceType?: string; macAddress?: string }) {
    const device = await this.devicesService.register(req.user.id, body);
    return { success: true, data: { device } };
  }

  @Get()
  @ApiOperation({ summary: 'List user devices' })
  async findAll(@Req() req: any) {
    const devices = await this.devicesService.findByUser(req.user.id);
    return { success: true, data: { devices } };
  }

  @Put(':id/status')
  @ApiOperation({ summary: 'Update device connection status' })
  async updateStatus(@Param('id') id: string, @Body('isConnected') isConnected: boolean) {
    const device = await this.devicesService.updateStatus(id, isConnected);
    return { success: true, data: { device } };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove a device' })
  async delete(@Param('id') id: string, @Req() req: any) {
    await this.devicesService.delete(id, req.user.id);
    return { success: true, message: 'Device removed' };
  }
}
