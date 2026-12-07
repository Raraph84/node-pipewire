import koffi from "koffi";
import type Pipewire from "./pipewire.js";
import type { spa_param_type } from "./bindings/param.js";
import { type PodValue, encodePod, parsePod } from "./pod.js";
import PipewireObject from "./object.js";
import pw from "./bindings/index.js";

export default class PipewireDevice extends PipewireObject {
    deviceProxy: unknown | null = null;
    deviceListener: Buffer | null = null;
    deviceEvents: Buffer | null = null;
    deviceEventInfoRegister: bigint | null = null;
    deviceEventParamRegister: bigint | null = null;

    constructor(
        pipewire: Pipewire,
        id: number,
        permissions: number,
        type: string,
        version: number,
        props: { [key: string]: string }
    ) {
        super(pipewire, id, permissions, type, version, props);
    }

    attachListener(): void {
        if (this.removed) return;
        if (this.deviceProxy) throw new Error(`Listener already attached to device ${this.id}`);

        this.deviceProxy = pw.registry.pw_registry_bind(
            this.pipewire.registry,
            this.id,
            this.type,
            pw.device.PW_VERSION_DEVICE,
            0
        );
        this.deviceListener = Buffer.alloc(koffi.sizeof(pw.hook.spa_hook));
        this.deviceEvents = Buffer.alloc(koffi.sizeof(pw.device.pw_device_events));
        this.deviceEventInfoRegister = koffi.register(
            this.deviceEventInfo.bind(this),
            koffi.pointer(pw.device.pw_device_events_info)
        );
        this.deviceEventParamRegister = koffi.register(
            this.deviceEventParam.bind(this),
            koffi.pointer(pw.device.pw_device_events_param)
        );
        koffi.encode(this.deviceEvents, pw.device.pw_device_events, {
            version: pw.device.PW_VERSION_DEVICE_EVENTS,
            info: this.deviceEventInfoRegister,
            param: this.deviceEventParamRegister
        });
        pw.device.pw_device_add_listener(this.deviceProxy, this.deviceListener, this.deviceEvents, null);
    }

    detachListener(): void {
        if (!this.deviceProxy) throw new Error(`Listener not attached to device ${this.id}`);

        if (!this.removed) pw.proxy.pw_proxy_destroy(this.deviceProxy);
        koffi.unregister(this.deviceEventParamRegister!);
        koffi.unregister(this.deviceEventInfoRegister!);
        this.deviceEventInfoRegister = null;
        this.deviceEventParamRegister = null;
        this.deviceEvents = null;
        this.deviceListener = null;
        this.deviceProxy = null;
    }

    setParam(param: spa_param_type, value: PodValue) {
        const deviceProxy = pw.registry.pw_registry_bind(
            this.pipewire.registry,
            this.id,
            this.type,
            pw.device.PW_VERSION_DEVICE,
            0
        );
        pw.device.pw_device_set_param(deviceProxy, param, 0, encodePod(value));
        pw.proxy.pw_proxy_destroy(deviceProxy);
    }

    subscribeParams(params: spa_param_type[]) {
        if (this.removed) return;
        if (!this.deviceProxy) throw new Error(`Listener not attached to device ${this.id}`);
        pw.device.pw_device_subscribe_params(this.deviceProxy, params, params.length);
    }

    enumParams(type: spa_param_type) {
        if (this.removed) return;
        if (!this.deviceProxy) throw new Error(`Listener not attached to device ${this.id}`);
        pw.device.pw_device_enum_params(this.deviceProxy, 0, type, 0, 0, null);
    }

