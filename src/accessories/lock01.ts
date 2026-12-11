import type { CharacteristicValue } from 'homebridge';
import { BaseAccessory } from './base';

/** Exposes the smart lock battery (read-only), recent unlock records, and
 * lock password-management actions (generate temporary password, change
 * permanent password). Password operations go through Ziroom's lock APIs and
 * do not require the app gesture password. */
export class Lock01 extends BaseAccessory {
  private lastUnlockKey = '';

  init() {
    // 1) Battery (existing, read-only)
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

    // 3) Generate temporary password (switch)
    const tempPwd = this.setServices(
      'temp-password',
      this.platform.Service.Switch,
      '生成临时密码',
    );
    tempPwd
      .getCharacteristic(this.Characteristic.On)
      .onSet(this.onTempPasswordTrigger.bind(this));

    // 4) Change permanent password (switch)
    const permPwd = this.setServices(
      'permanent-password',
      this.platform.Service.Switch,
      '修改永久密码',
    );
    permPwd
      .getCharacteristic(this.Characteristic.On)
      .onSet(this.onPermanentPasswordTrigger.bind(this));

    this.updateBattery();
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
    // Re-fetched during polling; fall back to "closed" when unknown.
    return this.lastUnlockOpen
      ? this.Characteristic.ContactSensorState.CONTACT_NOT_DETECTED
      : this.Characteristic.ContactSensorState.CONTACT_DETECTED;
  }

  private lastUnlockOpen = false;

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

  private getTempPassword(): string {
    const fixed = this.platform.config.lockTempPassword;
    if (fixed) {
      return String(fixed);
    }
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  private getTempPasswordValidMinutes(): number {
    const minutes = Number(this.platform.config.lockTempPasswordValidMinutes);
    return Number.isFinite(minutes) && minutes > 0 ? minutes : 60;
  }

  async onTempPasswordTrigger(value: CharacteristicValue) {
    if (value !== true) {
      return;
    }
    const password = this.getTempPassword();
    const validMinutes = this.getTempPasswordValidMinutes();
    const now = Math.floor(Date.now() / 1000);
    try {
      const resp = await this.platform.request.createTemporaryPassword(
        this.deviceInfo.devUuid,
        password,
        now,
        now + validMinutes * 60,
      );
      this.setStatus(`临时密码已生成: ${password}（${validMinutes} 分钟内有效，id=${resp?.id}）`);
    } catch (error) {
      this.platform.log.error('生成临时密码失败', this.accessory.displayName, error);
      this.setStatus(`生成临时密码失败: ${this.errorMessage(error)}`);
    } finally {
      this.resetSwitch('temp-password');
    }
  }

  async onPermanentPasswordTrigger(value: CharacteristicValue) {
    if (value !== true) {
      return;
    }
    const password = this.platform.config.lockNewPassword;
    if (!password) {
      this.platform.log.error('未配置新永久密码，请在插件配置中填写 lockNewPassword');
      this.setStatus('修改永久密码失败: 未配置 lockNewPassword');
      this.resetSwitch('permanent-password');
      return;
    }
    try {
      const resp = await this.platform.request.updatePermanentPassword(
        this.deviceInfo.devUuid,
        String(password),
      );
      this.setStatus(`永久密码已修改（id=${resp?.id}）`);
    } catch (error) {
      this.platform.log.error('修改永久密码失败', this.accessory.displayName, error);
      this.setStatus(`修改永久密码失败: ${this.errorMessage(error)}`);
    } finally {
      this.resetSwitch('permanent-password');
    }
  }

  private resetSwitch(key: string) {
    // 延时复位，避免在 onSet 写事务内同步 updateValue 被覆盖
    setTimeout(() => {
      this.services[key]
        ?.getCharacteristic(this.Characteristic.On)
        .updateValue(false);
    }, 500);
  }

  private errorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    return String(error);
  }

  private setStatus(message: string) {
    this.platform.log.info(this.accessory.displayName, message);
    const info = this.accessory.getService(this.platform.Service.AccessoryInformation);
    info?.updateCharacteristic(this.Characteristic.FirmwareRevision, message.slice(0, 64));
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
