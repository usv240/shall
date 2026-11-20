import "server-only";

// The server package, @shall/server (spec 02 design, "Server package"). The import above makes a
// client bundle that imports this package fail at build time. The exports come in later tasks.
export {};
