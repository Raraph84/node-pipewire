import { Pipewire, PipewireDevice, spa_param_route, spa_param_type, spa_prop, spa_type } from "../src/index.js";

const pipewire = new Pipewire();

pipewire.on("objectAdded", (obj) => {
    if (!(obj instanceof PipewireDevice)) return;
    if (obj.id !== 60) return;
    obj.on("deviceInfo", (info) => {
        if (info.changes.includes("PARAMS")) obj.enumParams(spa_param_type.SPA_PARAM_Route);
    });
    obj.on("deviceParam", (param) => {
        if (param.type !== spa_param_type.SPA_PARAM_Route) return;
        const routeIndex = param.value.contents![spa_param_route.SPA_PARAM_ROUTE_index]!.value;
        const routeDevice = param.value.contents![spa_param_route.SPA_PARAM_ROUTE_device]!.value;
        console.log(
            `Setting mute param for device id ${obj.id} name ${obj.props["device.name"]} route index ${routeIndex} device ${routeDevice}`
        );
        obj.setParam(spa_param_type.SPA_PARAM_Route, {
            type: spa_type.SPA_TYPE_Object,
            objectType: spa_type.SPA_TYPE_OBJECT_ParamRoute,
            contents: {
                [spa_param_route.SPA_PARAM_ROUTE_index]: { type: spa_type.SPA_TYPE_Int, value: routeIndex as number },
                [spa_param_route.SPA_PARAM_ROUTE_device]: { type: spa_type.SPA_TYPE_Int, value: routeDevice as number },
                [spa_param_route.SPA_PARAM_ROUTE_props]: {
                    type: spa_type.SPA_TYPE_Object,
                    objectType: spa_type.SPA_TYPE_OBJECT_Props,
                    contents: { [spa_prop.SPA_PROP_mute]: { type: spa_type.SPA_TYPE_Bool, value: true } }
                }
            }
        });
    });
    setImmediate(() => obj.attachListener());
    setTimeout(() => pipewire.deinit(), 100);
});

pipewire.startLoop();
