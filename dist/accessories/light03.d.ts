import type { CharacteristicValue } from 'homebridge';
import { BaseAccessory } from './base';
export declare class Light03 extends BaseAccessory {
    private static readonly MIN_MIRED;
    private static readonly MAX_MIRED;
    private static readonly KELVIN_MULTIPLIER;
    init(): void;
    onDeviceInfoChange(): void;
    getOn(): Promise<boolean>;
    setOn(value: CharacteristicValue): Promise<void>;
    getBrightness(): Promise<number>;
    setBrightness(value: CharacteristicValue): Promise<void>;
    getColorTemperature(): Promise<number>;
    setColorTemperature(value: CharacteristicValue): Promise<void>;
    private convertKelvinToMired;
}
