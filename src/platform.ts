import type { API, Characteristic, DynamicPlatformPlugin, Logger, PlatformConfig, Service } from 'homebridge';
import { createServer, type Server } from 'node:http';
import { Conditioner02, Curtain01, Light03, Light04, Lock01, WaterImmersion01 } from './accessories';
import { ZiroomRequest, type ZiroomRequestOptions } from './request';
import { PLATFORM_NAME, PLUGIN_NAME } from './settings';
import type { ZiroomDeviceInfo, ZiroomPlatformAccessory, ZiroomPlatformAccessoryContext } from './types';

export class ZiroomHomebridgePlatform implements DynamicPlatformPlugin {
  public readonly Service: typeof Service = this.api.hap.Service;

  public readonly Characteristic: typeof Characteristic = this.api.hap.Characteristic;

  public readonly accessories: ZiroomPlatformAccessory[] = [];

  public readonly request: ZiroomRequest;

  getPollingIntervalMs(
    configKey: 'detectorPollIntervalMinutes' | 'lockPollIntervalMinutes',
    defaultMinutes: number,
    minimumMinutes = 1,
  ) {
    const configuredMinutes = Number(this.config[configKey]);
    const minutes = Number.isFinite(configuredMinutes) && configuredMinutes > 0 && configuredMinutes >= minimumMinutes
      ? configuredMinutes
      : defaultMinutes;
    return minutes * 60 * 1000;
  }

  constructor(
    public readonly log: Logger,
    public readonly config: PlatformConfig,
    public readonly api: API,
  ) {
    this.request = new ZiroomRequest(this.log, this.config as ZiroomRequestOptions);
    this.api.on('didFinishLaunching', () => {
      this.discoverDevices();
      this.startHttpApi();
    });
  }

  configureAccessory(accessory: ZiroomPlatformAccessory) {
    this.log.info('从缓存中获取设备', accessory.displayName);
    this.accessories.push(accessory);
  }

