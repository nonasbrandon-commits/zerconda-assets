// Loaded by the game page: finishes a hand-off from the home page, then keeps the
// signed-in player's character saved online.
import {pickUpHandoff, startCloudSave} from "./accounts.js?v=2";
pickUpHandoff().catch(() => {}).finally(() => startCloudSave().catch(() => {}));
