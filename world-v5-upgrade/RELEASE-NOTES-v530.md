# Zerconda v530

Fixed two causes of stationary and circling street residents: crowd/horn displacement could strand a resident outside a narrow authored corridor, and avoidance counted small footsteps as progress even when a destination was never reached.

Residents now recover to legal routes, validate starting points and destinations, and track sustained progress toward waypoints. Stagnation triggers a clear local detour followed by a newly planned route. Pathfinding uses finer, segment-checked routes and discards stale requests. Crowd spacing and horn yielding honor each resident’s road-safe navigation, and blocked actors no longer keep walking in place after crowd corrections. Bench sitting and cabin routines are retained.

Verification combines a collision field captured from the actual museum street with both the resident and crowd controllers. Cases include actors displaced from their corridors, a sidewalk obstruction, and a parked vehicle on the museum-side pavement. The test requires substantial route spans and reached destinations, rather than only accumulated walking distance. General city walking and the original cabin gardener’s walk/sit/resume cycle are also checked.
