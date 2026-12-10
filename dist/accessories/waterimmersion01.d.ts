import { BaseAccessory } from './base';
export declare class WaterImmersion01 extends BaseAccessory {
    init(): void;
    onDeviceInfoChange(): void;
    getLeakDetected(): number;
    getBatteryLevel(): number;
    getLowBatteryStatus(): number;
    private readBinaryState;
    private getLeakAlarmState;
    private updateValues;
}
