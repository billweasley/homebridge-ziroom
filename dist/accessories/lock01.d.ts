import { BaseAccessory } from './base';
/** Exposes the confirmed lock battery reading. Lock status values and remote
 * lock commands are not mapped because the Ziroom profile does not define a
 * control operation for this lock model. */
export declare class Lock01 extends BaseAccessory {
    init(): void;
    onDeviceInfoChange(): void;
    getBatteryLevel(): number;
    getLowBatteryStatus(): number;
    private updateBattery;
}
