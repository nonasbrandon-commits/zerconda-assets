// Room activation and the global light budget share one requested state.
// Room updates must never re-enable a light the budget disabled between scans.
export function setHospitalRoomLight(light,active){light.userData.roomLightActive=!!active;light.visible=!!active&&light.userData.budgetVisible!==false;}
