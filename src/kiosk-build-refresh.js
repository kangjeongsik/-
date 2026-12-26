export const kioskBuildStale=(client,server)=>typeof client==="string"&&typeof server==="string"&&Boolean(server.trim())&&server!==client;
// New-sale home/checkout only. Never reload an in-flight or recoverable receipt.
export const mayRefreshKioskBuild=({client,server,screen,pending,paid,busy}={})=>kioskBuildStale(client,server)&&["home","attract","pay"].includes(screen)&&!pending&&!paid&&!busy;
