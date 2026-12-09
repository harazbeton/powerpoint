import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const DRIVE_FOLDER_NAME = 'powerpoint1.vercel.app';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  prompt: 'consent',
});

// Access token kept strictly in memory (never in localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let cachedFolderId: string | null = null;

export interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  modifiedTime?: string;
  webViewLink?: string;
}

export function initDriveAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      cachedFolderId = null;
      onAuthFailure?.();
    }
  });
}

export const FIREBASE_AUTHORIZED_DOMAINS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

export async function signInWithGoogleDrive(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('توکن دسترسی گوگل درایو دریافت نشد.');
    }
    cachedAccessToken = credential.accessToken;
    cachedFolderId = null;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      throw new Error(
        `دامنه فعلی (${host || 'نامشخص'}) در فهرست دامنه‌های مجاز Firebase Authentication ثبت نشده است (auth/unauthorized-domain). لطفاً در Firebase Console بخش Authentication > Settings > Authorized domains این دامنه را اضافه کنید.`
      );
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('پنجره ورود با گوگل بسته شد. لطفاً دوباره تلاش کنید.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('مرورگر پنجره بازشو (Popup) ورود گوگل را مسدود کرد. لطفاً اجازه باز شدن پنجره را بدهید.');
    }
    throw err;
  } finally {
    isSigningIn = false;
  }
}

export async function signOutGoogleDrive(): Promise<void> {
  cachedAccessToken = null;
  cachedFolderId = null;
  await auth.signOut();
}

export function getDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function getDriveCurrentUser(): User | null {
  return auth.currentUser;
}

async function driveJsonFetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401) {
    cachedAccessToken = null;
    cachedFolderId = null;
    throw new Error('نشست گوگل درایو منقضی شده است. لطفاً دوباره وارد شوید.');
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`خطا در ارتباط با گوگل درایو (${res.status}): ${errText || res.statusText}`);
  }
  return (await res.json()) as T;
}

