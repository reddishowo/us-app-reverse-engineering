const admin = require("firebase-admin");
const fs = require("fs");

const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function exportDocument(docRef) {
  const docSnapshot = await docRef.get();

  if (!docSnapshot.exists) return null;

  const result = {
    id: docSnapshot.id,
    data: docSnapshot.data(),
    subcollections: {},
  };

  const subcollections = await docRef.listCollections();

  for (const subcol of subcollections) {
    const subSnapshot = await subcol.get();

    result.subcollections[subcol.id] = [];

    for (const subDoc of subSnapshot.docs) {
      const subDocData = await exportDocument(subDoc.ref);
      result.subcollections[subcol.id].push(subDocData);
    }
  }

  return result;
}

async function main() {
  const collectionName = "couples";

  const snapshot = await db.collection(collectionName).get();

  const exported = [];

  for (const doc of snapshot.docs) {
    const data = await exportDocument(doc.ref);
    exported.push(data);
  }

  fs.writeFileSync(
    "firestore-export.json",
    JSON.stringify(exported, null, 2)
  );

  console.log("Firestore exported successfully!");
}

main();