  async discoverDevices() {
    const devices = await this.request.getDeviceList();
    for (const device of devices) {
      this.handleAccessory(device);
    }

    const removedAccessories = this.accessories.filter((accessory) => accessory.context.deviceInfo.modelCode === 'gasalarm01');
    if (removedAccessories.length > 0) {
      this.log.info('移除燃气报警器配件：该设备类型暂不支持');
      this.api.unregisterPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, removedAccessories);
      for (const accessory of removedAccessories) {
        this.accessories.splice(this.accessories.indexOf(accessory), 1);
      }
    }
  }

  private handleAccessory(device: ZiroomDeviceInfo) {
    const AccessoryClass = this.getAccessoryClass(device);
    if (!AccessoryClass) {
      this.log.warn(`不支持的设备类型: ${device.modelCode}`);
      return;
    }
    const uuid = this.api.hap.uuid.generate(device.devUuid);
    const existingAccessory = this.accessories.find((accessory) => accessory.UUID === uuid);

    if (existingAccessory) {
      this.log.info('从缓存中获取设备', existingAccessory.displayName);
      existingAccessory.context = {
        ...existingAccessory.context,
        deviceInfo: device,
      };
      this.api.updatePlatformAccessories([existingAccessory]);
      new AccessoryClass(this, existingAccessory);
    } else {
      const displayName = this.getDeviceName(device);
      this.log.info('添加新设备', displayName);
      const accessory = new this.api.platformAccessory<ZiroomPlatformAccessoryContext>(displayName, uuid);
      accessory.context = {
        deviceInfo: device,
      };
      new AccessoryClass(this, accessory);
      this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
    }
    return device.devUuid;
  }

  private getAccessoryClass(device: ZiroomDeviceInfo) {
    switch (device.modelCode) {
      case 'light03':
        return Light03;
      case 'light04':
        return Light04;
      case 'conditioner02':
        return Conditioner02;
      case 'curtain01':
        return Curtain01;
      case 'lock01':
        return Lock01;
      case 'waterimmersion01':
        return WaterImmersion01;
      default:
        return null;
    }
  }

  private getDeviceName(device: ZiroomDeviceInfo) {
    if (device.modelCode === 'lock01') {
      return '自如门锁';
    }
    return `${device.rname} - ${device.devName}`;
  }

  private getLockAccessory(): ZiroomPlatformAccessory | undefined {
    return this.accessories.find((accessory) => accessory.context.deviceInfo?.modelCode === 'lock01');
  }

  /** 修改永久密码（单一路径：Homebridge 开关与 HTTP API 都走这里） */
  async setLockPermanentPassword(content: string) {
    const lock = this.getLockAccessory();
    if (!lock) {
      throw new Error('未找到门锁设备');
    }
    const resp = await this.request.updatePermanentPassword(lock.context.deviceInfo.devUuid, content);
    lock.context.lockPermanentPassword = content;
    this.api.updatePlatformAccessories([lock]);
    const info = lock.getService(this.Service.AccessoryInformation);
    info?.updateCharacteristic(this.Characteristic.FirmwareRevision, content);
    this.log.info(lock.displayName, `永久密码已修改（id=${resp?.id}）`);
    return resp;
  }

  /** 生成临时密码（单一路径） */
  async createLockTemporaryPassword(content: string, validMinutes: number) {
    const lock = this.getLockAccessory();
    if (!lock) {
      throw new Error('未找到门锁设备');
    }
    const now = Math.floor(Date.now() / 1000);
    const resp = await this.request.createTemporaryPassword(
      lock.context.deviceInfo.devUuid,
      content,
      now,
      now + validMinutes * 60,
    );
    this.log.info(lock.displayName, `临时密码已生成: ${content}（${validMinutes} 分钟内有效，id=${resp?.id}）`);
    return resp;
  }

  private httpServer: Server | null = null;

  private startHttpApi() {
    const port = Number(this.config.apiPort);
    if (!Number.isFinite(port) || port <= 0) {
      return;
    }
    const token = this.config.apiToken ? String(this.config.apiToken) : '';

    this.httpServer = createServer(async (req, res) => {
      const send = (status: number, data: unknown) => {
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(data));
      };
      if (token && req.headers['x-api-token'] !== token) {
        send(401, { error: 'unauthorized' });
        return;
      }
      const url = new URL(req.url ?? '/', 'http://localhost');
      try {
        if (req.method === 'GET' && url.pathname === '/lock/password') {
          const lock = this.getLockAccessory();
          send(200, { password: lock?.context.lockPermanentPassword ?? '' });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/lock/password') {
          const body = JSON.parse(await this.readBody(req));
          if (!body.content) {
            send(400, { error: 'content is required' });
            return;
          }
          await this.setLockPermanentPassword(String(body.content));
          send(200, { ok: true });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/lock/temp-password') {
          const body = JSON.parse(await this.readBody(req));
          if (!body.content) {
            send(400, { error: 'content is required' });
            return;
          }
          await this.createLockTemporaryPassword(String(body.content), Number(body.validMinutes) || 120);
          send(200, { ok: true });
          return;
        }
        send(404, { error: 'not found' });
      } catch (error) {
        send(400, { error: error instanceof Error ? error.message : String(error) });
      }
    });

    this.httpServer.listen(port, () => {
      this.log.info(`锁密码 HTTP API 监听端口 ${port}`);
    });
    this.httpServer.on('error', (error) => {
      this.log.error('锁密码 HTTP API 启动失败', error);
    });
  }

  private readBody(req: import('node:http').IncomingMessage): Promise<string> {
    return new Promise((resolve, reject) => {
      let data = '';
      req.on('data', (chunk) => {
        data += chunk;
      });
      req.on('end', () => resolve(data));
      req.on('error', reject);
    });
  }
}