export async function ensureDriveFolder(accessToken: string): Promise<{
  id: string;
  name: string;
}> {
  if (cachedFolderId) {
    try {
      const existing = await driveJsonFetch<{ id: string; name: string; trashed?: boolean }>(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
          cachedFolderId
        )}?fields=id,name,trashed`,
        accessToken
      );
      if (existing.id && !existing.trashed) {
        return { id: existing.id, name: existing.name };
      }
    } catch {
      cachedFolderId = null;
    }
  }

  const query = `name = '${DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    query
  )}&fields=files(id,name)&spaces=drive&pageSize=5`;

  const listData = await driveJsonFetch<{ files?: { id: string; name: string }[] }>(
    searchUrl,
    accessToken
  );

  if (listData.files && listData.files.length > 0) {
    cachedFolderId = listData.files[0].id;
    return listData.files[0];
  }

  const created = await driveJsonFetch<{ id: string; name: string }>(
    'https://www.googleapis.com/drive/v3/files?fields=id,name',
    accessToken,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );

  cachedFolderId = created.id;
  return created;
}

export async function listDriveFolderFiles(accessToken: string): Promise<{
  folderId: string;
  files: DriveFileMeta[];
}> {
  const folder = await ensureDriveFolder(accessToken);
  const query = `'${folder.id}' in parents and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    query
  )}&fields=files(id,name,mimeType,size,modifiedTime,webViewLink)&orderBy=modifiedTime desc&pageSize=100`;

  const data = await driveJsonFetch<{
    files?: Array<{
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      webViewLink?: string;
    }>;
  }>(url, accessToken);

  const files: DriveFileMeta[] = (data.files || [])
    .filter((f) => f.mimeType !== 'application/vnd.google-apps.folder')
    .map((f) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType || 'application/octet-stream',
      size: f.size ? parseInt(f.size, 10) : 0,
      modifiedTime: f.modifiedTime,
      webViewLink: f.webViewLink,
    }));

  return { folderId: folder.id, files };
}

export async function uploadBlobToDriveFolder(
  accessToken: string,
  blob: Blob,
  fileName: string,
  mimeType?: string
): Promise<DriveFileMeta> {
  const folder = await ensureDriveFolder(accessToken);
  const contentType = mimeType || blob.type || 'application/octet-stream';

  // Initiate resumable upload session so small docs and large .webm videos upload cleanly
  const initRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size,modifiedTime,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': contentType,
        'X-Upload-Content-Length': String(blob.size),
      },
      body: JSON.stringify({
        name: fileName,
        parents: [folder.id],
      }),
    }
  );

  if (initRes.status === 401) {
    cachedAccessToken = null;
    cachedFolderId = null;
    throw new Error('نشست گوگل درایو منقضی شده است. لطفاً دوباره وارد شوید.');
  }
  if (!initRes.ok) {
    const errText = await initRes.text().catch(() => '');
    throw new Error(`خطا در شروع آپلود به گوگل درایو (${initRes.status}): ${errText}`);
  }

  const uploadUrl = initRes.headers.get('Location');
  if (!uploadUrl) {
    throw new Error('آدرس آپلود گوگل درایو دریافت نشد.');
  }

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': contentType,
    },
    body: blob,
  });

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => '');
    throw new Error(`خطا در ارسال فایل به گوگل درایو (${putRes.status}): ${errText}`);
  }

  const uploaded = (await putRes.json()) as {
    id: string;
    name: string;
    mimeType: string;
    size?: string;
    modifiedTime?: string;
    webViewLink?: string;
  };

  return {
    id: uploaded.id,
    name: uploaded.name,
    mimeType: uploaded.mimeType || contentType,
    size: uploaded.size ? parseInt(uploaded.size, 10) : blob.size,
    modifiedTime: uploaded.modifiedTime,
    webViewLink: uploaded.webViewLink,
  };
}

export async function downloadDriveFileBlob(
  accessToken: string,
  fileId: string,
  mimeType: string,
  fileName: string
): Promise<{ blob: Blob; effectiveName: string; effectiveMimeType: string }> {
  let url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`;
  let effectiveName = fileName;
  let effectiveMimeType = mimeType;

  if (mimeType === 'application/vnd.google-apps.presentation') {
    effectiveMimeType =
      'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}/export?mimeType=${encodeURIComponent(effectiveMimeType)}`;
    if (!effectiveName.toLowerCase().endsWith('.pptx')) effectiveName += '.pptx';
  } else if (mimeType === 'application/vnd.google-apps.document') {
    effectiveMimeType =
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}/export?mimeType=${encodeURIComponent(effectiveMimeType)}`;
    if (!effectiveName.toLowerCase().endsWith('.docx')) effectiveName += '.docx';
  } else if (mimeType === 'application/vnd.google-apps.spreadsheet') {
    effectiveMimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}/export?mimeType=${encodeURIComponent(effectiveMimeType)}`;
    if (!effectiveName.toLowerCase().endsWith('.xlsx')) effectiveName += '.xlsx';
  } else if (mimeType.startsWith('application/vnd.google-apps.')) {
    effectiveMimeType = 'application/pdf';
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}/export?mimeType=${encodeURIComponent(effectiveMimeType)}`;
    if (!effectiveName.toLowerCase().endsWith('.pdf')) effectiveName += '.pdf';
  }

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    cachedFolderId = null;
    throw new Error('نشست گوگل درایو منقضی شده است. لطفاً دوباره وارد شوید.');
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`خطا در دانلود فایل از گوگل درایو (${res.status}): ${errText}`);
  }

  const blob = await res.blob();
  return { blob, effectiveName, effectiveMimeType };
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (res.status === 401) {
    cachedAccessToken = null;
    cachedFolderId = null;
    throw new Error('نشست گوگل درایو منقضی شده است. لطفاً دوباره وارد شوید.');
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`خطا در حذف فایل از گوگل درایو (${res.status}): ${errText}`);
  }
}
