const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineString } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();
const bootstrapAdminEmail = defineString("BOOTSTRAP_ADMIN_EMAIL");

// One-time bootstrap. The email is supplied at deploy time and must match a
// verified Firebase Authentication account. The lock prevents a second account
// from claiming the initial administrator role.
exports.bootstrapFirstAdmin = onCall({ region: "us-central1", maxInstances: 1 }, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in before setting up the administrator account.");
  }

  const token = request.auth.token || {};
  const expectedEmail = String(bootstrapAdminEmail.value() || "").trim().toLowerCase();
  const actualEmail = String(token.email || "").trim().toLowerCase();

  if (!expectedEmail || actualEmail !== expectedEmail || token.email_verified !== true) {
    throw new HttpsError("permission-denied", "This account is not authorised for the one-time administrator setup, or its email is not verified.");
  }

  const uid = request.auth.uid;
  const lockRef = db.doc("_system/firstAdminBootstrap");
  const lock = await db.runTransaction(async (tx) => {
    const snap = await tx.get(lockRef);
    if (snap.exists && snap.get("uid") !== uid) {
      throw new HttpsError("already-exists", "The first administrator has already been established.");
    }
    if (!snap.exists) {
      tx.create(lockRef, {
        uid,
        email: actualEmail,
        status: "claimed",
        claimedAt: FieldValue.serverTimestamp()
      });
    }
    return snap.exists ? snap.data() : { uid, email: actualEmail };
  });

  if (lock.uid !== uid) {
    throw new HttpsError("permission-denied", "This account does not own the administrator bootstrap lock.");
  }

  const auth = getAuth();
  const user = await auth.getUser(uid);
  const existingClaims = user.customClaims || {};
  await auth.setCustomUserClaims(uid, { ...existingClaims, role: "admin", admin: true });

  await lockRef.set({ status: "complete", completedAt: FieldValue.serverTimestamp() }, { merge: true });
  return { success: true, role: "admin", message: "The first SkillLearn administrator role has been assigned." };
});
