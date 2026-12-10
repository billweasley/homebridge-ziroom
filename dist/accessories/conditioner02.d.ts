import type { CharacteristicValue } from 'homebridge';
import { BaseAccessory } from './base';
export declare class Conditioner02 extends BaseAccessory {
    init(): void;
    onDeviceInfoChange(): void;
    getCurrentHeatingCoolingState(): Promise<0 | 1 | 2>;
    getTargetHeatingCoolingState(): Promise<0 | 1 | 2 | 3>;
    setTargetHeatingCoolingState(value: CharacteristicValue): Promise<void>;
    getCurrentTemperature(): Promise<number>;
    getTargetTemperature(): Promise<number>;
    setTargetTemperature(value: CharacteristicValue): Promise<void>;
    getCurrentRelativeHumidity(): Promise<number>;
}
