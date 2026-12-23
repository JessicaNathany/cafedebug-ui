import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
registerHooks({ resolve(specifier, context, nextResolve) { try { return nextResolve(specifier, context); } catch (error) { if (error.code === "ERR_MODULE_NOT_FOUND" && specifier.startsWith(".") && !/\.[cm]?[jt]s$/.test(specifier)) return nextResolve(`${specifier}.ts`, context); throw error; } } });
const { readGuestDraft, writeGuestDraft, clearGuestDraft, clearGuestDraftIfRevision, updateGuestDraftIfRevision, guestDraftKey, readGuestCreateOutcome, writeGuestCreateOutcome, clearGuestCreateOutcome } = await import("../src/features/guests/services/guest-draft-storage.ts");
function memoryStorage() { const values = new Map(); return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: (k) => values.delete(k) }; }
const values = { name: "Changed", profilePhotoUrl: "", jobTitle: "", company: "", linkedInUrl: "", gitHubUrl: "", shortDescription: "" };
const profile = { id: 7, version: 3, name: "Ada", isRetired: false, profilePhotoUrl: null, jobTitle: null, company: null, linkedInUrl: null, gitHubUrl: null, shortDescription: null };
test("drafts are isolated by guest and new, and retain original version", () => {
 const storage = memoryStorage(); const draft = {format:1,revision:"first",guestId:7,baseline:profile,values};
 assert.equal(writeGuestDraft(storage,draft),true); assert.deepEqual(readGuestDraft(storage,7),{available:true,draft}); assert.equal(readGuestDraft(storage).draft,null); assert.equal(readGuestDraft(storage,8).draft,null);
 assert.equal(clearGuestDraft(storage,7),true); assert.equal(readGuestDraft(storage,7).draft,null);
});
test("malformed and mismatched drafts are ignored and removed", () => {
 const storage=memoryStorage();storage.setItem(guestDraftKey(7),"{");assert.deepEqual(readGuestDraft(storage,7),{available:true,draft:null});assert.equal(storage.getItem(guestDraftKey(7)),null);
 storage.setItem(guestDraftKey(7),JSON.stringify({format:1,revision:"first",guestId:8,baseline:{...profile,id:8},values}));assert.equal(readGuestDraft(storage,7).draft,null);assert.equal(storage.getItem(guestDraftKey(7)),null);
});
test("storage exceptions are reported without escaping", () => {
 const denied={getItem(){throw Error("denied")},setItem(){throw Error("denied")},removeItem(){throw Error("denied")}};
 assert.equal(readGuestDraft(denied,7).available,false);assert.equal(writeGuestDraft(denied,{format:1,revision:"first",guestId:7,baseline:profile,values}),false);assert.equal(clearGuestDraft(denied,7),false);
});
test("old mutation completion cannot clear or rebase a newer revision", () => {
 const storage=memoryStorage();const newer={format:1,revision:"newer",guestId:7,baseline:profile,values:{...values,name:"Newer edit"}};
 writeGuestDraft(storage,newer);
 assert.deepEqual(clearGuestDraftIfRevision(storage,7,"older"),{available:true,matched:false});
 assert.deepEqual(updateGuestDraftIfRevision(storage,{...newer,revision:"status",baseline:{...profile,version:4}},"older"),{available:true,matched:false});
 assert.deepEqual(readGuestDraft(storage,7).draft,newer);
});
test("create recovery marker only updates the matching operation", () => {
 const storage=memoryStorage();const pending={operation:"first",status:"pending",name:"Ada"};
 assert.equal(writeGuestCreateOutcome(storage,pending),true);
 assert.equal(writeGuestCreateOutcome(storage,{operation:"second",status:"created",name:"Ada",guestId:7},"second"),false);
 assert.deepEqual(readGuestCreateOutcome(storage),pending);
 assert.equal(writeGuestCreateOutcome(storage,{operation:"first",status:"created",name:"Ada",guestId:7},"first"),true);
 assert.equal(readGuestCreateOutcome(storage).guestId,7);
 assert.equal(clearGuestCreateOutcome(storage,"second"),false);
 assert.equal(clearGuestCreateOutcome(storage,"first"),true);
 assert.equal(readGuestCreateOutcome(storage),null);
});
