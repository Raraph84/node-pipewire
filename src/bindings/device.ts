import koffi from "koffi";
import { spa_hook } from "./hook.js";
import { spa_pod } from "./pod.js";
import { spa_dict } from "./dict.js";
import { spa_param_info } from "./param.js";

const pipewire = koffi.load("libpipewire-0.3.so.0");

export const PW_VERSION_DEVICE = 3;
export const PW_VERSION_DEVICE_EVENTS = 0;

export const PW_DEVICE_CHANGE_MASK = {
    PROPS: 1 << 0,
    PARAMS: 1 << 1
};

const pw_device = koffi.opaque("pw_device");

export const pw_device_info = koffi.struct("pw_device_info", {
    id: "uint32_t",
    change_mask: "uint64_t",
    props: koffi.pointer(spa_dict),
    params: koffi.pointer(spa_param_info),
    n_params: "uint32_t"
});

export const pw_device_events_info = koffi.proto("void", [
    "void*", // data
    koffi.pointer(pw_device_info) // info
]);

export const pw_device_events_param = koffi.proto("void", [
    "void*", // data
    "int", // seq
    "uint32_t", // id
    "uint32_t", // index
    "uint32_t", // next
    koffi.pointer(spa_pod) // param
]);

export const pw_device_events = koffi.struct("pw_device_events", {
    version: "uint32_t",
    info: koffi.pointer(pw_device_events_info),
    param: koffi.pointer(pw_device_events_param)
});

export const pw_device_add_listener = pipewire.func("pw_device_add_listener", "int", [
    koffi.pointer(pw_device), // object
    koffi.pointer(spa_hook), // listener
    koffi.pointer(pw_device_events), // events
    "void*" // data
]);
