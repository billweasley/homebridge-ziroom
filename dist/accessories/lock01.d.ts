import { BaseAccessory } from './base';
/** Exposes the smart lock battery (read-only), recent unlock records, and the
 * current permanent password record. Password changes are triggered through
 * the platform's HTTP API (single implementation), not HomeKit switches. */
export declare class Lock01 extends BaseAccessory {
    private lastUnlockKey;
    private lastUnlockOpen;
    init(): void;
    onDeviceInfoChange(): void;
    getBatteryLevel(): number;
    getLowBatteryStatus(): number;
    getUnlockState(): number;
    private updateUnlockRecord;
    private isRecent;
    private updatePasswordDisplay;
    private updateBattery;
}
