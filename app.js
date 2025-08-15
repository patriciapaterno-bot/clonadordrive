const CLIENT_ID = "1048684541545-11tchaaq8knklal8l3hp021kig0i3ro6.apps.googleusercontent.com";
const API_KEY = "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";
const SCOPES = "https://www.googleapis.com/auth/drive";

function log(msg) {
  document.getElementById("log").textContent += msg + "\n";
}

document.getElementById("loginBtn").onclick = handleAuthClick;
document.getElementById("cloneBtn").onclick = startClone;

function handleAuthClick() {
  gapi.load('client:auth2', async () => {
    await gapi.client.init({
      apiKey: API_KEY,
      clientId: CLIENT_ID,
      discoveryDocs: ["https://www.googleapis.com/discovery/v1/apis/drive/v3/rest"],
      scope: SCOPES,
    });

    gapi.auth2.getAuthInstance().signIn().then(listFolders);
  });
}

async function listFolders() {
  const res = await gapi.client.drive.files.list({
    q: "mimeType='application/vnd.google-apps.folder'",
    fields: "files(id, name)"
  });

  const originSel = document.getElementById("originFolder");
  const destSel = document.getElementById("destinationFolder");

  res.result.files.forEach(f => {
    const opt1 = new Option(f.name, f.id);
    const opt2 = new Option(f.name, f.id);
    originSel.add(opt1);
    destSel.add(opt2);
  });
}

async function startClone() {
  const originId = document.getElementById("originFolder").value;
  const newFolderName = document.getElementById("newFolderName").value;
  const destId = document.getElementById("destinationFolder").value;

  const newFolder = await gapi.client.drive.files.create({
    resource: {
      name: newFolderName,
      mimeType: "application/vnd.google-apps.folder",
      parents: [destId]
    },
    fields: "id"
  });

  log(`Nova pasta criada: ${newFolder.result.id}`);
  await copyFolderRecursive(originId, newFolder.result.id);
  log("Clonagem concluída!");
}

async function copyFolderRecursive(originId, destId) {
  const res = await gapi.client.drive.files.list({
    q: `'${originId}' in parents`,
    fields: "files(id, name, mimeType)"
  });

  for (const file of res.result.files) {
    if (file.mimeType === "application/vnd.google-apps.folder") {
      const subFolder = await gapi.client.drive.files.create({
        resource: {
          name: file.name,
          mimeType: "application/vnd.google-apps.folder",
          parents: [destId]
        },
        fields: "id"
      });
      await copyFolderRecursive(file.id, subFolder.result.id);
    } else {
      await gapi.client.drive.files.copy({
        fileId: file.id,
        resource: { parents: [destId] }
      });
      log(`Arquivo copiado: ${file.name}`);
    }
  }
}
