import type { API, Characteristic, DynamicPlatformPlugin, Logger, PlatformConfig, Service } from 'homebridge';
import { ZiroomRequest } from './request';
import type { ZiroomPlatformAccessory } from './types';
export declare class ZiroomHomebridgePlatform implements DynamicPlatformPlugin {
    readonly log: Logger;
    readonly config: PlatformConfig;
    readonly api: API;
    readonly Service: typeof Service;
    readonly Characteristic: typeof Characteristic;
    readonly accessories: ZiroomPlatformAccessory[];
    readonly request: ZiroomRequest;
    getPollingIntervalMs(configKey: 'detectorPollIntervalMinutes' | 'lockPollIntervalMinutes', defaultMinutes: number, minimumMinutes?: number): number;
    constructor(log: Logger, config: PlatformConfig, api: API);
    configureAccessory(accessory: ZiroomPlatformAccessory): void;
    discoverDevices(): Promise<void>;
    private handleAccessory;
    private getAccessoryClass;
    private getDeviceName;
    private getLockAccessory;
    /** 修改永久密码（单一路径：Homebridge 开关与 HTTP API 都走这里） */
    setLockPermanentPassword(content: string): Promise<{
        id: number;
    }>;
    /** 生成临时密码（单一路径） */
    createLockTemporaryPassword(content: string, validMinutes: number): Promise<{
        id: number;
    }>;
    private httpServer;
    private startHttpApi;
    private readBody;
}
