"use strict";
var __webpack_require__ = {};
(()=>{
    __webpack_require__.d = (exports1, definition)=>{
        for(var key in definition)if (__webpack_require__.o(definition, key) && !__webpack_require__.o(exports1, key)) Object.defineProperty(exports1, key, {
            enumerable: true,
            get: definition[key]
        });
    };
})();
(()=>{
    __webpack_require__.o = (obj, prop)=>Object.prototype.hasOwnProperty.call(obj, prop);
})();
(()=>{
    __webpack_require__.r = (exports1)=>{
        if ('undefined' != typeof Symbol && Symbol.toStringTag) Object.defineProperty(exports1, Symbol.toStringTag, {
            value: 'Module'
        });
        Object.defineProperty(exports1, '__esModule', {
            value: true
        });
    };
})();
var __webpack_exports__ = {};
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
    default: ()=>src
});
const external_node_http_namespaceObject = require("node:http");
function _define_property(obj, key, value) {
    if (key in obj) Object.defineProperty(obj, key, {
        value: value,
        enumerable: true,
        configurable: true,
        writable: true
    });
    else obj[key] = value;
    return obj;
}
class BaseAccessory {
    async initializeAccessory() {
        try {
            const deviceInfo = await this.loadDeviceInfo();
            const infoService = this.accessory.getService(this.platform.Service.AccessoryInformation);
            const accessoryInformationMap = {
                Manufacturer: deviceInfo.brandName,
                Model: deviceInfo.modelName,
                Name: deviceInfo.prodTypeName,
                SerialNumber: deviceInfo.prodTypeId
            };
            Object.entries(accessoryInformationMap).forEach(([key, value])=>{
                if (value) null == infoService || infoService.getCharacteristic(this.platform.Characteristic[key]).onGet(()=>value);
            });
        } catch (error) {
            this.platform.log.error(`\u{8BBE}\u{5907}\u{521D}\u{59CB}\u{5316}\u{5931}\u{8D25}: ${this.accessory.displayName}`, error);
        }
        this.init();
    }
    async getDeviceDetail() {
        if (!this.getDeviceDetailPromise) this.getDeviceDetailPromise = this.platform.request.getDeviceDetail(this.deviceInfo.devUuid).finally(()=>{
            this.getDeviceDetailPromise = null;
        });
        return this.getDeviceDetailPromise;
    }
    async loadDeviceInfo() {
        const deviceInfo = await this.getDeviceDetail();
        if (!deviceInfo) throw new Error(`\u{65E0}\u{6CD5}\u{83B7}\u{53D6}\u{8BBE}\u{5907}\u{8BE6}\u{60C5}: ${this.deviceInfo.devUuid}`);
        const newDeviceInfo = {
            ...this.deviceInfo,
            ...deviceInfo,
            devStateMap: {
                ...this.deviceInfo.devStateMap,
                ...deviceInfo.devStateMap
            }
        };
        this.accessory.context.deviceInfo = newDeviceInfo;
        this.onDeviceInfoChange(newDeviceInfo);
        return newDeviceInfo;
    }
    setServices(key, service, name) {
        const existingService = this.accessory.getService(key);
        if (existingService && existingService.UUID === service.UUID) {
            this.services[key] = existingService;
            return existingService;
        }
        if (existingService) this.accessory.removeService(existingService);
        const serviceName = name ? `${this.accessory.displayName} - ${name}` : this.accessory.displayName;
        const newService = this.accessory.addService(service, serviceName, key);
        newService.setCharacteristic(this.Characteristic.Name, serviceName);
        this.services[key] = newService;
        return newService;
    }
    get Characteristic() {
        return this.platform.Characteristic;
    }
    get deviceInfo() {
        return this.accessory.context.deviceInfo;
    }
    getDevicePropsSync(prop) {
        var _this_deviceInfo_groupInfoMap_prop_devElementList, _this_deviceInfo_groupInfoMap_prop;
        const element = null == (_this_deviceInfo_groupInfoMap_prop = this.deviceInfo.groupInfoMap[prop]) ? void 0 : null == (_this_deviceInfo_groupInfoMap_prop_devElementList = _this_deviceInfo_groupInfoMap_prop.devElementList) ? void 0 : _this_deviceInfo_groupInfoMap_prop_devElementList[0];
        return element ? this.deviceInfo.devStateMap[element.prodStateCode] : void 0;
    }
    async getDeviceProps(prop) {
        await this.loadDeviceInfo();
        return this.getDevicePropsSync(prop);
    }
    startPolling(intervalMs, refresh = ()=>this.loadDeviceInfo()) {
        if (this.pollTimer) clearInterval(this.pollTimer);
        this.pollTimer = setInterval(()=>{
            refresh().catch((error)=>{
                this.platform.log.warn("\u5237\u65B0\u8BBE\u5907\u72B6\u6001\u5931\u8D25", this.accessory.displayName, error);
            });
        }, intervalMs);
        this.pollTimer.unref();
    }
    async loadDeviceInfoFromList() {
        const deviceInfo = (await this.platform.request.getDeviceList()).find((device)=>device.devUuid === this.deviceInfo.devUuid);
        if (!deviceInfo) throw new Error(`\u{8BBE}\u{5907}\u{5217}\u{8868}\u{4E2D}\u{627E}\u{4E0D}\u{5230}\u{8BBE}\u{5907}: ${this.deviceInfo.devUuid}`);
        const newDeviceInfo = {
            ...this.deviceInfo,
            ...deviceInfo,
            devStateMap: {
                ...deviceInfo.devStateMap
            }
        };
        this.accessory.context.deviceInfo = newDeviceInfo;
        this.onDeviceInfoChange(newDeviceInfo);
        return newDeviceInfo;
    }
    getDeviceStateSync(stateCode) {
        var _this_deviceInfo_devStateMap;
        return null == (_this_deviceInfo_devStateMap = this.deviceInfo.devStateMap) ? void 0 : _this_deviceInfo_devStateMap[stateCode];
    }
    async setDeviceProps(prop, value) {
        const { groupInfoMap } = this.deviceInfo;
        const groupInfo = groupInfoMap[prop];
        if (!groupInfo) return void this.platform.log.error(`\u{65E0}\u{6CD5}\u{627E}\u{5230}\u{5C5E}\u{6027}\u{7EC4}: ${prop}`);
        switch(groupInfo.groupType){
            case 1:
                {
                    const element = groupInfo.devElementList.find((e)=>e.value === value.toString());
                    if (!element) throw new Error(`\u{65E0}\u{6CD5}\u{627E}\u{5230}\u{5143}\u{7D20}: ${prop}`);
                    await this.setDeviceState(element, value.toString());
                    break;
                }
            case 2:
                {
                    const element = groupInfo.devElementList[0];
                    const { maxValue = Number.MAX_SAFE_INTEGER, minValue = Number.MIN_SAFE_INTEGER } = element;
                    if (Number(value) < minValue || Number(value) > maxValue) throw new Error(`\u{503C}\u{8D85}\u{51FA}\u{8303}\u{56F4}: ${prop}`);
                    await this.setDeviceState(element, value.toString());
                    break;
                }
            default:
                throw new Error(`\u{4E0D}\u{652F}\u{6301}\u{7684}\u{7EC4}\u{7C7B}\u{578B}: ${prop}`);
        }
    }
    async setDeviceState(element, value) {
        this.platform.log.debug("\u8BBE\u7F6E", this.accessory.displayName, element.elementName, value);
        try {
            await this.platform.request.setDeviceState(this.deviceInfo.devUuid, element.prodOperCode, value);
            this.platform.log.info("\u8BBE\u7F6E\u6210\u529F", this.accessory.displayName, element.elementName, value);
            await this.loadDeviceInfo();
        } catch (error) {
            this.platform.log.error("\u8BBE\u7F6E\u5931\u8D25", this.accessory.displayName, element.elementName, value, error);
        }
    }
    constructor(platform, accessory){
        _define_property(this, "platform", void 0);
        _define_property(this, "accessory", void 0);
        _define_property(this, "services", void 0);
        _define_property(this, "getDeviceDetailPromise", void 0);
        _define_property(this, "pollTimer", void 0);
        this.platform = platform;
        this.accessory = accessory;
        this.services = {};
        this.getDeviceDetailPromise = null;
        this.initializeAccessory();
    }
}
class Conditioner02 extends BaseAccessory {
    init() {
        this.setServices('thermostat', this.platform.Service.Thermostat);
        this.services.thermostat.getCharacteristic(this.Characteristic.CurrentHeatingCoolingState).onGet(this.getCurrentHeatingCoolingState.bind(this));
        this.services.thermostat.getCharacteristic(this.Characteristic.TargetHeatingCoolingState).onGet(this.getTargetHeatingCoolingState.bind(this)).onSet(this.setTargetHeatingCoolingState.bind(this));
        this.services.thermostat.getCharacteristic(this.Characteristic.CurrentTemperature).onGet(this.getCurrentTemperature.bind(this));
        this.services.thermostat.getCharacteristic(this.Characteristic.TargetTemperature).onGet(this.getTargetTemperature.bind(this)).onSet(this.setTargetTemperature.bind(this));
        if (this.getDevicePropsSync('show_inside_hum')) this.services.thermostat.getCharacteristic(this.Characteristic.CurrentRelativeHumidity).onGet(this.getCurrentRelativeHumidity.bind(this));
    }
    onDeviceInfoChange() {
        const thermostatService = this.services.thermostat;
        if (!thermostatService) return;
        const currentTemperature = Number(this.getDevicePropsSync('show_inside_tem'));
        if (!Number.isNaN(currentTemperature)) thermostatService.getCharacteristic(this.Characteristic.CurrentTemperature).updateValue(currentTemperature);
        const currentRelativeHumidity = Number(this.getDevicePropsSync('show_inside_hum'));
        if (!Number.isNaN(currentRelativeHumidity)) thermostatService.getCharacteristic(this.Characteristic.CurrentRelativeHumidity).updateValue(currentRelativeHumidity);
    }
    async getCurrentHeatingCoolingState() {
        const { CurrentHeatingCoolingState } = this.Characteristic;
        const [on, mode, tem, insideTem] = await Promise.all([
            this.getDeviceProps('set_on_off'),
            this.getDeviceProps('set_mode'),
            this.getDeviceProps('set_tem'),
            this.getDeviceProps('show_inside_tem')
        ]);
        if ('1' !== on) return CurrentHeatingCoolingState.OFF;
        switch(mode){
            case "1":
                return CurrentHeatingCoolingState.COOL;
            case "0":
                return CurrentHeatingCoolingState.HEAT;
            default:
                if (Number(tem) < Number(insideTem)) return CurrentHeatingCoolingState.HEAT;
                return CurrentHeatingCoolingState.COOL;
        }
    }
    async getTargetHeatingCoolingState() {
        const { TargetHeatingCoolingState } = this.Characteristic;
        const [on, mode] = await Promise.all([
            this.getDeviceProps('set_on_off'),
            this.getDeviceProps('set_mode')
        ]);
        if ('1' !== on) return TargetHeatingCoolingState.OFF;
        switch(mode){
            case "0":
                return TargetHeatingCoolingState.HEAT;
            case "1":
                return TargetHeatingCoolingState.COOL;
            case "2":
            default:
                return TargetHeatingCoolingState.AUTO;
        }
    }
    async setTargetHeatingCoolingState(value) {
        const { TargetHeatingCoolingState } = this.Characteristic;
        if (value === TargetHeatingCoolingState.OFF) return await this.setDeviceProps('set_on_off', '0');
        const mode = {
            [TargetHeatingCoolingState.HEAT]: "0",
            [TargetHeatingCoolingState.COOL]: "1",
            [TargetHeatingCoolingState.AUTO]: "2"
        }[value];
        if (mode) {
            const on = this.getDevicePropsSync('set_on_off');
            if ('1' !== on) await this.setDeviceProps('set_on_off', '1');
            await this.setDeviceProps('set_mode', mode);
        }
    }
    async getCurrentTemperature() {
        const currentTemperature = await this.getDeviceProps('show_inside_tem');
        return Number(currentTemperature);
    }
    async getTargetTemperature() {
        const tem = await this.getDeviceProps('set_tem');
        return Number(tem);
    }
    async setTargetTemperature(value) {
        await this.setDeviceProps('set_tem', value.toString());
    }
    async getCurrentRelativeHumidity() {
        const currentRelativeHumidity = await this.getDeviceProps('show_inside_hum');
        return Number(currentRelativeHumidity);
    }
}
class Curtain01 extends BaseAccessory {
    init() {
        this.setServices('curtain', this.platform.Service.WindowCovering);
        this.services.curtain.getCharacteristic(this.Characteristic.CurrentPosition).onGet(this.getCurrentPosition.bind(this));
        this.services.curtain.getCharacteristic(this.Characteristic.TargetPosition).onGet(this.getCurrentPosition.bind(this)).onSet(this.setTargetPosition.bind(this));
        this.services.curtain.getCharacteristic(this.Characteristic.PositionState).onGet(()=>this.Characteristic.PositionState.STOPPED);
        this.updatePosition();
    }
    onDeviceInfoChange() {
        this.updatePosition();
    }
    async getCurrentPosition() {
        const position = Number(await this.getDeviceProps('curtain_opening'));
        return Number.isFinite(position) ? Math.max(0, Math.min(100, position)) : 0;
    }
    async setTargetPosition(value) {
        await this.setDeviceProps('curtain_opening', Math.round(value).toString());
    }
    updatePosition() {
        const service = this.services.curtain;
        if (!service) return;
        const position = Number(this.getDevicePropsSync('curtain_opening'));
        if (Number.isFinite(position)) {
            const clamped = Math.max(0, Math.min(100, position));
            service.getCharacteristic(this.Characteristic.CurrentPosition).updateValue(clamped);
            service.getCharacteristic(this.Characteristic.TargetPosition).updateValue(clamped);
            service.getCharacteristic(this.Characteristic.PositionState).updateValue(this.Characteristic.PositionState.STOPPED);
        }
    }
}
function light03_define_property(obj, key, value) {
    if (key in obj) Object.defineProperty(obj, key, {
        value: value,
        enumerable: true,
        configurable: true,
        writable: true
    });
    else obj[key] = value;
    return obj;
}
class Light03 extends BaseAccessory {
    init() {
        this.setServices('light', this.platform.Service.Lightbulb);
        this.services.light.getCharacteristic(this.Characteristic.On).onGet(this.getOn.bind(this)).onSet(this.setOn.bind(this));
        this.services.light.getCharacteristic(this.Characteristic.Brightness).onGet(this.getBrightness.bind(this)).onSet(this.setBrightness.bind(this));
        this.services.light.getCharacteristic(this.Characteristic.ColorTemperature).onGet(this.getColorTemperature.bind(this)).onSet(this.setColorTemperature.bind(this));
    }
    onDeviceInfoChange() {
        const lightService = this.services.light;
        if (!lightService) return;
        const on = this.getDevicePropsSync('set_on_off');
        lightService.getCharacteristic(this.Characteristic.On).updateValue('1' === on);
        const brightness = Number(this.getDevicePropsSync('set_brightness'));
        if (!Number.isNaN(brightness)) lightService.getCharacteristic(this.Characteristic.Brightness).updateValue(brightness);
        const kelvinValue = Number(this.getDevicePropsSync('set_color_tem'));
        if (!Number.isNaN(kelvinValue)) {
            const miredValue = this.convertKelvinToMired(kelvinValue);
            lightService.getCharacteristic(this.Characteristic.ColorTemperature).updateValue(miredValue);
        }
    }
    async getOn() {
        const on = await this.getDeviceProps('set_on_off');
        return '1' === on;
    }
    async setOn(value) {
        await this.setDeviceProps('set_on_off', value ? '1' : '0');
    }
    async getBrightness() {
        const [on, brightness] = await Promise.all([
            this.getDeviceProps('set_on_off'),
            this.getDeviceProps('set_brightness')
        ]);
        if ('1' !== on) return 0;
        return Number(brightness) || 0;
    }
    async setBrightness(value) {
        if (0 === value) await this.setOn(false);
        else {
            await this.setOn(true);
            await this.setDeviceProps('set_brightness', value.toString());
        }
    }
    async getColorTemperature() {
        const kelvin = await this.getDeviceProps('set_color_tem');
        const kelvinValue = Number(kelvin);
        if (Number.isNaN(kelvinValue)) return Light03.MIN_MIRED;
        return this.convertKelvinToMired(kelvinValue);
    }
    async setColorTemperature(value) {
        const kelvin = Math.round(Light03.KELVIN_MULTIPLIER / value);
        await this.setDeviceProps('set_color_tem', kelvin.toString());
    }
    convertKelvinToMired(kelvin) {
        const mired = Math.round(Light03.KELVIN_MULTIPLIER / kelvin);
        return Math.max(Light03.MIN_MIRED, Math.min(mired, Light03.MAX_MIRED));
    }
}
light03_define_property(Light03, "MIN_MIRED", 140);
light03_define_property(Light03, "MAX_MIRED", 500);
light03_define_property(Light03, "KELVIN_MULTIPLIER", 1000000);
class Light04 extends BaseAccessory {
    init() {
        this.setServices('light', this.platform.Service.Lightbulb);
        this.services.light.getCharacteristic(this.Characteristic.On).onGet(this.getOn.bind(this)).onSet(this.setOn.bind(this));
    }
    onDeviceInfoChange() {
        const lightService = this.services.light;
        if (!lightService) return;
        const on = this.getDevicePropsSync('set_on_off');
        lightService.getCharacteristic(this.Characteristic.On).updateValue('1' === on);
    }
    async getOn() {
        return await this.getDeviceProps('set_on_off') === '1';
    }
    async setOn(value) {
        await this.setDeviceProps('set_on_off', value ? '1' : '0');
    }
}
function lock01_define_property(obj, key, value) {
    if (key in obj) Object.defineProperty(obj, key, {
        value: value,
        enumerable: true,
        configurable: true,
        writable: true
    });
    else obj[key] = value;
    return obj;
}
class Lock01 extends BaseAccessory {
    init() {
        const battery = this.setServices('battery', this.platform.Service.Battery);
        battery.getCharacteristic(this.Characteristic.BatteryLevel).onGet(this.getBatteryLevel.bind(this));
        battery.getCharacteristic(this.Characteristic.StatusLowBattery).onGet(this.getLowBatteryStatus.bind(this));
        const unlock = this.setServices('unlock', this.platform.Service.ContactSensor, "\u6700\u8FD1\u5F00\u9501");
        unlock.getCharacteristic(this.Characteristic.ContactSensorState).onGet(this.getUnlockState.bind(this));
        const tempPwd = this.setServices('temp-password', this.platform.Service.Switch, "\u751F\u6210\u4E34\u65F6\u5BC6\u7801");
        tempPwd.getCharacteristic(this.Characteristic.On).onSet(this.onTempPasswordTrigger.bind(this));
        const permPwd = this.setServices('permanent-password', this.platform.Service.Switch, "\u4FEE\u6539\u6C38\u4E45\u5BC6\u7801");
        permPwd.getCharacteristic(this.Characteristic.On).onSet(this.onPermanentPasswordTrigger.bind(this));
        this.updateBattery();
        this.updatePasswordDisplay();
        this.updateUnlockRecord();
        this.startPolling(this.platform.getPollingIntervalMs('lockPollIntervalMinutes', 60));
    }
    onDeviceInfoChange() {
        this.updateBattery();
    }
    getBatteryLevel() {
        const value = Number(this.getDevicePropsSync('battery_energy'));
        if (!Number.isFinite(value)) throw new Error("\u65E0\u6CD5\u8BFB\u53D6\u95E8\u9501\u7535\u91CF");
        return Math.max(0, Math.min(100, value));
    }
    getLowBatteryStatus() {
        const value = this.getBatteryLevel();
        return value <= 20 ? this.Characteristic.StatusLowBattery.BATTERY_LEVEL_LOW : this.Characteristic.StatusLowBattery.BATTERY_LEVEL_NORMAL;
    }
    getUnlockState() {
        return this.lastUnlockOpen ? this.Characteristic.ContactSensorState.CONTACT_NOT_DETECTED : this.Characteristic.ContactSensorState.CONTACT_DETECTED;
    }
    async updateUnlockRecord() {
        const unlock = this.services.unlock;
        if (!unlock) return;
        try {
            const records = await this.platform.request.getLockRecords(this.deviceInfo.devUuid);
            const list = ((null == records ? void 0 : records.eventLogList) ?? []).flatMap((day)=>day.recordList ?? []).sort((a, b)=>a.time < b.time ? 1 : -1);
            const latest = list[0];
            if (latest) {
                const key = `${latest.time}|${latest.eventName}`;
                if (key !== this.lastUnlockKey) {
                    this.lastUnlockKey = key;
                    this.platform.log.info(this.accessory.displayName, `\u{5F00}\u{9501}\u{8BB0}\u{5F55}: ${latest.eventName} ${latest.time}`);
                }
                const windowMs = 2 * this.platform.getPollingIntervalMs('lockPollIntervalMinutes', 60);
                this.lastUnlockOpen = this.isRecent(latest.time, windowMs);
            } else this.lastUnlockOpen = false;
            unlock.getCharacteristic(this.Characteristic.ContactSensorState).updateValue(this.getUnlockState());
        } catch (error) {
            this.platform.log.warn("\u8BFB\u53D6\u5F00\u9501\u8BB0\u5F55\u5931\u8D25", this.accessory.displayName, error);
        }
    }
    isRecent(time, windowMs) {
        const parsed = new Date(time.replace(' ', 'T')).getTime();
        if (!Number.isFinite(parsed)) return false;
        return Date.now() - parsed < windowMs;
    }
    getTempPassword() {
        const fixed = this.platform.config.lockTempPassword;
        if (fixed) return String(fixed);
        return String(Math.floor(100000 + 900000 * Math.random()));
    }
    getTempPasswordValidMinutes() {
        const minutes = Number(this.platform.config.lockTempPasswordValidMinutes);
        return Number.isFinite(minutes) && minutes > 0 ? minutes : 60;
    }
    async onTempPasswordTrigger(value) {
        if (true !== value) return;
        const password = this.getTempPassword();
        const validMinutes = this.getTempPasswordValidMinutes();
        try {
            await this.platform.createLockTemporaryPassword(password, validMinutes);
        } catch (error) {
            this.platform.log.error("\u751F\u6210\u4E34\u65F6\u5BC6\u7801\u5931\u8D25", this.accessory.displayName, error);
            this.setStatus(`\u{751F}\u{6210}\u{4E34}\u{65F6}\u{5BC6}\u{7801}\u{5931}\u{8D25}: ${this.errorMessage(error)}`);
        } finally{
            this.resetSwitch('temp-password');
        }
    }
    async onPermanentPasswordTrigger(value) {
        if (true !== value) return;
        const password = this.platform.config.lockNewPassword;
        if (!password) {
            this.platform.log.error("\u672A\u914D\u7F6E\u65B0\u6C38\u4E45\u5BC6\u7801\uFF0C\u8BF7\u5728\u63D2\u4EF6\u914D\u7F6E\u4E2D\u586B\u5199 lockNewPassword");
            this.setStatus("\u4FEE\u6539\u6C38\u4E45\u5BC6\u7801\u5931\u8D25: \u672A\u914D\u7F6E lockNewPassword");
            this.resetSwitch('permanent-password');
            return;
        }
        try {
            await this.platform.setLockPermanentPassword(String(password));
        } catch (error) {
            this.platform.log.error("\u4FEE\u6539\u6C38\u4E45\u5BC6\u7801\u5931\u8D25", this.accessory.displayName, error);
            this.setStatus(`\u{4FEE}\u{6539}\u{6C38}\u{4E45}\u{5BC6}\u{7801}\u{5931}\u{8D25}: ${this.errorMessage(error)}`);
        } finally{
            this.resetSwitch('permanent-password');
        }
    }
    resetSwitch(key) {
        setTimeout(()=>{
            var _this_services_key;
            null == (_this_services_key = this.services[key]) || _this_services_key.getCharacteristic(this.Characteristic.On).updateValue(false);
        }, 500);
    }
    errorMessage(error) {
        if (error instanceof Error) return error.message;
        return String(error);
    }
    setStatus(message) {
        this.platform.log.info(this.accessory.displayName, message);
    }
    updatePasswordDisplay() {
        const pwd = this.accessory.context.lockPermanentPassword;
        const info = this.accessory.getService(this.platform.Service.AccessoryInformation);
        null == info || info.updateCharacteristic(this.Characteristic.FirmwareRevision, pwd || "\u672A\u8BBE\u7F6E");
    }
    updateBattery() {
        const battery = this.services.battery;
        if (!battery) return;
        const value = Number(this.getDevicePropsSync('battery_energy'));
        if (Number.isFinite(value)) {
            const level = Math.max(0, Math.min(100, value));
            battery.getCharacteristic(this.Characteristic.BatteryLevel).updateValue(level);
            battery.getCharacteristic(this.Characteristic.StatusLowBattery).updateValue(level <= 20 ? this.Characteristic.StatusLowBattery.BATTERY_LEVEL_LOW : this.Characteristic.StatusLowBattery.BATTERY_LEVEL_NORMAL);
        }
    }
    constructor(...args){
        super(...args), lock01_define_property(this, "lastUnlockKey", ''), lock01_define_property(this, "lastUnlockOpen", false);
    }
}
const LOW_BATTERY = 'wsdl_low_battery_change';
const BATTERY_LEVEL = 'E321V04022A_batterystate_state';
class WaterImmersion01 extends BaseAccessory {
    init() {
        const leak = this.setServices('leak', this.platform.Service.LeakSensor);
        leak.getCharacteristic(this.Characteristic.LeakDetected).onGet(this.getLeakDetected.bind(this));
        const battery = this.setServices('battery', this.platform.Service.Battery, "\u7535\u6C60");
        battery.getCharacteristic(this.Characteristic.BatteryLevel).onGet(this.getBatteryLevel.bind(this));
        battery.getCharacteristic(this.Characteristic.StatusLowBattery).onGet(this.getLowBatteryStatus.bind(this));
        this.updateValues();
        this.startPolling(this.platform.getPollingIntervalMs('detectorPollIntervalMinutes', 0.5, 0), ()=>this.loadDeviceInfoFromList());
    }
    onDeviceInfoChange() {
        this.updateValues();
    }
    getLeakDetected() {
        const alarm = this.getLeakAlarmState();
        if (void 0 === alarm) throw new Error("无法读取传感器状态: device_description");
        return alarm ? this.Characteristic.LeakDetected.LEAK_DETECTED : this.Characteristic.LeakDetected.LEAK_NOT_DETECTED;
    }
    getBatteryLevel() {
        const value = Number(this.getDeviceStateSync(BATTERY_LEVEL));
        if (!Number.isFinite(value)) throw new Error("\u65E0\u6CD5\u8BFB\u53D6\u6C34\u6D78\u4F20\u611F\u5668\u7535\u91CF");
        return Math.max(0, Math.min(100, value));
    }
    getLowBatteryStatus() {
        const lowBattery = this.readBinaryState(this.getDeviceStateSync(LOW_BATTERY), LOW_BATTERY);
        return lowBattery ? this.Characteristic.StatusLowBattery.BATTERY_LEVEL_LOW : this.Characteristic.StatusLowBattery.BATTERY_LEVEL_NORMAL;
    }
    readBinaryState(value, stateCode) {
        if ('0' !== value && '1' !== value) throw new Error(`\u{65E0}\u{6CD5}\u{8BFB}\u{53D6}\u{4F20}\u{611F}\u{5668}\u{72B6}\u{6001}: ${stateCode}`);
        return '1' === value;
    }
    getLeakAlarmState() {
        const description = this.getDeviceStateSync("device_description");
        if ("\u62A5\u8B66" === description) return true;
        if ("\u5E72\u71E5" === description || "\u6B63\u5E38" === description || "\u672A\u62A5\u8B66" === description || "\u65E0\u62A5\u8B66" === description) return false;
        if (void 0 === description) return false;
    }
    updateValues() {
        const leak = this.services.leak;
        const alarm = this.getLeakAlarmState();
        if (leak && void 0 !== alarm) leak.getCharacteristic(this.Characteristic.LeakDetected).updateValue(alarm ? this.Characteristic.LeakDetected.LEAK_DETECTED : this.Characteristic.LeakDetected.LEAK_NOT_DETECTED);
        const battery = this.services.battery;
        const level = Number(this.getDeviceStateSync(BATTERY_LEVEL));
        if (battery && Number.isFinite(level)) battery.getCharacteristic(this.Characteristic.BatteryLevel).updateValue(Math.max(0, Math.min(100, level)));
        const lowBattery = this.getDeviceStateSync(LOW_BATTERY);
        if (battery && ('0' === lowBattery || '1' === lowBattery)) battery.getCharacteristic(this.Characteristic.StatusLowBattery).updateValue('1' === lowBattery ? this.Characteristic.StatusLowBattery.BATTERY_LEVEL_LOW : this.Characteristic.StatusLowBattery.BATTERY_LEVEL_NORMAL);
    }
}
const external_node_crypto_namespaceObject = require("node:crypto");
const external_node_url_namespaceObject = require("node:url");
const login = async (account, password)=>{
    const response = await fetch('https://passport.ziroom.com/index.php?r=account%2Flogin%2Flogin', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'ZiroomerProject/7.14.7 (iPhone; iOS 18.5; Scale/3.00)'
        },
        body: new URLSearchParams({
            username: account,
            password
        }).toString()
    });
    const { status, error_code, error_message, data } = await response.json();
    if ('success' === status && 0 === error_code && (null == data ? void 0 : data.token)) return data.token;
    throw new Error(error_message || `\u{767B}\u{5F55}\u{5931}\u{8D25} (error_code: ${error_code})`);
};
function request_define_property(obj, key, value) {
    if (key in obj) Object.defineProperty(obj, key, {
        value: value,
        enumerable: true,
        configurable: true,
        writable: true
    });
    else obj[key] = value;
    return obj;
}
class ZiroomRequest {
    encodeDes(plainText) {
        const cipher = (0, external_node_crypto_namespaceObject.createCipheriv)('des-ede3-cbc', ZiroomRequest.SECRET_KEY.repeat(3), ZiroomRequest.IV);
        cipher.setAutoPadding(true);
        let encrypted = cipher.update(plainText, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        return encrypted;
    }
    decodeDes(encrypted) {
        const decipher = (0, external_node_crypto_namespaceObject.createDecipheriv)('des-ede3-cbc', ZiroomRequest.SECRET_KEY.repeat(3), ZiroomRequest.IV);
        decipher.setAutoPadding(true);
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    }
    async getToken() {
        if (this.token && this.tokenExpiredAt > Date.now()) return this.token;
        await this.login();
        return this.token;
    }
    async login() {
        if (this.options.account && this.options.password) {
            const token = await login(this.options.account, this.options.password);
            if (token) {
                this.token = token;
                this.tokenExpiredAt = Date.now() + 7200000;
            }
        }
    }
    async createHeaders(timestamp) {
        const token = await this.getToken();
        const headers = new Headers({
            token,
            'User-Agent': 'ZiroomerProject/7.14.7 (iPhone; iOS 18.5; Scale/3.00)',
            'Content-Type': 'application/json',
            appType: '1',
            sys: 'app',
            timestamp: timestamp.toString(),
            'Request-Id': `${(0, external_node_crypto_namespaceObject.randomUUID)().slice(0, 8)}:${Math.floor(timestamp / 1000)}`,
            'Client-Type': 'ios',
            phoneName: 'iPhone',
            osType: 'iOS',
            osVersion: '18.5'
        });
        return headers;
    }
    getJwtPayload() {
        var _this_token;
        const parts = (null == (_this_token = this.token) ? void 0 : _this_token.split('.')) ?? [];
        if (parts.length < 2) return null;
        try {
            const payloadString = Buffer.from(parts[1], 'base64').toString('utf8');
            return JSON.parse(payloadString);
        } catch (error) {
            return null;
        }
    }
    get uid() {
        var _this_getJwtPayload;
        return null == (_this_getJwtPayload = this.getJwtPayload()) ? void 0 : _this_getJwtPayload.uid;
    }
    async getHid() {
        var _resp_;
        if (this.hid) return this.hid;
        const resp = await this.request('/homeapi/v10/home/queryHomeList', {
            uid: this.uid
        });
        this.hid = (null == resp ? void 0 : null == (_resp_ = resp[0]) ? void 0 : _resp_.hid) ?? '';
        return this.hid;
    }
    async request(path, data) {
        const timestamp = Date.now();
        const body = this.encodeDes(JSON.stringify(data));
        const url = new external_node_url_namespaceObject.URL(path, 'https://ztoread.ziroom.com/');
        const headers = await this.createHeaders(timestamp);
        try {
            const resp = await fetch(url, {
                method: 'POST',
                headers,
                body
            });
            if (!resp.ok) {
                const error = new Error(`\u{8BF7}\u{6C42}\u{5931}\u{8D25}: ${resp.status} ${resp.statusText}`);
                this.log.error(error.message);
                throw error;
            }
            const text = await resp.text();
            const dataString = this.decodeDes(text);
            const respData = JSON.parse(dataString);
            if ('200' === respData.code) return respData.data;
            if ('40005' === respData.code) {
                let retryCount = 0;
                const maxRetries = 3;
                while(retryCount < maxRetries)try {
                    await this.login();
                    return this.request(path, data);
                } catch (error) {
                    retryCount++;
                    if (retryCount >= maxRetries) {
                        this.log.error(`\u{767B}\u{5F55}\u{91CD}\u{8BD5}${maxRetries}\u{6B21}\u{5931}\u{8D25}`);
                        throw error;
                    }
                    this.log.warn(`\u{767B}\u{5F55}\u{5931}\u{8D25}\u{FF0C}\u{6B63}\u{5728}\u{8FDB}\u{884C}\u{7B2C}${retryCount}\u{6B21}\u{91CD}\u{8BD5}`);
                }
            }
            throw new Error(`[${path}] ${respData.code}: ${respData.message}`);
        } catch (error) {
            if (error instanceof SyntaxError) {
                const err = new Error(`\u{54CD}\u{5E94}\u{89E3}\u{6790}\u{5931}\u{8D25}: ${error.message}`);
                this.log.error(err.message);
                throw err;
            }
            this.log.error(String(error));
            throw error;
        }
    }
    async getDeviceList() {
        const hid = await this.getHid();
        const resp = await this.request('/homeapi/v4/homePageDevice/queryAreaDeviceListNew', {
            uid: this.uid,
            hid,
            type: 0,
            version: 25
        });
        const devices = new Map();
        for (const category of resp.deviceData.deviceList)for (const device of category.deviceList)devices.set(device.devUuid, device);
        return Array.from(devices.values());
    }
    async getDeviceDetail(devUuid) {
        const hid = await this.getHid();
        const resp = await this.request('/homeapi/v3/device/deviceDetailPage', {
            uid: this.uid,
            hid,
            version: 19,
            devUuid
        });
        return resp;
    }
    async setDeviceState(devUuid, prodOperCode, param) {
        const hid = await this.getHid();
        const resp = await this.request('/homeapi/v2/device/controlDeviceByOperCode', {
            uid: this.uid,
            hid,
            devUuid,
            prodOperCode,
            param
        });
        return resp;
    }
    async getLockRecords(devUuid, timeNum = 1) {
        const hid = await this.getHid();
        return this.request('/homeapi/v2/getLockRecords', {
            devUuid,
            hid,
            timeNum,
            uid: this.uid
        });
    }
    async getTemporaryPasswordStatus(devUuid) {
        const hid = await this.getHid();
        return this.request('/homeapi/v1/lock/queryTemporaryPasswordStatus', {
            uid: this.uid,
            hid,
            devUuid
        });
    }
    async getPasswordStatus(devUuid) {
        const hid = await this.getHid();
        return this.request('/homeapi/v2/lock/queryPasswordStatus', {
            devUuid,
            hid,
            isGroup: 0,
            operExtra: LOCK_OPER_EXTRA,
            uid: this.uid
        });
    }
    async createTemporaryPassword(devUuid, content, startTime, endTime) {
        const hid = await this.getHid();
        return this.request('/homeapi/v1/lock/addNewAndOldSysPassword', {
            hid,
            startTime,
            endTime,
            lockPasswordType: 6,
            content,
            devUuid
        });
    }
    async updatePermanentPassword(devUuid, content) {
        const hid = await this.getHid();
        return this.request('/homeapi/v1/lock/addNewAndOldSysPassword', {
            content,
            deadline: 0,
            devUuid,
            hid,
            operExtra: LOCK_OPER_EXTRA,
            operateType: 1,
            starttime: 0,
            uid: this.uid
        });
    }
    constructor(log, options){
        request_define_property(this, "log", void 0);
        request_define_property(this, "options", void 0);
        request_define_property(this, "hid", void 0);
        request_define_property(this, "token", void 0);
        request_define_property(this, "tokenExpiredAt", void 0);
        this.log = log;
        this.options = options;
        this.hid = '';
        this.token = '';
        this.tokenExpiredAt = Number.POSITIVE_INFINITY;
        this.hid = options.hid ?? '';
        this.token = options.token ?? '';
    }
}
request_define_property(ZiroomRequest, "SECRET_KEY", 'vpRZ1kmU');
request_define_property(ZiroomRequest, "IV", 'EbpU4WtY');
const LOCK_OPER_EXTRA = {
    operLocation: '1',
    operSource: '19',
    operType: '1'
};
const PLATFORM_NAME = 'ZiroomHomebridgePlugin';
const PLUGIN_NAME = 'homebridge-ziroom';
function platform_define_property(obj, key, value) {
    if (key in obj) Object.defineProperty(obj, key, {
        value: value,
        enumerable: true,
        configurable: true,
        writable: true
    });
    else obj[key] = value;
    return obj;
}
class ZiroomHomebridgePlatform {
    getPollingIntervalMs(configKey, defaultMinutes, minimumMinutes = 1) {
        const configuredMinutes = Number(this.config[configKey]);
        const minutes = Number.isFinite(configuredMinutes) && configuredMinutes > 0 && configuredMinutes >= minimumMinutes ? configuredMinutes : defaultMinutes;
        return 60 * minutes * 1000;
    }
    configureAccessory(accessory) {
        this.log.info("\u4ECE\u7F13\u5B58\u4E2D\u83B7\u53D6\u8BBE\u5907", accessory.displayName);
        this.accessories.push(accessory);
    }
    async discoverDevices() {
        const devices = await this.request.getDeviceList();
        for (const device of devices)this.handleAccessory(device);
        const removedAccessories = this.accessories.filter((accessory)=>'gasalarm01' === accessory.context.deviceInfo.modelCode);
        if (removedAccessories.length > 0) {
            this.log.info("\u79FB\u9664\u71C3\u6C14\u62A5\u8B66\u5668\u914D\u4EF6\uFF1A\u8BE5\u8BBE\u5907\u7C7B\u578B\u6682\u4E0D\u652F\u6301");
            this.api.unregisterPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, removedAccessories);
            for (const accessory of removedAccessories)this.accessories.splice(this.accessories.indexOf(accessory), 1);
        }
    }
    handleAccessory(device) {
        const AccessoryClass = this.getAccessoryClass(device);
        if (!AccessoryClass) return void this.log.warn(`\u{4E0D}\u{652F}\u{6301}\u{7684}\u{8BBE}\u{5907}\u{7C7B}\u{578B}: ${device.modelCode}`);
        const uuid = this.api.hap.uuid.generate(device.devUuid);
        const existingAccessory = this.accessories.find((accessory)=>accessory.UUID === uuid);
        if (existingAccessory) {
            this.log.info("\u4ECE\u7F13\u5B58\u4E2D\u83B7\u53D6\u8BBE\u5907", existingAccessory.displayName);
            existingAccessory.context = {
                ...existingAccessory.context,
                deviceInfo: device
            };
            this.api.updatePlatformAccessories([
                existingAccessory
            ]);
            new AccessoryClass(this, existingAccessory);
        } else {
            const displayName = this.getDeviceName(device);
            this.log.info("\u6DFB\u52A0\u65B0\u8BBE\u5907", displayName);
            const accessory = new this.api.platformAccessory(displayName, uuid);
            accessory.context = {
                deviceInfo: device
            };
            new AccessoryClass(this, accessory);
            this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [
                accessory
            ]);
        }
        return device.devUuid;
    }
    getAccessoryClass(device) {
        switch(device.modelCode){
            case 'light03':
                return Light03;
            case 'light04':
                return Light04;
            case 'conditioner02':
                return Conditioner02;
            case 'curtain01':
                return Curtain01;
            case 'lock01':
                return Lock01;
            case 'waterimmersion01':
                return WaterImmersion01;
            default:
                return null;
        }
    }
    getDeviceName(device) {
        return `${device.rname} - ${device.devName}`;
    }
    getLockAccessory() {
        return this.accessories.find((accessory)=>{
            var _accessory_context_deviceInfo;
            return (null == (_accessory_context_deviceInfo = accessory.context.deviceInfo) ? void 0 : _accessory_context_deviceInfo.modelCode) === 'lock01';
        });
    }
    async setLockPermanentPassword(content) {
        const lock = this.getLockAccessory();
        if (!lock) throw new Error("\u672A\u627E\u5230\u95E8\u9501\u8BBE\u5907");
        const resp = await this.request.updatePermanentPassword(lock.context.deviceInfo.devUuid, content);
        lock.context.lockPermanentPassword = content;
        this.api.updatePlatformAccessories([
            lock
        ]);
        const info = lock.getService(this.Service.AccessoryInformation);
        null == info || info.updateCharacteristic(this.Characteristic.FirmwareRevision, content);
        this.log.info(lock.displayName, `\u{6C38}\u{4E45}\u{5BC6}\u{7801}\u{5DF2}\u{4FEE}\u{6539}\u{FF08}id=${null == resp ? void 0 : resp.id}\u{FF09}`);
        return resp;
    }
    async createLockTemporaryPassword(content, validMinutes) {
        const lock = this.getLockAccessory();
        if (!lock) throw new Error("\u672A\u627E\u5230\u95E8\u9501\u8BBE\u5907");
        const now = Math.floor(Date.now() / 1000);
        const resp = await this.request.createTemporaryPassword(lock.context.deviceInfo.devUuid, content, now, now + 60 * validMinutes);
        this.log.info(lock.displayName, `\u{4E34}\u{65F6}\u{5BC6}\u{7801}\u{5DF2}\u{751F}\u{6210}: ${content}\u{FF08}${validMinutes} \u{5206}\u{949F}\u{5185}\u{6709}\u{6548}\u{FF0C}id=${null == resp ? void 0 : resp.id}\u{FF09}`);
        return resp;
    }
    startHttpApi() {
        const port = Number(this.config.apiPort);
        if (!Number.isFinite(port) || port <= 0) return;
        const token = this.config.apiToken ? String(this.config.apiToken) : '';
        this.httpServer = (0, external_node_http_namespaceObject.createServer)(async (req, res)=>{
            const send = (status, data)=>{
                res.writeHead(status, {
                    'Content-Type': 'application/json'
                });
                res.end(JSON.stringify(data));
            };
            if (token && req.headers['x-api-token'] !== token) return void send(401, {
                error: 'unauthorized'
            });
            const url = new URL(req.url ?? '/', 'http://localhost');
            try {
                if ('GET' === req.method && '/lock/password' === url.pathname) {
                    const lock = this.getLockAccessory();
                    send(200, {
                        password: (null == lock ? void 0 : lock.context.lockPermanentPassword) ?? ''
                    });
                    return;
                }
                if ('POST' === req.method && '/lock/password' === url.pathname) {
                    const body = JSON.parse(await this.readBody(req));
                    if (!body.content) return void send(400, {
                        error: 'content is required'
                    });
                    await this.setLockPermanentPassword(String(body.content));
                    send(200, {
                        ok: true
                    });
                    return;
                }
                if ('POST' === req.method && '/lock/temp-password' === url.pathname) {
                    const body = JSON.parse(await this.readBody(req));
                    if (!body.content) return void send(400, {
                        error: 'content is required'
                    });
                    await this.createLockTemporaryPassword(String(body.content), Number(body.validMinutes) || 60);
                    send(200, {
                        ok: true
                    });
                    return;
                }
                send(404, {
                    error: 'not found'
                });
            } catch (error) {
                send(400, {
                    error: error instanceof Error ? error.message : String(error)
                });
            }
        });
        this.httpServer.listen(port, ()=>{
            this.log.info(`\u{9501}\u{5BC6}\u{7801} HTTP API \u{76D1}\u{542C}\u{7AEF}\u{53E3} ${port}`);
        });
        this.httpServer.on('error', (error)=>{
            this.log.error("\u9501\u5BC6\u7801 HTTP API \u542F\u52A8\u5931\u8D25", error);
        });
    }
    readBody(req) {
        return new Promise((resolve, reject)=>{
            let data = '';
            req.on('data', (chunk)=>{
                data += chunk;
            });
            req.on('end', ()=>resolve(data));
            req.on('error', reject);
        });
    }
    constructor(log, config, api){
        platform_define_property(this, "log", void 0);
        platform_define_property(this, "config", void 0);
        platform_define_property(this, "api", void 0);
        platform_define_property(this, "Service", void 0);
        platform_define_property(this, "Characteristic", void 0);
        platform_define_property(this, "accessories", void 0);
        platform_define_property(this, "request", void 0);
        platform_define_property(this, "httpServer", void 0);
        this.log = log;
        this.config = config;
        this.api = api;
        this.Service = this.api.hap.Service;
        this.Characteristic = this.api.hap.Characteristic;
        this.accessories = [];
        this.httpServer = null;
        this.request = new ZiroomRequest(this.log, this.config);
        this.api.on('didFinishLaunching', ()=>{
            this.discoverDevices();
            this.startHttpApi();
        });
    }
}
const src = (api)=>{
    api.registerPlatform(PLATFORM_NAME, ZiroomHomebridgePlatform);
};
exports["default"] = __webpack_exports__["default"];
for(var __webpack_i__ in __webpack_exports__)if (-1 === [
    "default"
].indexOf(__webpack_i__)) exports[__webpack_i__] = __webpack_exports__[__webpack_i__];
Object.defineProperty(exports, '__esModule', {
    value: true
});
