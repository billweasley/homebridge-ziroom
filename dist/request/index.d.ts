import type { Logger } from 'homebridge';
import type { ZiroomDeviceInfo } from '../types';
export interface ZiroomRequestOptions {
    token?: string;
    account?: string;
    password?: string;
    hid?: string;
}
export declare class ZiroomRequest {
    readonly log: Logger;
    private readonly options;
    private static readonly SECRET_KEY;
    private static readonly IV;
    private hid;
    private token;
    private tokenExpiredAt;
    constructor(log: Logger, options: ZiroomRequestOptions);
    private encodeDes;
    private decodeDes;
    private getToken;
    private login;
    private createHeaders;
    private getJwtPayload;
    get uid(): any;
    getHid(): Promise<string>;
    request<T = any>(path: string, data: Record<string, any>): Promise<T>;
    getDeviceList(): Promise<ZiroomDeviceInfo[]>;
    getDeviceDetail(devUuid: string): Promise<ZiroomDeviceInfo>;
    setDeviceState(devUuid: string, prodOperCode: string, param: string): Promise<any>;
}
