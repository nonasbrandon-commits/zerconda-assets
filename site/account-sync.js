// Loaded by the game page: saves a signed-in player's character online.
import {startCloudSave} from "./accounts.js?v=1";
startCloudSave().catch(() => {});
