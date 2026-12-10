import type { CharacteristicValue } from 'homebridge';
import { BaseAccessory } from './base';
export declare class Light04 extends BaseAccessory {
    init(): void;
    onDeviceInfoChange(): void;
    getOn(): Promise<boolean>;
    setOn(value: CharacteristicValue): Promise<void>;
}