    deviceEventInfo(_data: unknown, info: unknown): void {
        this.emit("rawDeviceInfo", { info });

        const deviceInfo = koffi.decode(info, pw.device.pw_device_info);

        const changesMasks = Object.keys(
            pw.device.PW_DEVICE_CHANGE_MASK
        ) as (keyof typeof pw.device.PW_DEVICE_CHANGE_MASK)[];
        const changes = changesMasks.filter((key) => deviceInfo.change_mask & pw.device.PW_DEVICE_CHANGE_MASK[key]);

        const props = koffi.decode(deviceInfo.props, pw.dict.spa_dict);
        if (changes.includes("PROPS") !== !!props.items) throw new Error(`Device ${this.id} props change mismatch`);

        const propsObj: { [key: string]: string } | null = changes.includes("PROPS") ? {} : null;
        if (propsObj) {
            const propsArray = koffi.decode(props.items, pw.dict.spa_dict_item, props.n_items);
            for (const item of propsArray) propsObj[item.key] = item.value;
        }

        const paramsObj: spa_param_type[] = [];
        if (deviceInfo.params) {
            const params = koffi.decode(deviceInfo.params, pw.param.spa_param_info, deviceInfo.n_params);
            for (const param of params) paramsObj.push(param.id as spa_param_type);
        }

        const deviceInfoObj: DeviceInfo = {
            id: deviceInfo.id,
            changes: changes,
            props: propsObj,
            params: paramsObj
        };

        this.emit("deviceInfo", deviceInfoObj);
    }

    deviceEventParam(_data: unknown, seq: number, id: number, index: number, next: number, param: unknown): void {
        this.emit("rawDeviceParam", { seq, id, index, next, param });

        const deviceParamObj: DeviceParam = {
            type: id as spa_param_type,
            value: parsePod(param)
        };

        this.emit("deviceParam", deviceParamObj);
    }

    on(event: "deviceInfo", listener: (info: DeviceInfo) => void): this;
    on(event: "deviceParam", listener: (param: DeviceParam) => void): this;
    on(event: "rawDeviceInfo", listener: (data: RawDeviceInfo) => void): this;
    on(event: "rawDeviceParam", listener: (data: RawDeviceParam) => void): this;
    on(event: string | symbol, listener: (...args: any[]) => void): this;
    on(event: string | symbol, listener: (...args: any[]) => void): this {
        return super.on(event, listener);
    }

    once(event: "deviceInfo", listener: (info: DeviceInfo) => void): this;
    once(event: "deviceParam", listener: (param: DeviceParam) => void): this;
    once(event: "rawDeviceInfo", listener: (data: RawDeviceInfo) => void): this;
    once(event: "rawDeviceParam", listener: (data: RawDeviceParam) => void): this;
    once(event: string | symbol, listener: (...args: any[]) => void): this;
    once(event: string | symbol, listener: (...args: any[]) => void): this {
        return super.once(event, listener);
    }

    off(event: "deviceInfo", listener: (info: DeviceInfo) => void): this;
    off(event: "deviceParam", listener: (param: DeviceParam) => void): this;
    off(event: "rawDeviceInfo", listener: (data: RawDeviceInfo) => void): this;
    off(event: "rawDeviceParam", listener: (data: RawDeviceParam) => void): this;
    off(event: string | symbol, listener: (...args: any[]) => void): this;
    off(event: string | symbol, listener: (...args: any[]) => void): this {
        return super.off(event, listener);
    }

    emit(event: "deviceInfo", info: DeviceInfo): boolean;
    emit(event: "deviceParam", param: DeviceParam): boolean;
    emit(event: "rawDeviceInfo", data: RawDeviceInfo): boolean;
    emit(event: "rawDeviceParam", data: RawDeviceParam): boolean;
    emit(event: string | symbol, ...args: any[]): boolean;
    emit(event: string | symbol, ...args: any[]): boolean {
        return super.emit(event, ...args);
    }
}

export type RawDeviceInfo = {
    info: unknown;
};

export type DeviceInfo = {
    id: number;
    changes: (keyof typeof pw.device.PW_DEVICE_CHANGE_MASK)[];
    props: { [key: string]: string } | null;
    params: spa_param_type[];
};

export type RawDeviceParam = {
    seq: number;
    id: number;
    index: number;
    next: number;
    param: unknown;
};

export type DeviceParam = {
    type: spa_param_type;
    value: PodValue;
};
