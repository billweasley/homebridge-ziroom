import type { CharacteristicValue } from 'homebridge';
import { BaseAccessory } from './base';
export declare class Curtain01 extends BaseAccessory {
    init(): void;
    onDeviceInfoChange(): void;
    getCurrentPosition(): Promise<number>;
    setTargetPosition(value: CharacteristicValue): Promise<void>;
    private updatePosition;
}
