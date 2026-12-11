import { BaseAccessory } from './base';

/** Exposes the smart lock battery (read-only), recent unlock records, and the
 * current permanent password record. Password changes are triggered through
 * the platform's HTTP API (single implementation), not HomeKit switches. */
export class Lock01 extends BaseAccessory {
  private lastUnlockKey = '';

  private lastUnlockOpen = false;

  init() {
    // 1) Battery (read-only)
    const battery = this.setServices('battery', this.platform.Service.Battery);
    battery
      .getCharacteristic(this.Characteristic.BatteryLevel)
      .onGet(this.getBatteryLevel.bind(this));
    battery
      .getCharacteristic(this.Characteristic.StatusLowBattery)
      .onGet(this.getLowBatteryStatus.bind(this));

    // 2) Recent unlock (contact sensor)
    const unlock = this.setServices('unlock', this.platform.Service.ContactSensor, '最近开锁');
    unlock
      .getCharacteristic(this.Characteristic.ContactSensorState)
      .onGet(this.getUnlockState.bind(this));

    this.updateBattery();
    this.updatePasswordDisplay();
    void this.updateUnlockRecord();
    this.startPolling(this.platform.getPollingIntervalMs('lockPollIntervalMinutes', 60));
  }

  onDeviceInfoChange() {
    this.updateBattery();
  }

  getBatteryLevel(): number {
    const value = Number(this.getDevicePropsSync('battery_energy'));
    if (!Number.isFinite(value)) {
      throw new Error('无法读取门锁电量');
    }
    return Math.max(0, Math.min(100, value));
  }

  getLowBatteryStatus(): number {
    const value = this.getBatteryLevel();
    return value <= 20
      ? this.Characteristic.StatusLowBattery.BATTERY_LEVEL_LOW
      : this.Characteristic.StatusLowBattery.BATTERY_LEVEL_NORMAL;
  }

  getUnlockState(): number {
    return this.lastUnlockOpen
      ? this.Characteristic.ContactSensorState.CONTACT_NOT_DETECTED
      : this.Characteristic.ContactSensorState.CONTACT_DETECTED;
  }

  private async updateUnlockRecord() {
    const unlock = this.services.unlock;
    if (!unlock) {
      return;
    }
    try {
      const records = await this.platform.request.getLockRecords(this.deviceInfo.devUuid);
      const list = (records?.eventLogList ?? [])
        .flatMap((day) => day.recordList ?? [])
        .sort((a, b) => (a.time < b.time ? 1 : -1));
      const latest = list[0];
      if (latest) {
        const key = `${latest.time}|${latest.eventName}`;
        if (key !== this.lastUnlockKey) {
          this.lastUnlockKey = key;
          this.platform.log.info(this.accessory.displayName, `开锁记录: ${latest.eventName} ${latest.time}`);
        }
        const windowMs =
          this.platform.getPollingIntervalMs('lockPollIntervalMinutes', 60) * 2;
        this.lastUnlockOpen = this.isRecent(latest.time, windowMs);
      } else {
        this.lastUnlockOpen = false;
      }
      unlock
        .getCharacteristic(this.Characteristic.ContactSensorState)
        .updateValue(this.getUnlockState());
    } catch (error) {
      this.platform.log.warn('读取开锁记录失败', this.accessory.displayName, error);
    }
  }

  private isRecent(time: string, windowMs: number): boolean {
    const parsed = new Date(time.replace(' ', 'T')).getTime();
    if (!Number.isFinite(parsed)) {
      return false;
    }
    return Date.now() - parsed < windowMs;
  }

  private updatePasswordDisplay() {
    const pwd = this.accessory.context.lockPermanentPassword;
    const info = this.accessory.getService(this.platform.Service.AccessoryInformation);
    info?.updateCharacteristic(this.Characteristic.FirmwareRevision, pwd || '未设置');
  }

  private updateBattery() {
    const battery = this.services.battery;
    if (!battery) {
      return;
    }
    const value = Number(this.getDevicePropsSync('battery_energy'));
    if (Number.isFinite(value)) {
      const level = Math.max(0, Math.min(100, value));
      battery.getCharacteristic(this.Characteristic.BatteryLevel).updateValue(level);
      battery
        .getCharacteristic(this.Characteristic.StatusLowBattery)
        .updateValue(
          level <= 20
            ? this.Characteristic.StatusLowBattery.BATTERY_LEVEL_LOW
            : this.Characteristic.StatusLowBattery.BATTERY_LEVEL_NORMAL,
        );
    }
  }
}
