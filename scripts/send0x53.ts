// The sponsored (type 0x53) sender. NOT IMPLEMENTED ON PURPOSE.
//
// The 14-field RLP layout and the signing preimage are not in any official source I could read.
// Guessing wrong fails silently on-chain, so this stays a stub until the layout is confirmed
// (Pharos Quickstart, or a published SDK). Once confirmed, build the raw transaction here,
// send it, and record the hashes in evidence/sponsored.md.
console.error(
  "send0x53 is not implemented yet: the 0x53 field layout still needs to be confirmed from the Pharos Quickstart.\n" +
  "See scripts/README.md.",
);
process.exit(2);
