const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

// OLD project
const oldApp = initializeApp(
  {
    credential: cert(require("./old-firestore-service-account.json")),
  },
  "old"
);

// NEW project
const newApp = initializeApp(
  {
    credential: cert(require("./new-firestore-service-account.json")),
  },
  "new"
);

const oldDb = getFirestore(oldApp);
const newDb = getFirestore(newApp);

async function copyDocument(sourceRef, targetRef) {
  const snapshot = await sourceRef.get();
  if (!snapshot.exists) return;

  await targetRef.set(snapshot.data());

  const subcollections = await sourceRef.listCollections();

  for (const sub of subcollections) {
    const docs = await sub.get();

    for (const doc of docs.docs) {
      await copyDocument(
        doc.ref,
        targetRef.collection(sub.id).doc(doc.id)
      );
    }
  }
}

async function migrate() {
  const collections = await oldDb.listCollections();

  console.log(`Found ${collections.length} collections\n`);

  for (const collection of collections) {
    console.log(`Copying ${collection.id}...`);

    const docs = await collection.get();

    for (const doc of docs.docs) {
      await copyDocument(
        doc.ref,
        newDb.collection(collection.id).doc(doc.id)
      );
    }

    console.log(`✓ ${collection.id}`);
  }

  console.log("\n🎉 Migration completed!");
}

migrate().catch((err) => {
  console.error(err);
  process.exit(1);
});