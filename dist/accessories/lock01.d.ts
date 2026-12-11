import type { CharacteristicValue } from 'homebridge';
import { BaseAccessory } from './base';
/** Exposes the smart lock battery (read-only), recent unlock records, and
 * lock password-management actions (generate temporary password, change
 * permanent password). Password operations go through Ziroom's lock APIs and
 * do not require the app gesture password. */
export declare class Lock01 extends BaseAccessory {
    private lastUnlockKey;
    init(): void;
    onDeviceInfoChange(): void;
    getBatteryLevel(): number;
    getLowBatteryStatus(): number;
    getUnlockState(): number;
    private lastUnlockOpen;
    private updateUnlockRecord;
    private isRecent;
    private getTempPassword;
    private getTempPasswordValidMinutes;
    onTempPasswordTrigger(value: CharacteristicValue): Promise<void>;
    onPermanentPasswordTrigger(value: CharacteristicValue): Promise<void>;
    private resetSwitch;
    private errorMessage;
    private setStatus;
    private updatePasswordDisplay;
    private updateBattery;
}
