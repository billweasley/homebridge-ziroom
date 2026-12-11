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
    /** 开锁记录（timeNum: 查询最近 N 天的记录，默认 1 天） */
    getLockRecords(devUuid: string, timeNum?: number): Promise<{
        eventLogList: LockEventLog[];
        totalNum: number;
    }>;
    /** 查询临时密码状态 */
    getTemporaryPasswordStatus(devUuid: string): Promise<{
        passwordStatus: string;
    }>;
    /** 查询永久密码状态 */
    getPasswordStatus(devUuid: string): Promise<{
        callbackStatus: number;
        recordCode: string;
        recordMessage: string;
    }>;
    /** 生成临时密码（startTime/endTime 为 unix 秒） */
    createTemporaryPassword(devUuid: string, content: string, startTime: number, endTime: number): Promise<{
        id: number;
    }>;
    /** 修改永久密码 */
    updatePermanentPassword(devUuid: string, content: string): Promise<{
        id: number;
    }>;
}
export interface LockEventLog {
    dateName: string;
    recordList: {
        eventName: string;
        needHighlight: number;
        time: string;
    }[];
}
