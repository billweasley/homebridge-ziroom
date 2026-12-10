import type { Service } from 'homebridge';
import type { ZiroomHomebridgePlatform } from '../platform';
import type { ZiroomDevElementInfo, ZiroomDeviceInfo, ZiroomPlatformAccessory } from '../types';
export declare abstract class BaseAccessory {
    readonly platform: ZiroomHomebridgePlatform;
    readonly accessory: ZiroomPlatformAccessory;
    services: Record<string, Service>;
    private getDeviceDetailPromise;
    private pollTimer;
    constructor(platform: ZiroomHomebridgePlatform, accessory: ZiroomPlatformAccessory);
    abstract init(): void;
    abstract onDeviceInfoChange(deviceInfo: ZiroomDeviceInfo): void;
    private initializeAccessory;
    private getDeviceDetail;
    private loadDeviceInfo;
    protected setServices<T extends typeof Service>(key: string, service: T, name?: string): InstanceType<T>;
    protected get Characteristic(): typeof import("hap-nodejs").Characteristic;
    protected get deviceInfo(): ZiroomDeviceInfo;
    protected getDevicePropsSync(prop: string): string | undefined;
    protected getDeviceProps(prop: string): Promise<string | undefined>;
    protected startPolling(intervalMs: number, refresh?: () => Promise<unknown>): void;
    protected loadDeviceInfoFromList(): Promise<{
        devStateMap: {
            [x: string]: string;
        };
        devUuid: string;
        devName: string;
        rname: string;
        isOnline: 0 | 1;
        modelCode: string;
        brandName: string;
        prodTypeId: string;
        modelName: string;
        prodTypeName: string;
        firstLevelTypeName: string;
        secondLevelTypeName: string;
        groupInfoMap: Record<string, import("../types").ZiroomGroupInfo>;
    }>;
    protected getDeviceStateSync(stateCode: string): string;
    protected setDeviceProps(prop: string, value: string): Promise<void>;
    protected setDeviceState(element: ZiroomDevElementInfo, value: string): Promise<void>;
}
