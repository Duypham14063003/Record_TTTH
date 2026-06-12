import axios from "axios";

const BASE_URL = "http://localhost:3001";

export async function createUploadJob(
  accessToken: string,
  recordingId: string,
  fileName: string,
  fileSize: number
): Promise<{ id: string; uploadUrl: string; videoId: string }> {
  const response = await axios.post(
    `${BASE_URL}/uploads/jobs`,
    { recordingId, fileName, fileSize },
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  return response.data;
}

export async function uploadToBunny(
  uploadUrl: string,
  accessKey: string,
  file: File | Blob
): Promise<void> {
  await fetch(uploadUrl, {
    method: "PUT",
    headers: { AccessKey: accessKey },
    body: file,
  });
}

export async function completeUpload(
  accessToken: string,
  jobId: string,
  bunnyAssetId: string,
  bunnyUrl: string
): Promise<void> {
  await axios.post(
    `${BASE_URL}/uploads/jobs/${jobId}/complete`,
    { bunnyAssetId, bunnyUrl },
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
}

export async function deleteRecording(
  accessToken: string,
  recordingId: string
): Promise<{
  success: boolean;
  id: string;
  localRelativePath: string | null;
  bunnyAssetId: string | null;
  syncStatus: string;
}> {
  console.log('[delete-recording] Request:', { recordingId, url: `${BASE_URL}/recordings/${recordingId}` });

  const response = await axios.delete(
    `${BASE_URL}/recordings/${recordingId}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  console.log('[delete-recording] Response:', response.data);
  return response.data;
}

export async function renameRecording(
  accessToken: string,
  recordingId: string,
  name: string
): Promise<{ id: string; name: string }> {
  console.log('[rename-recording] Request:', {
    recordingId,
    name,
    url: `${BASE_URL}/recordings/${recordingId}/name`,
  });

  const response = await axios.patch(
    `${BASE_URL}/recordings/${recordingId}/name`,
    { name },
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  console.log('[rename-recording] Response:', response.data);
  return response.data;
}
