import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Device, DeviceDocument } from './schemas/device.schema';

@Injectable()
export class DevicesService {
  constructor(@InjectModel(Device.name) private deviceModel: Model<DeviceDocument>) {}

  async register(userId: string, data: Partial<Device>) {
    return this.deviceModel.create({ ...data, userId });
  }

  async findByUser(userId: string) {
    return this.deviceModel.find({ userId }).lean();
  }

  async updateStatus(deviceId: string, isConnected: boolean) {
    const device = await this.deviceModel.findByIdAndUpdate(
      deviceId,
      { isConnected, lastSeen: new Date() },
      { new: true },
    );
    if (!device) throw new NotFoundException('Device not found');
    return device;
  }

  async delete(deviceId: string, userId: string) {
    const device = await this.deviceModel.findOneAndDelete({ _id: deviceId, userId });
    if (!device) throw new NotFoundException('Device not found');
  }
}
